import { uniform, rackets } from './equipment.js'
import { plantLeg } from './footwork.js'
import { inflateSync } from 'three/addons/libs/fflate.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import athleteModel from './assets/athlete.glb'
import spectatorModel from './assets/spectator.glb'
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
  draw(c.getContext('2d', { willReadFrequently: true }), w, h)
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
const hoops = rackets.map(({ thickness }) => new T.TorusGeometry(0.126, 0.012 * thickness, 8, 44))
function racket(p) {
  const color = new T.MeshBasicMaterial()

  rod(p, 0x171525, V(0, -0.075, 0), V(0, 0.116, 0), 0.019)
  rod(p, color, V(0, 0.116, 0), V(0, 0.382, 0), 0.009, 0.006)
  rod(p, 0x252133, V(0, 0.2, 0), V(0, 0.364, 0), 0.006)
  const head = group(p)
  const ring = shape(head, hoops[0], color, 0, 0.531, 0)
  ring.scale.y = 1.36
  const rim = shape(head, new T.TorusGeometry(0.118, 0.004, 6, 40), 0x211828, 0, 0.531, 0)
  rim.scale.y = 1.36
  decal(
    head,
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
  return ({ frame, racket }) => {
    color.color.setHex(frame)
    head.scale.x = rackets[racket].width
    ring.geometry = hoops[racket]
  }
}

// The GLBs use local joint pivots. U encodes a uniform/skin palette slot,
// V holds baked occlusion. Keep these shared buffers immutable across kits.
let rigs
export async function loadRigs() {
  const loader = new GLTFLoader()
  rigs = await Promise.all(
    [athleteModel, spectatorModel].map(async (file) => {
      const bytes = inflateSync(file)
      const gltf = await loader.parseAsync(bytes.buffer, '')
      return gltf.scene
    }),
  )
}
export function rig(crowd = false) {
  const root = rigs[+crowd].clone()
  const get = (k) => root.getObjectByName(k)
  const pair = (...keys) => [0, 1].map((i) => Object.fromEntries(keys.map((k) => [k, get(k + i)])))
  return {
    root,
    hips: get('hips'),
    body: get('body'),
    head: get('head'),
    arms: pair('arm', 'elbow', 'hand'),
    legs: pair('leg', 'knee', 'shoe'),
  }
}
export function kit(geo, a) {
  const g = geo.clone()
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.attributes.uv.count * 3), 3))
  tint(g, a)
  return g
}
function tint(geo, a) {
  const colors = [
    a.skin,
    a.shirt,
    a.trim,
    a.shorts ?? 0x17213a,
    0xfcf4da,
    0xebece4,
    a.hair,
    0x211219,
    0xeee4d5,
    0x8d4338,
  ].map((h) => new T.Color(h))
  const uv = geo.attributes.uv,
    out = geo.attributes.color.array
  for (let i = 0; i < uv.count; i++) {
    const c = colors[Math.round(uv.getX(i) * 10)],
      f = uv.getY(i)
    out[i * 3] = c.r * f
    out[i * 3 + 1] = c.g * f
    out[i * 3 + 2] = c.b * f
  }
  geo.attributes.color.needsUpdate = true
}
export class Athlete {
  constructor(parent, a) {
    Object.assign(this, rig())
    parent.add(this.root)
    const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })
    this.base = a
    this.fabric = []
    this.root.traverse((m) => {
      if (!m.isMesh) return
      m.geometry = kit(m.geometry, a)
      this.fabric.push(m.geometry)
      m.material = material
    })
    const body = this.body
    this.head.scale.set(a.number === 11 ? 0.96 : 1.07, a.number === 7 ? 0.986 : 1.025, 1)
    body.scale.x = a.number === 7 ? 1.025 : a.number === 9 ? 0.93 : 1
    if (a.number === 9 || a.number === 3)
      shape(
        this.head,
        new T.CylinderGeometry(0.091, 0.09, 0.023, 24, 1, true),
        a.trim,
        0,
        0.05,
        0,
        1,
        1,
        1.22,
      )
    if (a.number === 11) orb(this.head, a.hair, 0.016, 0.119, -0.021, 0.084, 0.058, 0.088).rotation.z = -0.32
    this.bat = group(this.arms[1].hand)
    this.setRacket = racket(this.bat)
    this.ink = graphic(256, 256, () => {})
    decal(body, this.ink, 0, 0.345, 0.134, 0.304, 0.277)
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
  }
  dress(kit) {
    if (this.currentKit === kit && this.dressed) return
    this.currentKit = kit
    this.dressed = true
    const a = uniform(this.base, kit)
    for (const geo of this.fabric) tint(geo, a)
    this.setRacket(a)
    const ctx = this.ink.image.getContext('2d')
    ctx.clearRect(0, 0, 256, 256)
    const shade = new T.Color(a.shirt)
    ctx.fillStyle = shade.r * 0.21 + shade.g * 0.72 + shade.b * 0.07 > 0.42 ? '#16192c' : '#fff8e9'
    ctx.textAlign = 'center'
    ctx.font = 'bold 46px Game'
    ctx.fillText((a.nickname || a.name[0]).toUpperCase(), 128, 54, 250)
    ctx.font = '900 166px sans-serif'
    ctx.fillText(a.number, 128, 215)
    this.ink.needsUpdate = true
  }
  pose(p, t, preview = false) {
    this.dress(p.kit)
    const { root, body, head, hips } = this
    const s = p.side,
      speed = Math.hypot(p.vx, p.vz),
      run = limit(speed / 4.7, 0, 1),
      swing = Math.cos(p.step - 0.6),
      up = p.jump
    const landing = p.air > 0 && p.air < 0.14 ? 0.039 * Math.sin((PI * p.air) / 0.14) : 0
    const cushion = p.impact ? 0.071 * Math.sin((PI * p.impact) / 0.18) : 0
    const shift = p.tiltX || 0,
      drive = p.tiltZ || 0
    const load = 0.035 * Math.hypot(shift, drive)
    const bob =
      -cushion - load - landing + 0.012 * Math.sin(3 * t) + run * (0.03 * Math.sin(2 * p.step - 2.62) - 0.052)
    const dive = p.dive ? Math.sin((PI * p.dive) / 0.75) : 0,
      win = p.mood > 0,
      lose = p.mood < 0
    const hit = limit(1 - p.hitAge / 0.51, 0, 1),
      high = p.reach > 1.63,
      back = p.lean < 0
    const celebrate = win ? 0.083 * Math.max(0, Math.sin(t * 8)) : 0
    root.position.set(p.x, 0, p.z)
    root.rotation.y = s < 0 ? PI : 0
    hips.position.y = 0.893 + bob + up + celebrate - dive * 0.52 - (lose ? 0.06 : 0)
    hips.rotation.x = -dive * 1.06
    hips.rotation.z = -(p.vx * s) * 0.018 - shift * 0.104
    hips.rotation.y = run * (0.11 * swing - 0.048 * p.vx * s) * (1 - hit)
    body.rotation.x =
      (preview ? 0.018 : -0.118) +
      p.vz * s * 0.022 +
      drive * 0.16 -
      cushion * 1.17 -
      run * 0.055 +
      (high ? 0.23 : -0.42) * hit -
      (lose ? 0.35 : 0)
    const turn = limit(p.vx * s * 0.07, -0.42, 0.42)
    body.rotation.z = -shift * 0.064
    body.rotation.y =
      -turn -
      hips.rotation.y +
      (preview ? 0.31 : 0.11) +
      swing * run * 0.11 +
      (back ? -0.87 : 0.82) * hit -
      (preview ? 0.04 : 0.16) * Math.sin(t * 3)
    head.rotation.x = -body.rotation.x * 0.65 + (preview ? -0.055 : 0.12) - (lose ? 0.48 : 0)
    head.rotation.y = preview ? -0.255 : -body.rotation.y * 0.62 + p.x * s * 0.12
    for (let j = 0; j < 2; j++) {
      const dir = j ? 1 : -1,
        { leg, knee, shoe } = this.legs[j]
      const phase = swing * dir * run
      if (up || dive) {
        const stretch = up * (dir > 0 ? 1.23 : -0.72)
        leg.rotation.set(0.31 + landing * 3.1 + stretch - dive * 0.22, 0, dir * (0.122 + 0.18 * dive))
        knee.rotation.set(-0.53 - landing * 5.8 - up * 0.74 - 0.3 * dive, 0, 0)
        shoe.rotation.set(-0.05 - knee.rotation.x * 0.28, 0, 0)
      } else plantLeg(hips, this.legs[j], j, p, speed)
      const { arm, elbow, hand } = this.arms[j]
      let lift = 0.34 - phase * p.vz * s * 0.102 + Math.sin(t * 3) * 0.07,
        wide = 0.18 + Math.abs(p.vx) * 0.065,
        flex = 0.8
      if (j) {
        lift = 0.47 - phase * p.vz * s * 0.084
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
