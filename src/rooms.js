import { equipment } from './equipment.js'
import { validPeriod, defaultPeriod } from './environment.js'
import { Rally } from './sport.js'
import { snapshot, actions } from './protocol.js'

const grace = 30000
const neutral = () => ({ x: 0, z: 0 })
const send = (ws, msg) => {
  if (ws?.readyState === 1) ws.send(JSON.stringify(msg))
}
const fail = (ws, error) => send(ws, { type: 'error', error })
const connected = (p) => p.socket?.readyState === 1
const live = (r) => r.seats.length === 2 && r.seats.every(connected)
function inform(room) {
  for (const [index, p] of room.seats.entries())
    send(p.socket, {
      type: 'room',
      code: room.code,
      token: p.token,
      seat: index,
      quick: room.quick,
      arena: room.arena,
      period: room.period,
      seats: room.seats.map((s) => ({
        id: s.id,
        kit: s.kit,
        ready: s.ready,
        connected: connected(s),
        paused: s.paused,
      })),
      playing: !!room.game,
    })
}
function broadcast(room, full = true) {
  const state = snapshot(room.game, full, room.events.splice(0))
  for (const p of room.seats) send(p.socket, state)
}
function begin(room) {
  room.game = new Rally(
    {
      online: true,
      kits: room.seats.map((s) => s.kit),
      assists: room.seats.map((s) => s.assist),
      player: room.seats[0].id,
      rival: room.seats[1].id,
    },
    (name, data) => {
      room.events.push([name, data])
      if (['hit', 'score', 'serve', 'end'].includes(name)) room.changed = true
    },
  )
  inform(room)
  broadcast(room)
}
function resetInput(r) {
  for (const s of r.seats) s.axis = neutral()
}
export function runRooms(wss, newCode, newToken) {
  const rooms = new Map()
  function closeRoom(room, error) {
    rooms.delete(room.code)
    for (const p of room.seats) {
      const ws = p.socket
      if (!ws) continue
      if (error) fail(ws, error)
      p.socket = null
      ws.close(1000)
    }
  }
  function create(quick, arena, period = defaultPeriod(arena)) {
    let code
    do {
      code = 'BADMINTON-' + newCode()
    } while (rooms.has(code))
    const r = { code, quick, arena, period, seats: [], events: [], activity: Date.now() }
    rooms.set(code, r)
    return r
  }
  wss.on('connection', (ws) => {
    if (wss.clients.size > 500) return ws.close(1013)
    let room,
      seat,
      index,
      windowStart = Date.now(),
      amount = 0
    ws.connectedAt = ws.lastSeen = Date.now()
    ws.on('pong', () => (ws.lastSeen = Date.now()))
    ws.on('error', () => ws.terminate())
    ws.on('close', () => {
      if (seat?.socket !== ws || !room) return
      seat.socket = null
      seat.away = Date.now()
      resetInput(room)
      if (!room.ended) inform(room)
    })
    ws.on('message', (raw, binary) => {
      const now = Date.now()
      if (now - windowStart >= 1000) {
        windowStart = now
        amount = 0
      }
      if (++amount > 90 || binary) return ws.close(1008)
      let m
      try {
        m = JSON.parse(raw)
      } catch {
        return ws.close(1007)
      }
      if (!m || typeof m.type !== 'string') return ws.close(1008)
      if (m.type === 'ping') return send(ws, { type: 'pong' })
      if (!seat) {
        if (m.type === 'resume') {
          room = rooms.get(m.code)
          index = room?.seats.findIndex((p) => p.token === m.token)
          if (!room || index < 0) return fail(ws, 'expired')
          seat = room.seats[index]
          const previous = seat.socket
          seat.socket = ws
          previous?.close(1000)
          seat.away = 0
          seat.axis = neutral()
        } else {
          if (!['quick', 'create', 'join'].includes(m.type)) return fail(ws, 'invalid')
          if (
            !Number.isInteger(m.id) ||
            m.id < 0 ||
            m.id > 3 ||
            !Number.isInteger(m.arena) ||
            m.arena < 0 ||
            m.arena > 3 ||
            (m.period !== undefined && !validPeriod(m.period))
          )
            return fail(ws, 'invalid')
          const quick = m.type === 'quick'
          if (m.type === 'join') {
            room = rooms.get(m.code)
            if (!room || room.quick || !connected(room.seats[0])) return fail(ws, 'missing')
            if (room.seats.length >= 2) return fail(ws, 'full')
          } else {
            room =
              quick &&
              [...rooms.values()].find((r) => r.quick && r.seats.length === 1 && connected(r.seats[0]))
            if (!room) room = create(quick, m.arena, m.period)
          }
          index = room.seats.length
          const id = m.id === room.seats[0]?.id ? (m.id + 1) % 4 : m.id
          seat = {
            id,
            kit: equipment(m.kit),
            assist: m.assist !== false,
            token: newToken(),
            socket: ws,
            ready: quick,
            paused: false,
            axis: neutral(),
          }
          room.seats.push(seat)
        }
        ws.joined = true
        room.activity = now
        if (!room.game && live(room) && room.seats.every((p) => p.ready)) begin(room)
        else {
          inform(room)
          if (room.game) send(ws, snapshot(room.game, true, []))
        }
        return
      }
      if (seat.socket !== ws || !rooms.has(room.code)) return
      if (m.type === 'leave') return closeRoom(room, room.ended ? null : 'left')
      if (room.ended) return
      if (!room.game) {
        if (!live(room)) return
        if (m.type === 'ready') {
          seat.ready = true
          if (room.seats.every((p) => p.ready)) begin(room)
          else inform(room)
        }
        return
      }
      // Settings can be changed while either seat has the match paused.
      if (m.type === 'assist' && typeof m.value === 'boolean') {
        seat.assist = m.value
        room.game.setAssist(index, seat.assist)
        return
      }
      if (m.type === 'pause' && typeof m.value === 'boolean' && m.value !== seat.paused) {
        seat.paused = m.value
        resetInput(room)
        inform(room)
        return
      }
      if (!live(room) || room.seats.some((p) => p.paused)) return
      if (
        m.type === 'move' &&
        Number.isFinite(m.x) &&
        Number.isFinite(m.z) &&
        Math.abs(m.x) <= 1 &&
        Math.abs(m.z) <= 1
      ) {
        const sign = index === 0 ? 1 : -1
        seat.axis = { x: m.x * sign, z: m.z * sign }
        seat.moved = room.activity = now
      } else if (m.type === 'action' && actions.includes(m.shot)) {
        // One thumb can jump and the other smash in the same network tick.
        const channel = m.shot === 'jump' ? 'lastJump' : 'lastAction'
        if (now - (seat[channel] || 0) < 50) return
        seat[channel] = room.activity = now
        room.game.action(m.shot, index, m.aim)
      }
    })
  })
  let tick = 0,
    accumulated = 0,
    previous = performance.now()
  const timer = setInterval(() => {
    const clock = performance.now()
    accumulated = Math.min(accumulated + clock - previous, 150)
    previous = clock
    while (accumulated >= 1000 / 60) {
      accumulated -= 1000 / 60
      step()
    }
  }, 1000 / 60)
  function step() {
    tick++
    const now = Date.now()
    if (tick % 300 === 0)
      for (const ws of wss.clients) {
        if (
          now - ws.lastSeen > 16000 ||
          (!ws.joined && now - ws.connectedAt > 10000) ||
          ws.bufferedAmount > 262144
        )
          ws.terminate()
        else if (ws.readyState === 1) ws.ping()
      }
    for (const r of rooms.values()) {
      if (r.ended) {
        if (now - r.ended > 10000) closeRoom(r)
        continue
      }
      if (now - r.activity > 600000 || r.seats.some((s) => s.away && now - s.away > grace)) {
        closeRoom(r, 'expired')
        continue
      }
      if (!r.game || !live(r) || r.seats.some((p) => p.paused)) continue
      for (const s of r.seats) if (now - s.moved > 500) s.axis = neutral()
      r.game.update(1 / 60, r.seats[0].axis, r.seats[1].axis)
      if (r.changed || tick % 3 === 0) {
        broadcast(r, !!r.changed)
        r.changed = false
      }
      if (r.game.phase === 'end') r.ended = now
    }
  }
  timer.unref?.()
  wss.on('close', () => clearInterval(timer))
  return wss
}
