import { Replay } from './replay.js'
import { equipment } from './equipment.js'
import { friendSocket } from './friends.js'
import { Flight, limit } from './sport.js'
import { fields } from './protocol.js'

// Each screen sees its owner on the near side. Wire coordinates always use seat 0.
export class Online {
  constructor(options, ui) {
    this.options = options
    this.ui = ui
    this.ping = 0
    this.lastAxis = ''
    this.connect()
  }
  connect() {
    if (this.closed) return
    let endpoint
    try {
      endpoint = new URL('/play', this.options.url || location.href)
      if (!['http:', 'https:'].includes(endpoint.protocol)) throw Error()
      endpoint.protocol = endpoint.protocol === 'https:' ? 'wss:' : 'ws:'
      this.socket = this.options.direct ? friendSocket(this.options) : new WebSocket(endpoint)
    } catch {
      queueMicrotask(() => this.fail('hosting'))
      return
    }
    const ws = this.socket
    const timeout = setTimeout(() => ws.close(), 12000)
    ws.onopen = () => {
      if (this.closed) return ws.close()
      clearTimeout(timeout)
      const { type, id, arena, period, code, kit, assist } = this.options
      this.send(
        this.room
          ? { type: 'resume', code: this.room.code, token: this.room.token }
          : { type, id, arena, period, code, kit, assist },
      )
      if (this.room) this.send({ type: 'assist', value: assist })
      const ping = () => {
        this.pingStart = performance.now()
        this.send({ type: 'ping' })
      }
      ping()
      this.heartbeat = setInterval(ping, 2500)
    }
    ws.onmessage = (e) => {
      if (this.closed) return
      const message = JSON.parse(e.data)
      if (message.type === 'pong') this.ping = Math.round(performance.now() - this.pingStart)
      if (message.type === 'room') {
        for (const seat of message.seats) seat.kit = equipment(seat.kit)
        this.room = message
        this.lost = false
        this.retries = 0
        this.lastAxis = ''
        if (this.blocked) this.targets = null
        this.ui.room(message)
      }
      if (message.type === 'frame') this.receive(message)
      if (message.type === 'error') this.fail(message.error)
    }
    ws.onclose = () => {
      clearTimeout(timeout)
      clearInterval(this.heartbeat)
      if (this.closed) return
      if (this.options.direct && this.options.type === 'create') return this.fail('peer')
      if (!this.room) return this.fail(this.options.direct ? 'peer' : 'hosting')
      this.lost = true
      this.targets = null
      this.ui.room(this.room)
      this.retries++
      if (this.retries > 10) return this.fail('expired')
      this.retry = setTimeout(() => this.connect(), Math.min(this.retries * 450, 3000))
    }
  }
  get blocked() {
    return this.lost || !this.room || this.room.seats.some((p) => !p.connected || p.paused)
  }
  send(m) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(m))
  }
  close(leave = true) {
    if (leave) this.send({ type: 'leave' })
    this.closed = true
    clearInterval(this.heartbeat)
    clearTimeout(this.retry)
    this.socket?.close()
  }
  fail(error) {
    this.close(false)
    this.ui.error(error)
  }
  move({ x, z }) {
    if (!this.game || this.blocked) return
    x = Math.round(x * 100) / 100
    z = Math.round(z * 100) / 100
    const key = x + ':' + z,
      now = performance.now()
    // Coalesce high-frequency pointer events but always send release immediately.
    if ((x || z) && this.lastAxis && this.lastAxis !== '0:0' && now - this.axisTime < 25) return
    if (key === this.lastAxis && (!(x || z) || now - this.axisTime < 145)) return
    this.lastAxis = key
    this.axisTime = now
    this.send({ type: 'move', x, z })
  }
  receive(m) {
    const flip = this.room.seat,
      sign = flip ? -1 : 1
    const order = (pair) => (flip ? [pair[1], pair[0]] : pair)
    const mirror = (p) => ({ ...p, x: p.x * sign, z: p.z * sign })
    const first = !this.game
    if (first) {
      if (!m.match) return
      this.game = {
        replay: new Replay(),
        players: order(this.room.seats).map((p, i) => ({ side: i ? -1 : 1, id: p.id, kit: p.kit })),
      }
    }
    const g = this.game
    g.timer = m.timer
    g.clock = m.clock
    if (m.match) {
      // A full refresh (including reconnects) may describe the same shot.
      // Preserve its identity so an extra snapshot cannot reset the replay.
      const sameFlight = g.phase === 'play' && g.hits === m.match.hits && g.flight
      Object.assign(g, m.match)
      g.receiver ^= flip
      if (g.winner !== null) g.winner ^= flip
      g.score.server ^= flip
      g.score.points = order(g.score.points)
      g.score.games = order(g.score.games)
      g.score.history = g.score.history.map(order)
      if (g.flight) {
        g.flight = Object.assign(sameFlight || Object.create(Flight.prototype), mirror(g.flight), {
          from: mirror(g.flight.from),
        })
      }
    }
    this.targets = order(m.players).map((row, i) => {
      const pose = mirror(Object.fromEntries(fields.map((k, n) => [k, row[n] ?? 0])))
      pose.vx *= sign
      pose.vz *= sign
      const p = g.players[i]
      // Stop immediately when the server reports no movement; never extrapolate players.
      if (first || (!pose.vx && !pose.vz)) {
        p.x = pose.x
        p.z = pose.z
      }
      const { x, z } = p
      Object.assign(p, pose, { x, z })
      return pose
    })
    g.request = m.pending && g.receiver === 0 ? { shot: m.pending } : null
    if (g.flight) {
      this.arrived = performance.now()
      this.flightTime = m.time
      g.flight.t = m.time
      g.pos = g.flight.at(m.time)
      g.replay.record(g, this.targets)
    } else g.pos = mirror(m.pos)
    if (first) this.ui.start(g)
    for (let [event, data] of m.events) {
      if (event === 'step') data *= sign
      if (event === 'hit') data.i ^= flip
      if (event === 'score') data.winner ^= flip
      if (event === 'serve') data ^= flip
      if (event !== 'end') this.ui.event(event, data)
    }
    if (g.phase === 'end') {
      this.close(false)
      this.ui.event('end')
    } else if (m.match && !m.events.length) this.ui.refresh()
  }
  render(dt) {
    if (!this.game || this.blocked || !this.targets) return
    const g = this.game
    const weight = 1 - Math.exp(-dt * 34)
    g.players.forEach((p, i) => {
      const dest = this.targets[i]
      p.x += (dest.x - p.x) * weight
      p.z += (dest.z - p.z) * weight
    })
    if (g.flight) {
      // Use the approved flight equation for display between snapshots. Only
      // the server can detect contact, end the rally, or award a point.
      const ahead = limit((performance.now() - this.arrived + this.ping / 2) * 0.001, 0, 0.115)
      g.flight.t = Math.min(this.flightTime + ahead, g.flight.time)
      g.pos = g.flight.at(g.flight.t)
    }
  }
}
