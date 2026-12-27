import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import WebSocket from 'ws'
import { attachRooms } from '../server/rooms.mjs'
import { Online } from '../src/online.js'

async function fixture(t) {
  const server = createServer(),
    wss = attachRooms(server)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => {
    for (const ws of wss.clients) ws.terminate()
    wss.close()
    server.close()
  })
  return async (type, extra = {}) => {
    const ws = new WebSocket('ws://127.0.0.1:' + server.address().port + '/play')
    const send = (m) => ws.send(JSON.stringify(m))
    const wait = (type, predicate = () => true) =>
      new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(Error('Missing ' + type)), 7000)
        function listen(raw) {
          const m = JSON.parse(raw)
          if (m.type !== type || !predicate(m)) return
          clearTimeout(timeout)
          ws.off('message', listen)
          resolve(m)
        }
        ws.on('message', listen)
      })
    const first = wait(extra.expectError ? 'error' : 'room')
    ws.on('open', () => send({ type, arena: 3, id: 0, ...extra }))
    return { ws, wait, send, room: await first }
  }
}
test('private room capacity, validation, token authentication and leave', async (t) => {
  const open = await fixture(t)
  const a = await open('create', { period: 1, kit: { nickname: 'নীল', racket: 2, shirt: 0x114477 } })
  const { code } = a.room
  assert.match(code, /^BADMINTON-[0-9]{6}$/)
  const b = await open('join', {
    code,
    arena: 1,
    period: 2,
    kit: { nickname: '<b>', racket: 99, power: 999, shirt: -1 },
  })
  assert.equal(b.room.seat, 1)
  assert.equal(b.room.arena, 3)
  assert.equal(b.room.period, 1)
  assert.deepEqual(b.room.seats[0].kit, { nickname: 'নীল', racket: 2, shirt: 0x114477 })
  assert.deepEqual(b.room.seats[1].kit, { nickname: 'b', racket: 0 })
  assert.equal((await open('create', { period: 3, expectError: true })).room.error, 'invalid')
  assert.deepEqual(
    b.room.seats.map((p) => p.id),
    [0, 1],
  )
  assert.ok(!b.room.seats[0].token)
  assert.equal((await open('join', { code, expectError: true })).room.error, 'full')
  assert.equal((await open('create', { id: 50, expectError: true })).room.error, 'invalid')
  assert.equal((await open('resume', { code, token: 'fake', expectError: true })).room.error, 'expired')
  const ready = b.wait('room', (m) => m.seats[0].ready)
  a.send({ type: 'ready' })
  assert.equal((await ready).playing, false)
  const left = a.wait('error')
  b.send({ type: 'leave' })
  assert.equal((await left).error, 'left')
  assert.equal((await open('join', { code, expectError: true })).room.error, 'missing')
})
test('quick queue pairs two people, rejects forged scores, stops on release, pauses and resumes', async (t) => {
  const open = await fixture(t)
  const a = await open('quick')
  const start = a.wait('frame', (m) => m.match?.phase === 'count')
  const b = await open('quick', { assist: true })
  assert.equal(a.room.code, b.room.code)
  assert.deepEqual((await start).match.score.points, [0, 0])
  const pong = b.wait('pong')
  b.send({ type: 'ping' })
  await pong
  b.send({ type: 'score', points: [0, 30], winner: 1 })
  const state = await a.wait('frame', (m) => m.match?.phase === 'serve')
  assert.deepEqual(state.match.score.points, [0, 0])
  b.send({ type: 'move', x: 4, z: 0 })
  b.send({ type: 'action', shot: 'clear' })
  const still = await b.wait('frame')
  assert.deepEqual(
    still.players.map((p) => p.slice(0, 4)),
    state.players.map((p) => p.slice(0, 4)),
  )
  b.send({ type: 'move', x: 1, z: 0 })
  const moving = await a.wait('frame', (m) => m.players[1][2] < 0)
  assert.equal(moving.players[0][0], state.players[0][0])
  b.send({ type: 'move', x: 0, z: 0 })
  const stop = await a.wait('frame', (m) => m.players[1][2] === 0)
  assert.equal((await a.wait('frame')).players[1][0], stop.players[1][0])
  const paused = a.wait('room', (m) => m.seats[1].paused)
  b.send({ type: 'pause', value: true })
  await paused
  const lost = a.wait('room', (m) => !m.seats[1].connected)
  b.ws.terminate()
  await lost
  const back = await open('resume', { code: b.room.code, token: b.room.token })
  assert.equal(back.room.seat, 1)
  assert.equal(back.room.seats[1].paused, true)
  back.send({ type: 'assist', value: false })
  back.send({ type: 'pause', value: false })
  const f = await a.wait('frame')
  assert.equal(f.players[1][0], stop.players[1][0])
  const hit = back.wait('frame', (m) => m.match?.phase === 'play')
  a.send({ type: 'action', shot: 'drop', aim: { x: -2.1, depth: 2.85 } })
  const wire = await hit
  assert.equal(wire.events[0][0], 'hit')
  const guest = Object.assign(Object.create(Online.prototype), {
    room: back.room,
    ui: { start() {}, event() {} },
  })
  guest.receive(wire)
  assert.equal(guest.game.receiver, 0)
  assert.equal(guest.game.players[0].x, -stop.players[1][0])
  assert.equal(guest.game.flight.z, 2.85)
  assert.equal(guest.game.flight.x, 2.1)
  assert.ok(guest.game.pos.z < 0)
  const point = await back.wait('frame', (m) => m.match?.phase === 'point')
  assert.deepEqual(point.players[1].slice(0, 2), stop.players[1].slice(0, 2))
  guest.receive(point)
  assert.equal(guest.game.winner, 1)
  assert.deepEqual(guest.game.score.points, [0, 1])
})

test('a guest can jump and smash with back-to-back input packets', async (t) => {
  const open = await fixture(t)
  const a = await open('quick')
  const b = await open('quick', { assist: true })
  await a.wait('frame', (m) => m.match?.phase === 'serve')
  a.send({ type: 'action', shot: 'clear', aim: { x: -1, depth: 4.4 } })
  await b.wait('frame', (m) => m.time >= 0.88)
  const hit = a.wait('frame', (m) => m.match?.hits === 2)
  b.send({ type: 'action', shot: 'jump' })
  b.send({ type: 'action', shot: 'smash', aim: { x: 2, depth: 5.9 } })
  const { match } = await hit
  assert.equal(match.last, 'jumpSmash')
  assert.equal(match.flight.x, -2)
  assert.equal(match.flight.z, 5.9)
  assert.ok(match.flight.launchSpeed > 30)
})
