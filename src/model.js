import * as T from 'three'
import { limit } from './sport.js'
const PI = Math.PI
export const V = (...a) => new T.Vector3(...a)
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function graphic(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
const cube = new T.BoxGeometry(1, 1, 1),
  sphere = new T.SphereGeometry(1, 12, 8),
  plane = new T.PlaneGeometry(1, 1)
const mats = new Map()
export function paint(color, lit = true) {
  if (color.isMaterial) return color
  const key = color + '_' + lit
  if (!mats.has(key))
    mats.set(
      key,
      lit ? new T.MeshStandardMaterial({ color, roughness: 0.75 }) : new T.MeshBasicMaterial({ color }),
    )
  return mats.get(key)
}
export function shape(parent, geo, color, x, y, z, w = 1, h = 1, d = 1) {
  let obj = new T.Mesh(geo, paint(color))
  obj.position.set(x, y, z)
  obj.scale.set(w, h, d)
  parent.add(obj)
  return obj
}
export const box = (p, c, x, y, z, w, h, d) => shape(p, cube, c, x, y, z, w, h, d)
export const orb = (p, c, x, y, z, w, h, d) => shape(p, sphere, c, x, y, z, w, h, d)
export const panel = (p, c, x, y, z, w, h) => shape(p, plane, c, x, y, z, w, h)
export function decal(parent, map, x, y, z, w, h) {
  return panel(
    parent,
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide }),
    x,
    y,
    z,
    w,
    h,
  )
}
export function rod(parent, color, from, to, r, r2 = r) {
  let delta = to.clone().sub(from),
    mid = from.clone().lerp(to, 0.5)
  let m = shape(parent, new T.CylinderGeometry(r2, r, delta.length(), 10), color, ...mid.toArray())
  m.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize())
  return m
}
// Elliptical cross sections sculpt the face, tapered clothing and shoes.
function sculpt(p, c, sections, n = 15) {
  let pos = [],
    id = []
  sections.forEach(([y, w, d, z = 0, x = 0], i) => {
    for (let j = 0; j < n; j++) {
      let t = (2 * PI * j) / n
      pos.push(x + w * Math.sin(t), y, z + d * Math.cos(t))
      if (i) {
        let a = (i - 1) * n + j,
          b = (i - 1) * n + ((j + 1) % n)
        id.push(a, b, a + n, b, b + n, a + n)
      }
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(id)
  geo.computeVertexNormals()
  return shape(p, geo, c, 0, 0, 0)
}
function face(p, a) {
  const skin = a.skin,
    hair = a.hair
  sculpt(p, skin, [
    [-0.146, 0.01, 0.01, -0.038],
    [-0.134, 0.069, 0.072, -0.032],
    [-0.095, 0.115, 0.104, -0.012],
    [-0.035, 0.138, 0.13],
    [0.064, 0.142, 0.135],
    [0.123, 0.12, 0.115],
    [0.166, 0.008, 0.01],
  ])
  orb(p, hair, 0, 0.088, 0.022, 0.155, 0.123, 0.151)
  orb(p, hair, 0, 0.018, 0.093, 0.132, 0.107, 0.073)
  for (let s of [-1, 1]) {
    orb(p, skin, 0.137 * s, -0.036, 0, 0.026, 0.041, 0.025)
    orb(p, hair, s * 0.132, 0.037, -0.014, 0.017, 0.061, 0.049)
    const x = s * 0.057
    orb(p, 0xfff0cf, x, -0.021, -0.12, 0.031, 0.021, 0.012)
    orb(p, 0x251726, x, -0.021, -0.132, 0.015, 0.019, 0.006)
    orb(p, paint(0xffffff, false), x + 0.004, -0.014, -0.139, 0.005, 0.005, 0.003)
    orb(p, hair, x, 0.014, -0.13, 0.04, 0.008, 0.008).rotation.z = 0.14 * s
  }
  orb(p, skin, 0, -0.05, -0.131, 0.016, 0.019, 0.017)
  const smile = new T.CatmullRomCurve3([
    V(-0.038, -0.079, -0.115),
    V(0, -0.088, -0.124),
    V(0.038, -0.079, -0.115),
  ])
  shape(p, new T.TubeGeometry(smile, 10, 0.0045, 5, false), 0x591f22, 0, 0, 0)
  for (let j = 0; j < 8; j++) {
    let t = j / 7
    const lock = orb(
      p,
      hair,
      (t - 0.48) * 0.247,
      0.116 + Math.sin(t * 3) * 0.026,
      -0.092,
      0.044,
      0.065 + 0.02 * t,
      0.061,
    )
    lock.rotation.z = a.number === 11 ? -0.4 : 0.76
    lock.rotation.x = -0.34
  }
  if (a.number === 9 || a.number === 3)
    sculpt(p, a.trim, [
      [0.03, 0.154, 0.154, 0.009],
      [0.069, 0.161, 0.157, 0.009],
    ])
}
function racket(p, color) {
  rod(p, 0x171525, V(0, -0.075, 0), V(0, 0.116, 0), 0.019)
  rod(p, color, V(0, 0.116, 0), V(0, 0.382, 0), 0.009, 0.006)
  rod(p, 0x252133, V(0, 0.2, 0), V(0, 0.364, 0), 0.006)
  let ring = shape(p, new T.TorusGeometry(0.126, 0.008, 8, 44), color, 0, 0.531, 0)
  ring.scale.y = 1.36
  let rim = shape(p, new T.TorusGeometry(0.118, 0.004, 6, 40), 0x211828, 0, 0.531, 0)
  rim.scale.y = 1.36
  decal(
    p,
    graphic(128, 160, (ctx, w, h) => {
      ctx.beginPath()
      ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7)
      ctx.clip()
      ctx.fillStyle = '#f3eeee37'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#fff6dfdb'
      for (let i = 0; i < h; i += 9) {
        ctx.fillRect(i, 0, 1.6, h)
        ctx.fillRect(0, i, w, 1.6)
      }
    }),
    0,
    0.531,
    0,
    0.24,
    0.32,
  )
}
export class Athlete {
  constructor(parent, a) {
    this.root = group(parent)
    this.hips = group(this.root)
    this.body = group(this.hips)
    this.head = group(this.body, 0, 0.761, -0.02)
    const body = this.body,
      shirt = a.shirt,
      trim = a.trim,
      skin = a.skin,
      shorts = 0x17213a
    sculpt(this.hips, shorts, [
      [-0.104, 0.141, 0.073],
      [-0.053, 0.177, 0.123],
      [0.045, 0.18, 0.124],
      [0.093, 0.162, 0.11],
    ])
    sculpt(body, shirt, [
      [0.048, 0.186, 0.132],
      [0.081, 0.182, 0.124],
      [0.16, 0.161, 0.108],
      [0.38, 0.218, 0.131],
      [0.52, 0.211, 0.113],
      [0.568, 0.166, 0.09],
      [0.58, 0.068, 0.07],
    ])
    sculpt(body, trim, [
      [0.55, 0.117, 0.107],
      [0.589, 0.081, 0.088],
    ])
    sculpt(body, skin, [
      [0.57, 0.075, 0.077],
      [0.756, 0.069, 0.064],
    ])
    face(this.head, a)
    const ink = graphic(160, 160, (ctx) => {
      ctx.fillStyle = a.number === 11 ? '#21222f' : '#fff8e9'
      ctx.textAlign = 'center'
      ctx.font = 'bold 32px Game'
      ctx.fillText(a.name[0].toUpperCase(), 80, 38)
      ctx.font = '900 112px sans-serif'
      ctx.fillText(a.number, 80, 136)
    })
    decal(body, ink, 0, 0.345, 0.134, 0.275, 0.277)
    const badge = graphic(128, 128, (ctx) => {
      ctx.fillStyle = '#fff7df'
      ctx.beginPath()
      ctx.moveTo(8, 5)
      ctx.lineTo(120, 5)
      ctx.lineTo(110, 87)
      ctx.lineTo(64, 127)
      ctx.lineTo(18, 87)
      ctx.fill()
      ctx.fillStyle = '#162441'
      ctx.font = 'bold 79px Game'
      ctx.textAlign = 'center'
      ctx.fillText(a.number, 64, 89)
    })
    const patch = decal(body, badge, -0.095, 0.418, -0.12, 0.067, 0.077)
    patch.rotation.y = PI + 0.32
    this.arms = []
    this.legs = []
    for (const s of [-1, 1]) {
      const arm = group(body, s * 0.208, 0.483, 0),
        elbow = group(arm, 0, -0.307, 0),
        hand = group(elbow, 0, -0.306, 0)
      this.arms.push({ arm, elbow, hand })
      orb(arm, shirt, 0, 0, 0, 0.081, 0.081, 0.09)
      sculpt(arm, shirt, [
        [-0.187, 0.079, 0.081],
        [-0.036, 0.083, 0.092],
        [0.018, 0.079, 0.083],
      ])
      sculpt(arm, trim, [
        [-0.192, 0.08, 0.082],
        [-0.17, 0.08, 0.082],
      ])
      sculpt(arm, skin, [
        [-0.327, 0.052, 0.052],
        [-0.238, 0.059, 0.064],
        [-0.166, 0.067, 0.069],
        [-0.16, 0.001, 0.001],
      ])
      orb(elbow, skin, 0, 0, 0, 0.056, 0.058, 0.055)
      sculpt(elbow, skin, [
        [-0.289, 0.034, 0.036],
        [-0.19, 0.044, 0.044],
        [-0.087, 0.059, 0.059],
        [0, 0.052, 0.053],
      ])
      sculpt(elbow, s === 1 ? trim : shorts, [
        [-0.268, 0.041, 0.044],
        [-0.214, 0.045, 0.045],
      ])
      orb(hand, skin, 0, 0, 0, 0.047, 0.065, 0.048)
      orb(hand, skin, -s * 0.03, 0, -0.025, 0.026, 0.044, 0.027)
      if (s === 1) {
        this.bat = group(hand)
        racket(this.bat, a.number === 11 ? 0xff4733 : 0xffb237)
      }
      const leg = group(this.hips, s * 0.092, 0.008, 0),
        knee = group(leg, 0, -0.438, 0),
        shoe = group(knee, 0, -0.41, 0)
      this.legs.push({ leg, knee, shoe })
      sculpt(leg, shorts, [
        [-0.351, 0.089, 0.089],
        [-0.19, 0.103, 0.114],
        [0.013, 0.097, 0.118],
        [0.056, 0.078, 0.087],
      ])
      sculpt(leg, trim, [
        [-0.349, 0.09, 0.09],
        [-0.33, 0.092, 0.095],
      ])
      sculpt(leg, skin, [
        [-0.453, 0.062, 0.065],
        [-0.32, 0.079, 0.079],
      ])
      orb(knee, skin, 0, 0, 0, 0.064, 0.062, 0.062)
      sculpt(knee, skin, [
        [-0.38, 0.039, 0.041],
        [-0.213, 0.056, 0.062, 0.017],
        [-0.105, 0.065, 0.068, 0.012],
        [0, 0.06, 0.06],
      ])
      sculpt(knee, 0xfcf4da, [
        [-0.427, 0.048, 0.049],
        [-0.254, 0.056, 0.06, 0.014],
      ])
      sculpt(knee, shorts, [
        [-0.285, 0.055, 0.059, 0.013],
        [-0.267, 0.057, 0.061, 0.014],
      ])
      sculpt(shoe, 0xebece4, [
        [-0.088, 0.069, 0.154, -0.058],
        [-0.061, 0.072, 0.156, -0.058],
        [-0.031, 0.068, 0.142, -0.058],
        [0.019, 0.058, 0.091, -0.019],
        [0.047, 0.051, 0.061],
      ])
      sculpt(shoe, shirt, [
        [-0.091, 0.07, 0.155, -0.058],
        [-0.073, 0.073, 0.158, -0.058],
      ])
      orb(shoe, shorts, 0, -0.013, -0.108, 0.056, 0.021, 0.044)
    }
  }
  pose(p, t, preview = false) {
    const { root, body, head, hips } = this
    const s = p.side,
      run = limit(Math.hypot(p.vx, p.vz) / 4, 0, 1),
      swing = Math.sin(p.step),
      up = p.jump
    const bob = 0.012 * Math.sin(3 * t) + run * 0.055 * Math.abs(swing)
    const dive = p.dive ? Math.sin((PI * p.dive) / 0.75) : 0,
      win = p.mood > 0,
      lose = p.mood < 0
    const hit = limit(1 - p.hitAge / 0.51, 0, 1),
      high = p.reach > 1.63,
      back = p.lean < 0
    const celebrate = win ? 0.083 * Math.max(0, Math.sin(t * 8)) : 0
    root.position.set(p.x, 0, p.z)
    root.rotation.y = s < 0 ? PI : 0
    hips.position.y = 0.918 + bob + up + celebrate - dive * 0.52 - (lose ? 0.06 : 0)
    hips.rotation.x = -dive * 1.06
    hips.rotation.z = -(p.vx * s) * 0.04
    body.rotation.x =
      (preview ? 0.018 : -0.118) - run * 0.18 + (high ? 0.23 : -0.42) * hit - (lose ? 0.35 : 0)
    body.rotation.y =
      (preview ? 0.31 : 0.11) +
      swing * run * 0.31 +
      (back ? -0.87 : 0.82) * hit -
      (preview ? 0.04 : 0.16) * Math.sin(t * 3)
    head.rotation.x = -body.rotation.x * 0.65 + (preview ? -0.055 : 0.12) - (lose ? 0.48 : 0)
    head.rotation.y = preview ? -0.255 : -body.rotation.y * 0.62 + p.x * s * 0.12
    for (let j = 0; j < 2; j++) {
      const dir = j ? 1 : -1,
        { leg, knee, shoe } = this.legs[j]
      let phase = swing * dir * run,
        stretch = up * (dir > 0 ? 1.23 : -0.72)
      leg.rotation.x = 0.31 + phase * 0.77 + stretch - (lose ? 0.1 : 0)
      leg.rotation.z = dir * (0.122 + 0.095 * run) + phase * 0.14
      knee.rotation.x = -0.53 - Math.max(0, -phase) * 0.86 - up * 0.74
      shoe.rotation.x = -0.17 * (phase * run) - 0.05 - knee.rotation.x * 0.28
      const { arm, elbow, hand } = this.arms[j]
      let lift = 0.34 - phase * 0.67 + Math.sin(t * 3) * 0.07,
        wide = 0.18,
        flex = 0.8
      if (j) {
        lift = 0.47 - phase * 0.48
        wide = 0.51
        flex = 1.12
        if (preview) {
          lift = 0.18
          wide = 0.56
          flex = 1.15
        }
        if (p.wind) {
          lift += p.wind * 1.08
          wide += p.wind * 0.34 * p.lean
          flex -= p.wind * 0.72
        }
        if (hit) {
          const end = 1 - hit
          lift = mix(lift, high ? 2.68 - 2.31 * end : 1.18 + 0.38 * end, Math.min(1, hit * 3))
          wide = mix(wide, (back ? -0.73 : 0.73) - end * 1.34, hit)
          flex = mix(flex, 0.16 + end * 0.83, hit)
        }
        if (dive) {
          lift = 1.23
          flex = 0.1
        }
      } else if (hit || up) {
        lift = 0.51 + up
        wide = 0.71
      }
      if (win) {
        wide = 0.58
        lift = 2.41 + 0.38 * Math.sin(t * 8)
        flex = 0.43
      }
      if (lose) {
        lift = -0.1
        wide = 0.092
        flex = 0.26
      }
      arm.rotation.set(lift, 0, dir * wide, 'XZY')
      elbow.rotation.x = flex
      if (j) {
        let bat = this.bat
        hand.updateWorldMatrix(true, false)
        const rot = hand.getWorldQuaternion(new T.Quaternion()).invert()
        const q = root.getWorldQuaternion(new T.Quaternion())
        const toward = V(preview ? -0.02 : 0.21, 1, preview ? -0.036 : -0.23)
        if (hit) {
          const shoulder = arm.getWorldPosition(V())
          const contact = V(p.hitX, p.reach, p.hitZ).applyQuaternion(q).add(root.position)
          contact.y += up
          const line = contact.clone().sub(shoulder)
          // Align the racket head to the shuttle in world space, then recover.
          const target = new T.Quaternion().setFromUnitVectors(V(0, -1, 0), line.clone().normalize())
          const local = body.getWorldQuaternion(new T.Quaternion()).invert().multiply(target)
          const blend = limit(1 - p.hitAge / 0.23, 0, 1)
          arm.quaternion.slerp(local, blend)
          elbow.rotation.x *= 1 - blend
          hand.updateWorldMatrix(true, false)
          rot.copy(hand.getWorldQuaternion(new T.Quaternion())).invert()
          toward.copy(contact.sub(hand.getWorldPosition(V()))).applyQuaternion(q.clone().invert())
          toward.y -= 0.69 * (1 - hit)
        }
        if (dive || lose) toward.set(0.35, -1, -0.7)
        bat.quaternion
          .copy(rot)
          .multiply(q)
          .multiply(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), toward.normalize()))
        bat.rotateY(0.24)
      }
    }
  }
}
function mix(x, y, t) {
  return x + (y - x) * t
}
