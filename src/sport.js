import { targetFor, aimedTime } from './aim.js'
import { equipment, rackets } from './equipment.js'
import { Replay, strongSmash, pointDelay, replayDuration } from './replay.js'
// x is across the net, z points at the home player, distances in metres.
export const limit = (x, a, b) => Math.max(a, Math.min(b, x))
export const strideLength = (speed) => 0.53 + 0.161 * Math.min(6.5, speed)
const jumpDuration = 0.64
const mix = (a, b, s) => a + (b - a) * s
export const athletes = [
  {
    name: ['Rafi', 'রাফি'],
    power: 90,
    speed: 64,
    control: 76,
    shirt: 0xea3424,
    trim: 0xffbd53,
    skin: 0xbc643c,
    hair: 0x201824,
    number: 7,
  },
  {
    name: ['Rony', 'রনি'],
    power: 74,
    speed: 86,
    control: 79,
    shirt: 0xe7e6db,
    trim: 0xf3aa25,
    skin: 0xa45530,
    hair: 0x191927,
    number: 11,
  },
  {
    name: ['Sami', 'সামি'],
    power: 78,
    speed: 75,
    control: 91,
    shirt: 0x139b9d,
    trim: 0xafffe1,
    skin: 0xd0814d,
    hair: 0x281718,
    number: 9,
  },
  {
    name: ['Nabil', 'নাবিল'],
    power: 83,
    speed: 79,
    control: 82,
    shirt: 0x4855d9,
    trim: 0xf3ecff,
    skin: 0x81402b,
    hair: 0x171320,
    number: 3,
  },
]
export class Score {
  constructor(quick = false) {
    this.quick = quick
    this.points = [0, 0]
    this.games = [0, 0]
    this.history = []
    this.server = 0
  }
  award(i) {
    const p = this.points
    this.server = i
    p[i]++
    if (this.quick ? p[i] >= 7 : p[i] === 30 || (p[i] >= 21 && p[i] - p[1 - i] >= 2)) {
      this.games[i]++
      this.history.push([...p])
      return this.games[i] === (this.quick ? 1 : 2) ? 'match' : 'game'
    }
    return 'point'
  }
}
// Solve dv/dt = -drag*v - g with a prescribed landing position and hang time.
export class Flight {
  constructor(start, x, z, time, kind, forceNet = false, speed = 0) {
    this.from = { ...start }
    this.x = x
    this.z = z
    this.time = time
    this.kind = kind
    this.drag = kind === 'smash' ? 2.25 : 1.52
    this.t = 0
    this.crossed = false
    if (kind === 'smash' && speed > 0) {
      // High-speed shuttle: integrate dv/dt = -c*v² along the ground.
      // At distance D, c*v0*T = exp(c*D)-1, independent of launch speed.
      const range = Math.hypot(x - start.x, z - start.z)
      this.curve = Math.expm1(0.15 * range)
      this.time = Math.max(0.145, this.curve / (0.15 * speed))
      if (!forceNet) {
        // The fraction of flight at the tape is fixed by geometry. Gravity
        // contributes a term proportional to T². Add only the required loft.
        const u = start.z / (start.z - z)
        const line = mix(start.y, 0.032, u)
        const lift = this.at(this.netTime()).y - line
        if (line < 1.59 && lift > 0)
          this.time = Math.max(this.time, Math.min(1.35, this.time * Math.sqrt((1.59 - line) / lift)))
      }
      this.launchSpeed = this.curve / (0.15 * this.time)
      return
    }
    // Add loft until the cork can clear the tape.
    if (!forceNet) {
      for (let i = 0; i < 40 && this.at(this.netTime()).y < 1.635; i++) this.time += 0.02
    }
  }
  netTime() {
    const f = this.from.z / (this.from.z - this.z)
    if (this.curve) return (this.time * Math.expm1(f * Math.log1p(this.curve))) / this.curve
    return -Math.log(1 - f * (1 - Math.exp(-this.time * this.drag))) / this.drag
  }
  at(t) {
    if (this.curve) {
      const b = this.curve / this.time
      const k = Math.log1p(b * t) / Math.log1p(this.curve)
      // Apply the same instantaneous drag to vertical velocity plus gravity.
      const arc = (13.8 / (4 * b * b)) * (k * this.curve * (2 + this.curve) - b * t * (2 + b * t))
      return {
        x: mix(this.from.x, this.x, k),
        z: mix(this.from.z, this.z, k),
        y: mix(this.from.y, 0.032, k) + arc,
      }
    }
    const d = this.drag,
      g = 13.8 / d,
      k = -Math.expm1(-d * t) / -Math.expm1(-d * this.time)
    return {
      x: mix(this.from.x, this.x, k),
      z: mix(this.from.z, this.z, k),
      y: mix(this.from.y, 0.032 + g * this.time, k) - g * t,
    }
  }
  contact(height) {
    for (let t = this.time; t > 0; t -= 0.01) if (this.at(t).y >= height) return t
    return this.time * 0.8
  }
  get out() {
    return Math.abs(this.x) > 2.61 || Math.abs(this.z) > 6.72
  }
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
function player(side, id) {
  return {
    side,
    id,
    x: 0,
    z: side * 3.6,
    vx: 0,
    vz: 0,
    jump: 0,
    air: 0,
    impact: 0,
    powerHit: 0,
    tiltX: 0,
    tiltZ: 0,
    step: 0,
    rest: 0,
    hitAge: 10,
    shot: '',
    lean: 1,
    dive: 0,
    mood: 0,
    reach: 1,
  }
}
export class Rally {
  constructor(options, emit) {
    this.emit = emit
    this.assists = [0, 1].map((i) => options.assists?.[i] !== false)
    this.online = !!options.online
    this.score = new Score(!this.online && options.quick)
    this.players = [player(1, options.player), player(-1, options.rival)]
    this.players.forEach((p, i) => (p.kit = equipment(options.kits?.[i])))
    if (!this.online) this.replay = new Replay()
    this.level = options.level
    this.pos = { x: 0, y: 0, z: 0 }
    this.phase = 'count'
    this.timer = 3
    this.clock = 0
    this.reset(true)
  }
  reset(initial = false) {
    this.hits = 0
    this.flight = null
    this.assist = null
    this.request = null
    this.last = ''
    this.winner = null
    this.reason = this.outcome = null
    this.receiver = this.score.server
    const even = this.score.points[this.receiver] % 2 === 0 ? 1 : -1
    this.players.forEach((p, i) => {
      // Humans keep their court position across rallies, even after losing serve.
      const place = initial || (i === 1 && !this.online)
      Object.assign(p, player(p.side, p.id), {
        x: place ? p.side * even * 0.92 : p.x,
        z: place ? p.side * (i === this.receiver ? 2.73 : 3.97) : p.z,
      })
    })
    this.hold()
  }
  hold() {
    let p = this.players[this.receiver]
    this.pos = { x: p.x - 0.23 * p.side, y: 1.06, z: p.z - 0.32 * p.side }
  }
  action(shot, i = 0, aim = null) {
    if (i !== 0 && (!this.online || i !== 1)) return
    if (this.phase !== 'play' && this.phase !== 'serve') return
    const p = this.players[i]
    if (shot === 'jump') {
      if (this.phase === 'play' && p.air === 0 && !p.dive) this.jump(p)
      return
    }
    if (this.receiver !== i) return
    if (this.phase === 'serve') {
      this.strike(i, shot, targetFor(aim, this.score.points[i]))
      return
    }
    if (shot === 'dive') {
      if (p.rest || this.flight.t < 0.12) return
      p.dive = 0.75
      p.rest = 3.4
      this.emit('dive')
    }
    this.request = { shot, aim: targetFor(aim), life: shot === 'dive' ? 0.71 : 1.1 }
  }
  jump(p) {
    // During a guided run, plant the foot before take-off. Otherwise
    // the previous sprint speed would carry the player past the shuttle.
    if (this.assist?.started && this.players[this.receiver] === p) {
      const f = this.flight
      const contact = Math.max(f.t, f.contact(2.5))
      const landing = f.at(contact)
      const t = Math.max(0.25, contact - f.t)
      const vx = (landing.x - p.x) / t
      const vz = (landing.z + p.side * 0.35 - p.z) / t
      const factor = Math.min(1, 5.5 / Math.max(0.01, Math.hypot(vx, vz)))
      p.vx = vx * factor
      p.vz = vz * factor
      this.assist = null
    }
    p.air = jumpDuration
    this.emit('jump')
  }
  strike(i, shot, target = this.request?.aim) {
    let p = this.players[i],
      op = this.players[1 - i],
      s = p.side,
      a = athletes[p.id],
      serve = this.phase === 'serve'
    const h = this.pos.y,
      level = this.level
    const bot = i === 1 && !this.online
    const rand = Math.random
    let x,
      z,
      duration,
      netFault = false
    const jumping = p.air > 0 || p.jump > 0.14
    if (serve) {
      x = -s * (this.score.points[i] % 2 === 0 ? 1 : -1) * (1 + rand() * 0.94)
      z = shot === 'drop' ? 2.6 : 5.65
      duration = shot === 'drop' ? 1.13 : 1.78
      shot = 'serve'
    } else {
      const aim = this.inputs?.[i]?.x || 0
      const precise = !bot && this.request?.life > 0.72 && h > 1.25
      let sign = rand() < 0.5 ? -1 : 1
      if (!bot) {
        if (Math.abs(aim) > 0.22) sign = Math.sign(aim)
        else sign = op.x ? -Math.sign(op.x) : -s
      } else if (rand() < 0.34 + 0.19 * level) sign = op.x > 0 ? -1 : 1
      x = sign * (1.34 + rand() * 0.86 + (bot ? level * 0.107 : Math.abs(aim) * 0.29))
      z = 5.3 + rand() * 0.94
      duration = 1.63 + rand() * 0.19
      if (shot === 'smash') {
        z = 3.7 + rand() * 1.87
        duration = 0.79 - 0.0024 * (a.power - 55) - (jumping ? 0.105 : 0) + (bot ? 0.115 - 0.04 * level : 0)
        duration *= 100 / rackets[p.kit.racket].power
        if (precise) x = sign * 2.45
        if (h < 1.03 && Math.abs(this.pos.z) < 3.8) netFault = true
      } else if (shot === 'drop') {
        z = 0.79 + rand() * 0.93
        duration = 1.02
      } else if (shot === 'dive') {
        x *= 0.49
        duration = 1.57
        z = 3.4
      }
      if (bot && rand() < 0.11 - 0.033 * level) {
        if (rand() < 0.5) x = sign * 2.96
        else {
          duration = 0.36
          netFault = true
        }
      }
      if (!bot && h < 0.45 && shot !== 'dive') x += sign * (1.45 - a.control * 0.009)
    }
    if (target && !bot) {
      x = s * target.x
      z = target.depth
      const range = Math.hypot(x - this.pos.x, -s * z - this.pos.z)
      duration = aimedTime(shot, range, duration)
    }
    p.hitAge = 0
    p.shot = shot
    p.lean = (this.pos.x - p.x) * s < -0.18 ? -1 : 1
    p.reach = h - p.jump
    p.hitX = (this.pos.x - p.x) * s
    p.hitZ = (this.pos.z - p.z) * s
    p.wind = 0
    this.phase = 'play'
    this.hits++
    this.request = null
    // A high contact on a jump drives the shuttle steeply. Low contacts
    // keep the net fault and the ordinary reach rules.
    const overhead = jumping && shot === 'smash' && h >= 1.45 && !p.dive
    this.last = overhead ? 'jumpSmash' : shot
    const speed = overhead ? ((39 + 0.22 * a.power + 9 * p.jump) * rackets[p.kit.racket].power) / 100 : 0
    this.flight = new Flight(this.pos, x, -s * z, duration, shot, netFault, speed)
    p.powerHit = overhead ? 1 : 0
    this.receiver = 1 - i
    this.assist = this.planRun()
    this.replay?.record(this)
    this.emit('hit', { shot, i, jumping })
    if (this.online) return
    const f = this.flight
    this.aiTime = f.contact(1.85)
    this.aiDelay = [0.42, 0.31, 0.21, 0.135][level] + rand() * 0.09
    const pressure = shot === 'smash' ? (jumping ? 0.15 : 0.085) : shot === 'drop' ? 0.076 : 0
    const fatigue = limit((this.hits - 4) * 0.021, 0, 0.23)
    this.aiMiss = rand() < [0.2, 0.105, 0.055, 0.018][level] + pressure + fatigue && this.hits > 2
    this.aiShot =
      shot === 'dive' || rand() < 0.16 + 0.079 * level ? 'smash' : rand() < 0.32 ? 'drop' : 'clear'
  }
  point(winner, reason) {
    this.reason = reason
    this.request = null
    this.winner = winner
    this.phase = 'point'
    this.timer = pointDelay + (reason === 'in' && strongSmash(this.flight) ? replayDuration : 0)
    this.outcome = this.score.award(winner)
    this.players.forEach((p, i) => {
      p.mood = i === winner ? 1 : -1
      p.tiltX = p.tiltZ = 0
      p.wind = 0
      p.vx = p.vz = 0
    })
    this.flight = null
    this.assist = null
    this.emit('score', { winner, reason, last: this.last, outcome: this.outcome })
  }
  setAssist(i, enabled) {
    if (this.assists[i] === enabled) return
    this.assists[i] = enabled
    if (this.phase !== 'play' || this.receiver !== i) return
    this.assist = enabled ? this.planRun() : null
  }
  // Intercept the descending shuttle in front of the racket. Lock this
  // target once per shot so a high clear doesn't pull us towards the net.
  planRun() {
    const i = this.receiver,
      f = this.flight
    if ((!this.online && i === 1) || !this.assists[i] || f.out) return null
    const crossing = f.netTime()
    if (f.at(crossing).y <= 1.55) return null
    const p = this.players[i],
      target = f.at(Math.max(crossing, f.time - 0.14))
    target.z = p.side * limit(p.side * target.z + 0.32, 0.38, 6.86)
    return { x: target.x, z: target.z, started: false }
  }
  runToShuttle(p, axis, dt) {
    const target = this.assist
    // Only genuine input affects shot direction. A manual override lasts
    // until the opponent returns the shuttle again.
    if (axis.x || axis.z || p.air || p.dive) {
      this.assist = null
      return false
    }
    if (this.flight.t < 0.065) return false
    const gap = distance(p, target)
    if (gap <= 0.16) {
      this.assist = null
      return false
    }
    target.started = true
    // Brake before reaching the target (v² = 2ad), with a small allowance
    // for the final foot plant. The same acceleration limits apply online.
    const speed = Math.min(5.25 + 0.023 * athletes[p.id].speed, Math.sqrt(2 * 21 * (gap - 0.15)))
    this.move(p, (target.x - p.x) / gap, (target.z - p.z) / gap, dt, speed)
    return true
  }
  move(p, dx, dz, dt, speed) {
    const len = Math.max(1, Math.hypot(dx, dz))
    dx /= len
    dz /= len
    // Drive off the planted leg, brake into a turn and carry momentum
    // through flight. Only the takeoff step can change jump direction.
    const oldVX = p.vx,
      oldVZ = p.vz
    const back = Math.max(0, dz * p.side)
    const top = speed * (1 - 0.08 * dx * dx - 0.14 * back * back)
    const x = dx * top,
      z = dz * top
    const delta = Math.hypot(x - oldVX, z - oldVZ)
    const braking = oldVX * (x - oldVX) + oldVZ * (z - oldVZ) < 0
    const airborne = p.air > 0
    const planting = !dx && !dz
    const push = airborne ? 0 : p.dive ? 15 : planting ? 36 : braking ? 30 : 21
    const split = !oldVX && !oldVZ && !airborne && !p.dive ? Math.min(1.35, top * 0.26) : 0
    const k = delta === 0 ? 1 : Math.min(1, (split + push * dt) / delta)
    p.vx = k === 1 ? x : mix(oldVX, x, k)
    p.vz = k === 1 ? z : mix(oldVZ, z, k)
    // The pelvis leans into acceleration and shifts back over the foot
    // on braking. Use body space so the guest sees the same weight shift.
    const response = 1 - Math.exp(-dt * 13)
    const lean = (prev, change) =>
      mix(prev, limit((change * p.side) / (Math.max(dt, 0.00001) * 26), -1, 1), response)
    p.tiltX = lean(p.tiltX, p.vx - oldVX)
    p.tiltZ = lean(p.tiltZ, p.vz - oldVZ)
    const oldX = p.x,
      oldZ = p.z
    p.x = limit(p.x + p.vx * dt, -3.03, 3.03)
    p.z = p.side * limit(p.z * p.side + p.vz * p.side * dt, 0.38, 6.86)
    if (p.x * Math.sign(p.vx) >= 3.03) p.vx = 0
    if (p.z * p.side <= 0.38 || p.z * p.side >= 6.86) p.vz = 0
    // Measure actual ground travel. Holding the stick against the boundary
    // cannot keep triggering steps, and a jump never plays running sounds.
    const travel = Math.hypot(p.x - oldX, p.z - oldZ)
    if (!travel || p.air || p.dive) return
    const stride = strideLength(Math.hypot(p.vx, p.vz))
    const prev = p.step
    p.step += (Math.PI * travel) / stride
    if (Math.floor(prev / Math.PI) !== Math.floor(p.step / Math.PI)) this.emit('step', p.side)
  }
  update(dt, input, other = { x: 0, z: 0 }) {
    this.clock += dt
    this.inputs = [input, other]
    const b = this.players[1]
    for (const p of this.players) {
      p.hitAge += dt
      p.rest = Math.max(0, p.rest - dt)
      p.dive = Math.max(0, p.dive - dt)
      p.impact = Math.max(0, p.impact - dt)
      if (p.air > 0) {
        p.air = Math.max(0, p.air - dt)
        p.jump = 0.5 * 9.81 * p.air * (jumpDuration - p.air)
        if (!p.air) {
          p.impact = 0.18
          this.emit('land')
        }
      }
    }
    if (this.phase === 'end') return
    if (this.phase === 'count' || this.phase === 'point') {
      this.timer -= dt
      if (this.timer <= 0) {
        if (this.phase === 'point') {
          if (this.outcome === 'match') {
            this.phase = 'end'
            this.emit('end')
            return
          }
          if (this.outcome === 'game') this.score.points = [0, 0]
          this.reset()
        }
        this.timer = 1.15
        this.phase = 'serve'
        this.emit('serve', this.receiver)
      }
      return
    }
    for (let i = 0; i < (this.online ? 2 : 1); i++) {
      const p = this.players[i],
        axis = this.inputs[i]
      if (i === this.receiver && this.assist && this.runToShuttle(p, axis, dt)) continue
      const speed = p.dive > 0.37 ? 7.25 : p.dive ? 1.2 : 4.38 + 0.021 * athletes[p.id].speed
      this.move(p, axis.x, axis.z, dt, speed)
    }
    if (this.phase === 'serve') {
      this.hold()
      this.timer -= dt
      if (!this.online && this.receiver === 1 && this.timer <= 0) this.strike(1, 'clear')
      return
    }
    const f = this.flight,
      ai = !this.online && this.receiver === 1
    f.t = Math.min(f.time, f.t + dt)
    this.pos = f.at(f.t)
    if (!this.online) {
      let tx = 0,
        tz = -3.32
      if (ai && f.t > this.aiDelay) {
        const q = f.at(Math.max(f.t, this.aiTime))
        tx = q.x + 0.2
        tz = q.z - 0.31
        if (this.aiMiss) tx += tx > 0 ? -2.65 : 2.65
        if (
          this.aiShot === 'smash' &&
          f.t > this.aiTime - 0.19 &&
          f.t < this.aiTime &&
          b.air === 0 &&
          this.level > 1
        )
          this.jump(b)
      }
      this.move(b, (tx - b.x) * 3.8, (tz - b.z) * 3.8, dt, [3.35, 4.25, 5.35, 6.2][this.level])
    }
    this.replay?.record(this)
    if (!f.crossed && f.t >= f.netTime()) {
      if (f.at(f.netTime()).y <= 1.55) {
        this.point(this.receiver, 'net')
        return
      }
      f.crossed = true
    }
    if (f.t >= f.time) {
      this.point(f.out ? this.receiver : 1 - this.receiver, f.out ? 'out' : 'in')
      return
    }
    if (this.request) {
      this.request.life -= dt
      if (this.request.life <= 0) this.request = null
    }
    if (!f.crossed || Math.abs(this.pos.z) < 0.26) return
    const p = this.players[this.receiver],
      dist = distance(this.pos, p),
      height = this.pos.y - p.jump
    if (ai || this.request) {
      p.wind = limit((3.7 - height) * 0.77, 0, 1) * limit(2.3 - dist, 0, 1)
      p.lean = (this.pos.x - p.x) * p.side < -0.18 ? -1 : 1
    } else p.wind = 0
    if (ai) {
      if (f.t < this.aiTime || f.out) return
      if (dist < 1.12 && height > 0.3 && height < 2.53 && this.pos.z > b.z - 0.52)
        this.strike(1, height < 1.4 ? 'clear' : this.aiShot)
      else if (dist < 1.66 && height < 0.84 && this.level >= 2 && !this.aiMiss) {
        b.dive = 0.71
        this.strike(1, 'dive')
      }
    } else if (this.request) {
      const shot = this.request.shot,
        dive = shot === 'dive'
      // A quick Space + K is one stroke. Give take-off a few frames
      // when the cork is still high enough to avoid a late miss.
      if (shot === 'smash' && p.air > jumpDuration - 0.065 && height > 2.08 && f.time - f.t > 0.16) return
      const radius = dive ? 1.85 : 1.003 + athletes[p.id].control * 0.003 + rackets[p.kit.racket].reach
      if (
        dist < radius &&
        height > (dive ? 0.06 : 0.2) &&
        height < (dive ? 1.26 : 2.39) &&
        (this.pos.z - p.z) * p.side < 0.58
      ) {
        this.strike(this.receiver, shot)
      }
    }
  }
}
