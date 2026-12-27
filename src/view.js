import { pointDelay } from './replay.js'
import { shadows } from './shadows.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { athletes, limit } from './sport.js'
import { Athlete, group, shape, decal, graphic, V, orb, paint } from './model.js'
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
function shuttle(scene) {
  const g = group(scene)
  orb(g, 0xffefe1, 0, 0.043, 0, 0.037, 0.047, 0.037)
  // All feathers share one tapered mesh and follow the shuttle as a unit.
  const feathers = new T.InstancedMesh(
    new T.CylinderGeometry(0.015, 0.006, 1, 10),
    paint(0xfff8ed, false),
    12,
  )
  const up = V(0, 1, 0)
  const pose = new T.Object3D()
  for (let i = 0; i < feathers.count; i++) {
    const a = (2 * PI * i) / feathers.count
    const base = V(Math.cos(a) * 0.024, 0.023, Math.sin(a) * 0.024)
    const tip = V(Math.cos(a) * 0.075, -0.116, Math.sin(a) * 0.075)
    pose.position.lerpVectors(base, tip, 0.5)
    pose.scale.y = tip.distanceTo(base)
    pose.quaternion.setFromUnitVectors(up, tip.sub(base).normalize())
    pose.updateMatrix()
    feathers.setMatrixAt(i, pose.matrix)
  }
  g.add(feathers)
  shape(
    g,
    new T.CylinderGeometry(0.027, 0.07, 0.115, 15, 1, true),
    new T.MeshBasicMaterial({ color: 0xfff4db, transparent: true, opacity: 0.83, side: T.DoubleSide }),
    0,
    -0.054,
    0,
  )
  shape(g, new T.CylinderGeometry(0.036, 0.035, 0.016), 0x39243b, 0, 0.017, 0)
  // Join consecutive samples of the physical flight, so even the fastest
  // smash leaves a continuous, tapering trail on a slow display.
  const count = 15
  const trailGeo = new T.CylinderGeometry(1, 0.925, 1, 6, 1, true)
  const tint = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  for (let i = 0; i < count; i++) tint.setXYZW(i, 1, 1, 1, (1 - i / count) ** 1.6)
  trailGeo.setAttribute('color', tint)
  const trail = new T.InstancedMesh(
    trailGeo,
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true }),
    count,
  )
  const last = V(),
    sample = V(),
    delta = V()
  trail.frustumCulled = false
  trail.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const ring = new T.Mesh(
    new T.RingGeometry(0.89, 1, 48),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  scene.add(trail, ring)
  const target = group(scene)
  for (let [color, r1, r2] of [
    [0x182132, 0.247, 0.486],
    [0x12e6ff, 0.303, 0.414],
  ]) {
    shape(target, new T.RingGeometry(r1, r2, 48), paint(color, false), 0, r1 * 0.03, 0).rotation.x = -PI / 2
  }
  return (game, reduced) => {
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
    target.visible = !!f && !game.receiver && !f.out && !game.replaying
    if (f) {
      target.position.set(f.x, 0.015, f.z)
      target.scale.setScalar(0.93 + 0.065 * Math.sin(f.t * 13))
    }
    trail.visible = !!f && f.t > 0.001
    if (trail.visible) {
      const smash = f.kind === 'smash'
      const interval = Math.min(f.t / count, smash ? 0.005 : 0.006)
      last.copy(pos)
      for (let i = 0; i < count; i++) {
        sample.copy(f.at(Math.max(0, f.t - (i + 1) * interval)))
        delta.subVectors(last, sample)
        const radius = (smash ? 0.045 : 0.035) * (1 - i / count)
        pose.scale.set(radius, delta.length() * 1.05, radius)
        pose.position.lerpVectors(last, sample, 0.5)
        pose.quaternion.setFromUnitVectors(up, delta.normalize())
        pose.updateMatrix()
        trail.setMatrixAt(i, pose.matrix)
        last.copy(sample)
      }
      trail.instanceMatrix.needsUpdate = true
      trail.material.color.setHex(smash ? 0xffad32 : 0xfffbea)
      trail.material.opacity = smash ? 0.95 : 0.43
    }
    const landing = game.phase === 'point' && game.reason === 'in'
    const hit = f?.kind === 'smash' && f.t < 0.15
    const age = landing ? (pointDelay - game.timer) / 0.52 : hit ? f.t / 0.15 : 1
    ring.visible = !reduced && age >= 0 && age < 1
    if (ring.visible) {
      const origin = landing ? pos : f.from
      ring.position.set(origin.x, landing ? 0.03 : origin.y, origin.z)
      ring.rotation.x = landing ? -PI / 2 : 0
      ring.scale.setScalar(0.065 + (landing ? 0.54 : 0.29) * (1 - (1 - age) ** 2))
      ring.material.opacity = 0.94 * (1 - age) ** 1.45
      ring.material.color.setHex(landing ? (game.winner === 0 ? 0x6effde : 0xff8a69) : 0xffdb75)
    }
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
  let prev = 0,
    angle = 0,
    start = 0,
    target = 0,
    since = 0,
    previousCanvas
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  return (canvas, id, t, kit) => {
    if (t - prev < 0.066 && canvas.dataset.loaded) return
    prev = t
    if (!all[id]) all[id] = optimize(new Athlete(scene, athletes[id]))
    all.forEach((p, i) => (p.root.visible = i === id))
    const p = all[id]
    const full = canvas.hasAttribute('data-full')
    const next = canvas.dataset.full === 'back' ? PI : 0
    if (canvas !== previousCanvas || reduced.matches) {
      previousCanvas = canvas
      start = target = angle = next
      since = t - 1
    } else if (target !== next) {
      start = angle
      target = next
      since = t
    }
    const u = limit((t - since) / 0.55, 0, 1)
    angle = start + (target - start) * u * u * (3 - 2 * u)
    if (u === 1) delete canvas.dataset.spinning
    cam.position.set(4.05 * Math.sin(angle), full ? 1.16 : 1.55, full ? -4.05 * Math.cos(angle) : -2.38)
    cam.lookAt(full ? 0 : -0.007, full ? 0.98 : 1.38, 0)
    p.pose({ kit, x: full ? 0 : -0.085, z: 0, side: 1, vx: 0, vz: 0, hitAge: 5, step: 0, jump: 0 }, t, true)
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
    this.arena = null
    this.models = []
    this.reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
    this.shade = shadows(scene)
    this.bird = shuttle(scene)
    this.r.shadowMap.type = T.PCFSoftShadowMap
    this.focus = 0
    this.follow = 0
    this.smashZoom = 0
    this.magnification = 1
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
    this.scale = Math.min(w / 360, h / 640)
    this.cam.aspect = w / h
    this.pixelRatio = Math.min(
      devicePixelRatio,
      [650, 910, 1290, 1700][q] / h,
      2050 / w,
      lite ? Math.sqrt([156000, 215000, 292000, 464000][q] / (w * h)) : Infinity,
    )
    this.r.setPixelRatio(this.pixelRatio)
    this.r.setSize(w, h, false)
    this.cam.updateProjectionMatrix()
  }
  courtPoint(x, y) {
    const ray = new T.Raycaster()
    ray.setFromCamera({ x: (2 * x) / innerWidth - 1, y: 1 - (2 * y) / innerHeight }, this.cam)
    const hit = ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), 0), V())
    return hit && { x: hit.x, depth: -hit.z }
  }
  projectTarget(aim) {
    const point = V(aim.x, 0.04, -aim.depth).project(this.cam)
    return { x: (point.x * innerWidth) / (2 * this.scale), y: (-point.y * innerHeight) / (2 * this.scale) }
  }
  draw(game, opt, t, dt, menu) {
    const { scene, cam, r } = this
    const key = menu ? [opt.arena, opt.bn, opt.player, opt.period, opt.zoom, opt.netColor].join('-') : null
    if ((lite || this.q <= 1) && menu && key === this.background) {
      const canvas = document.querySelector('#portrait')
      if (canvas && (!canvas.dataset.loaded || canvas.dataset.spinning))
        this.portrait(canvas, opt.player, t, opt.kit)
      return
    }
    // The menu background is blurred under the UI. Cap only that pass,
    // then restore the selected court resolution for the match itself.
    const ratio = menu
      ? Math.min(this.pixelRatio, Math.sqrt(96000 / (innerWidth * innerHeight)))
      : this.pixelRatio
    if (r.getPixelRatio() !== ratio) r.setPixelRatio(ratio)
    this.background = key
    if (this.activeArena !== opt.arena || this.period !== opt.period) {
      document.querySelector('#shade').classList.toggle('night', opt.period === 2)
      this.period = opt.period
      this.activeArena = opt.arena
      r.shadowMap.needsUpdate = true
    }
    if (!this.arena) this.arena = makeArena(scene, lite)
    this.arena.set(opt.arena, opt.bn, opt.period, r.shadowMap.enabled)
    this.arena.update(t, game, opt.arena, opt.netColor)
    const poseTime = game.replaying ? game.progress * 0.65 : t
    this.models.forEach((m) => (m.root.visible = false))
    const active = game.players.map((p, i) => {
      const id = p.id + (i && p.id === game.players[0].id ? athletes.length : 0)
      if (!this.models[id]) this.models[id] = optimize(new Athlete(scene, athletes[p.id]))
      const a = this.models[id]
      a.root.visible = true
      a.pose(p, poseTime, false, game.pos, game.phase === 'serve' && p === game.players[game.receiver])
      a.root.updateMatrixWorld(true)
      return a
    })
    this.shade(active, game.pos, opt.period)
    this.bird(game, this.reduceMotion.matches)
    const p = game.players[0],
      smash = game.flight?.kind === 'smash'
    let k = 1 - Math.exp(-4.6 * dt)
    this.focus += ((menu ? 0.76 * Math.sin(t * 0.24) : p.x * 0.76) - this.focus) * k
    this.follow += ((menu ? 0 : (p.z - 3.1) * 0.51) - this.follow) * k
    this.look += ((menu ? 0 : (p.z - 3.1) * 0.051) - this.look) * k
    this.smashZoom += ((smash ? 0.85 : 0) - this.smashZoom) * k
    const targetZoom = menu ? 1 : game.replaying ? Math.min(opt.zoom / 100 + 0.13, 1.2) : opt.zoom / 100
    this.magnification += (targetZoom - this.magnification) * (1 - Math.exp(-10 * dt))
    cam.zoom = this.magnification
    const close = Math.max(0, cam.zoom - 1)
    const offset = Math.max(0, 0.5625 / cam.aspect - 1)
    cam.fov = 51.4 + offset * 34 - this.smashZoom * 1.6
    cam.position.set(this.focus, 8.26 + this.follow * 0.47, 16.43 + this.follow - this.smashZoom * 0.51)
    // Reframe toward the near baseline at high zoom, particularly on narrow screens.
    cam.lookAt(this.focus * (0.23 + 0.34 * close), 0.038 - this.look, close * (1.12 + 0.38 * this.follow))
    if (game.replaying && !this.reduceMotion.matches && game.replay?.flight?.curve) {
      // Cut to a three-quarter view at takeoff. Pull out smoothly to
      // follow the shuttle across the tape and show where it landed.
      const hitter = game.players[game.winner]
      const u = limit((game.progress - 0.21) / 0.68, 0, 1)
      const closeup = 1 - u * u * (3 - 2 * u)
      const side = hitter.side
      const far = cam.position.clone()
      const lateral = game.replay.flight.from.x > 0 ? -1 : 1
      cam.position.set(hitter.x + lateral * 2.65, 3.1, hitter.z + (side > 0 ? 5.05 : 6.05))
      cam.position.lerp(far, 1 - closeup)
      const elevation = Math.max(0, game.pos.y - 2.8)
      cam.lookAt(
        hitter.x * closeup * 0.89,
        (1.55 + 0.82 * elevation) * closeup,
        (hitter.z - side * 0.62) * closeup,
      )
      cam.zoom = 1 + 0.14 * closeup
    }
    if (!menu && game.phase === 'count' && !this.reduceMotion.matches) {
      // Start beside the net, sweep above the court and ease into the
      // normal playable angle before the service cue. No extra timer.
      const u = limit((game.timer - 0.33) / 2.67, 0, 1)
      const sweep = u * u * (3 - 2 * u)
      const arc = Math.sin(PI * sweep)
      cam.position.x -= sweep * 6.65 + arc * 1.56
      cam.position.z -= sweep * 7.48
      cam.position.y -= sweep * 5.22 - arc * 0.24
      cam.lookAt(
        this.focus * (0.23 + 0.34 * close) * (1 - sweep),
        0.038 - this.look + sweep * 1.03,
        close * (1.12 + 0.38 * this.follow) * (1 - sweep),
      )
    }
    // The last point already has a celebration interval. Frame the winner
    // and the nearest cheering section after any slow-motion playback.
    if (
      !menu &&
      !this.reduceMotion.matches &&
      game.outcome === 'match' &&
      (game.phase === 'point' || game.phase === 'end')
    ) {
      const winner = game.players[game.winner]
      const side = winner.x < 0 ? -1 : 1
      const u = limit(1 - game.timer / pointDelay, 0, 1)
      // Stay on the winner's side of the tape, even after a net kill.
      const angle = Math.min(
        0.21 + 0.28 * u * u * (3 - 2 * u),
        Math.asin(limit((Math.abs(winner.z) - 0.21) / 4, 0, 1)),
      )
      cam.position.set(
        winner.x - side * 4 * Math.cos(angle),
        1.63 + 0.25 * u,
        winner.z - winner.side * 4 * Math.sin(angle),
      )
      cam.lookAt(winner.x, 1.48, winner.z)
      cam.zoom = 1
    }
    cam.updateProjectionMatrix()
    r.render(scene, cam)
    const canvas = document.querySelector('#portrait')
    if (canvas) this.portrait(canvas, opt.player, t, opt.kit)
  }
}
