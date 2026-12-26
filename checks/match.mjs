import WebSocket from 'ws'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { attachRooms } from '../server/rooms.mjs'

// Two separate sockets play a full real-time match. The second player keeps
// still so the match length and score are deterministic without server hooks.
const server = createServer()
const rooms = attachRooms(server)
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const url = 'ws://127.0.0.1:' + server.address().port + '/play'
const timeout = setTimeout(() => {
  throw Error('Match timed out')
}, 200000)
const play = (i) =>
  new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    const events = { hit: 0, score: 0, serve: 0, end: 0 }
    ws.on('open', () => ws.send(JSON.stringify({ type: 'quick', id: i, arena: 3 })))
    ws.on('message', (data) => {
      const m = JSON.parse(data)
      if (m.type === 'room') ws.seat = m.seat
      if (m.type !== 'frame') return
      for (const [name] of m.events) if (name in events) events[name]++
      if (m.match?.phase === 'serve' && ws.seat === 0)
        ws.send(JSON.stringify({ type: 'action', shot: 'drop' }))
      if (m.match?.phase === 'end') {
        resolve({ events, match: m.match })
        ws.close()
      }
    })
    ws.on('error', reject)
  })
const [a, b] = await Promise.all([play(0), play(1)])
clearTimeout(timeout)
rooms.close()
server.close()
assert.deepEqual(a, b)
assert.deepEqual(a.events, { hit: 42, score: 42, serve: 42, end: 1 })
assert.deepEqual(a.match.score.history, [
  [21, 0],
  [21, 0],
])
assert.equal(a.match.winner, 0)
console.log('Both sockets received the same match result and events', a)
