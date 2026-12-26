import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { athletes, limit } from './sport.js'
import { Athlete, group, shape, decal, graphic, V, orb, paint, rod } from './model.js'
import { makeArena } from './arena.js'
const PI = Math.PI
let lite = false
// Consolidate fixed parts on each articulated joint, retaining its local pivot.
function optimize(avatar) {
  const mat = lite
    ? new T.MeshLambertMaterial({ vertexColors: true })
    : new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.76 })
  function merge(g) {
    const part = g.children.filter(
      (m) => m.isMesh && m.material.isMeshStandardMaterial && !m.material.vertexColors,
    )
    if (part.length > 1) {
      let geos = part.map((m) => {
        m.updateMatrix()
        const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
        geo.applyMatrix4(m.matrix)
        geo.deleteAttribute('uv')
        const colors = new Float32Array(geo.attributes.position.count * 3)
        for (let i = 0; i < colors.length; i += 3) m.material.color.toArray(colors, i)
        geo.setAttribute('color', new T.BufferAttribute(colors, 3))
        m.removeFromParent()
        return geo
      })
      g.add(new T.Mesh(mergeGeometries(geos), mat))
      geos.forEach((m) => m.dispose())
    }
    g.children.filter((child) => child.children.length).forEach(merge)
  }
  merge(avatar.root)
  if (lite) {
    avatar.root.traverse((m) => {
      if (m.material?.vertexColors) m.material = mat
    })
  }
  return avatar
}
function shadows(scene) {
  const texture = graphic(512, 512, () => {})
  const target = texture.image.getContext('2d'),
    world = V()
  const layer = document.createElement('canvas')
  layer.width = layer.height = 512
  const c = layer.getContext('2d')
  target.setTransform(32, 0, 0, 32, 256, 256)
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  let m = decal(scene, texture, 0, 0.01, 0, 16, 16)
  m.rotation.x = -PI / 2
  m.renderOrder = -2
  c.setTransform(32, 0, 0, 32, 256, 256)
  let daylight = false
  const project = (bone, side) => {
    bone.getWorldPosition(world)
    if (daylight) return [world.x - 0.7 * world.y, world.z - 0.4 * world.y]
    const f = world.y / Math.max(0.42, 2.95 - world.y)
    return [world.x + (world.x - side * 3.74) * f, world.z * (1 + f)]
  }
  return (models, pos, day) => {
    daylight = day
    target.clearRect(-8, -8, 16, 16)
    target.fillStyle = '#1b0d15'
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.strokeStyle = c.fillStyle = '#180e19'
    for (const a of models) {
      let { x, z } = a.root.position
      target.globalAlpha = 0.39
      target.beginPath()
      target.ellipse(x, z, 0.38, 0.16, 0, 0, 7)
      target.fill()
      for (const s of daylight ? [1] : [-1, 1]) {
        const line = (width, ...bones) => {
          c.beginPath()
          c.lineWidth = width
          bones.forEach((bone, j) => c[j ? 'lineTo' : 'moveTo'](...project(bone, s)))
          c.stroke()
        }
        c.clearRect(-8, -8, 16, 16)
        c.globalAlpha = 1
        line(0.28, a.hips, a.arms[0].arm)
        line(0.28, a.hips, a.arms[1].arm)
        line(0.13, a.hips, a.head)
        c.beginPath()
        c.arc(...project(a.head, s), 0.145, 0, 7)
        c.fill()
        for (let { leg, knee, shoe } of a.legs) line(0.16, leg, knee, shoe)
        for (let { arm, elbow, hand } of a.arms) line(0.18, arm, elbow, hand)
        target.globalAlpha = 0.24
        target.drawImage(layer, -8, -8, 16, 16)
      }
    }
    target.globalAlpha = 0.65 / (1 + pos.y * 0.5)
    target.beginPath()
    target.ellipse(pos.x, pos.z, 0.128, 0.098, 0, 0, 7)
    target.fill()
    texture.needsUpdate = true
  }
}
function shuttle(scene) {
  const g = group(scene)
  orb(g, 0xffefe1, 0, 0.043, 0, 0.037, 0.047, 0.037)
  const white = paint(0xfff8ed, false)
  for (let i = 0; i < 12; i++) {
    let a = (i * 2 * PI) / 12
    rod(
      g,
      white,
      V(Math.cos(a) * 0.024, 0.023, Math.sin(a) * 0.024),
      V(Math.cos(a) * 0.075, -0.116, Math.sin(a) * 0.075),
      0.006,
      0.015,
    )
  }
  shape(
    g,
    new T.CylinderGeometry(0.027, 0.07, 0.115, 15, 1, true),
    new T.MeshBasicMaterial({ color: 0xfff4db, transparent: true, opacity: 0.83, side: T.DoubleSide }),
    0,
    -0.054,
    0,
  )
  shape(g, new T.CylinderGeometry(0.036, 0.035, 0.016), 0x39243b, 0, 0.017, 0)
  const trail = [],
    trailGeo = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 15; i++)
    trail.push(
      shape(
        scene,
        trailGeo,
        new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
        0,
        0,
        0,
        1,
        1,
        1,
      ),
    )
  const target = group(scene)
  for (let [color, r1, r2] of [
    [0x182132, 0.247, 0.486],
    [0x12e6ff, 0.303, 0.414],
  ]) {
    shape(target, new T.RingGeometry(r1, r2, 48), paint(color, false), 0, r1 * 0.03, 0).rotation.x = -PI / 2
  }
  const up = V(0, 1, 0)
  return (game) => {
    const f = game.flight,
      pos = game.pos
    g.visible = game.phase !== 'point' && game.phase !== 'end'
    g.position.copy(pos)
    g.scale.setScalar(1.12 - pos.z * 0.032)
    if (f) {
      const v = V()
        .copy(f.at(f.t + 0.008))
        .sub(pos)
        .normalize()
      g.quaternion.setFromUnitVectors(up, v)
      g.rotateY(f.t * 19)
    } else g.rotation.set(0, 0, 0.25)
    target.visible = !!f && !game.receiver && !f.out
    if (f) {
      target.position.set(f.x, 0.015, f.z)
      target.scale.setScalar(0.93 + 0.065 * Math.sin(f.t * 13))
    }
    trail.forEach((m, i) => {
      m.visible = !!f && f.t > (i + 1) * 0.007
      if (!m.visible) return
      const v = f.at(f.t - (i + 1) * 0.007)
      m.position.copy(v)
      m.scale.setScalar(0.05 * (1 - i / 17))
      m.material.color.setHex(f.kind === 'smash' ? 0xffaf55 : 0xfffdfa)
      m.material.opacity = (1 - i / 15) * (f.kind === 'smash' ? 0.91 : 0.36)
    })
  }
}
function portrait() {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(30, 2 / 3, 0.075, 12)
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  const gl = renderer.getContext(),
    debug = gl.getExtension('WEBGL_debug_renderer_info')
  lite = !!debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  renderer.setSize(300, 450, false)
  const all = []
  cam.position.set(0, 1.55, -2.16)
  cam.lookAt(0, 1.39, 0)
  scene.add(new T.HemisphereLight(0xffefe2, 0xdeb3a2, 1.5))
  for (const [x, y, z, color, int] of [
    [-2, 2, -3, 0xffddbc, 2.05],
    [2, 2, 1, 0xffbd7c, 3],
    [-2, 1, 1, 0x99cbff, 2.7],
  ]) {
    const key = new T.DirectionalLight(color, int)
    key.position.set(x, y, z)
    scene.add(key)
  }
  let prev = 0
  return (canvas, id, t) => {
    if (t - prev < 0.066 && canvas.dataset.loaded) return
    prev = t
    if (!all[id]) all[id] = optimize(new Athlete(scene, athletes[id]))
    all.forEach((p, i) => (p.root.visible = i === id))
    const p = all[id]
    p.pose({ x: -0.085, z: 0, side: 1, vx: 0, vz: 0, hitAge: 5, step: 0, jump: 0 }, t, true)
    renderer.render(scene, cam)
    const c = canvas.getContext('2d')
    c.clearRect(0, 0, 300, 450)
    c.drawImage(renderer.domElement, 0, 0)
    canvas.dataset.loaded = 1
  }
}
export class View {
  constructor() {
    const scene = (this.scene = new T.Scene()),
      cam = (this.cam = new T.PerspectiveCamera(51, 1, 0.15, 65))
    this.portrait = portrait()
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2', {
      antialias: !lite,
      alpha: false,
      powerPreference: 'high-performance',
    })
    if (!context) throw new Error('WebGL 2 is required')
    this.r = new T.WebGLRenderer({ canvas, context, alpha: false })
    document.querySelector('#stage').appendChild(this.r.domElement)
    this.arena = makeArena(scene, lite)
    this.models = []
    this.shade = shadows(scene)
    this.bird = shuttle(scene)
    this.r.shadowMap.type = T.PCFSoftShadowMap
    this.focus = 0
    this.follow = 0
    this.zoom = 0
    this.look = 0
    this.resize(2)
  }
  resize(q) {
    this.q = q
    this.background = null
    this.r.shadowMap.enabled = !lite && q >= 2
    this.r.shadowMap.autoUpdate = false
    this.r.shadowMap.needsUpdate = true
    let w = innerWidth,
      h = innerHeight
    this.cam.aspect = w / h
    this.r.setPixelRatio(
      Math.min(
        devicePixelRatio,
        [650, 910, 1290, 1700][q] / h,
        2050 / w,
        lite ? Math.sqrt([156000, 215000, 292000, 464000][q] / (w * h)) : Infinity,
      ),
    )
    this.r.setSize(w, h, false)
    this.cam.updateProjectionMatrix()
  }
  draw(game, opt, t, dt, menu) {
    const { scene, cam, r } = this
    const key = [opt.arena, opt.bn, opt.player].join('-')
    if (lite && menu && key === this.background) {
      const canvas = document.querySelector('#portrait')
      if (canvas && !canvas.dataset.loaded) this.portrait(canvas, opt.player, t)
      return
    }
    this.background = menu ? key : null
    if (this.activeArena !== opt.arena) {
      this.activeArena = opt.arena
      r.shadowMap.needsUpdate = true
    }
    this.arena.set(opt.arena, opt.bn)
    this.arena.update(t, game, opt.arena)
    this.models.forEach((m) => (m.root.visible = false))
    const active = game.players.map((p) => {
      let id = p.id
      if (!this.models[id]) this.models[id] = optimize(new Athlete(scene, athletes[id]))
      const a = this.models[id]
      a.root.visible = true
      a.pose(p, t)
      a.root.updateMatrixWorld(true)
      return a
    })
    this.shade(active, game.pos, opt.arena === 3)
    this.bird(game)
    const p = game.players[0],
      smash = game.flight?.kind === 'smash'
    let k = 1 - Math.exp(-4.6 * dt)
    this.focus += ((menu ? 0.76 * Math.sin(t * 0.24) : p.x * 0.76) - this.focus) * k
    this.follow += ((menu ? 0 : (p.z - 3.1) * 0.51) - this.follow) * k
    this.look += ((menu ? 0 : (p.z - 3.1) * 0.051) - this.look) * k
    this.zoom += ((smash ? 0.85 : 0) - this.zoom) * k
    const offset = Math.max(0, 0.5625 / cam.aspect - 1)
    cam.fov = 51.4 + offset * 34 - this.zoom * 1.6
    cam.position.set(this.focus, 8.26 + this.follow * 0.47, 16.43 + this.follow - this.zoom * 0.51)
    cam.lookAt(this.focus * 0.23, 0.038 - this.look, 0)
    cam.updateProjectionMatrix()
    r.render(scene, cam)
    const canvas = document.querySelector('#portrait')
    if (canvas) this.portrait(canvas, opt.player, t)
  }
}
