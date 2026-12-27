import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rig, group, kit, graphic } from './model.js'
import { limit } from './sport.js'
import { chairGeometry } from './chairs.js'
import { celebration, cheerDelay, standLeg, track, applaud } from './celebration.js'

const PI = Math.PI
const shirts = [
  0x178b92, 0xf1cd83, 0x294675, 0x903957, 0xd4442e, 0xffab23, 0x2488cd, 0x168961, 0xfff6da, 0x8757a6,
  0x89c4be, 0x283249, 0xdea1a0,
]
const pants = [0x223247, 0x41618a, 0x6c4844, 0xb7a17d, 0x34374b, 0x42524a]
const complexion = [0xb27554, 0xa45a36, 0xd69a73, 0x86452e, 0xbb7045, 0xe8af82]
const neutral = { skin: 0xffffff, shirt: 0xffffff, trim: 0xffffff, shorts: 0xffffff, hair: 0xffffff }
const capacity = 224

// Keep one off-scene joint hierarchy per spectator. The entire crowd shares
// the same instanced meshes, with separate tints for fabric, trim and skin.
export function makeCrowd(scene, r, lite) {
  const stands = group(scene)
  const people = [],
    pool = [],
    accessories = []
  const obj = new T.Object3D(),
    color = new T.Color()
  const pick = (list) => list[Math.floor(r() * list.length)]
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  const solid = new T.MeshLambertMaterial()
  function instances(geometry, mat, dynamic = false) {
    const mesh = new T.InstancedMesh(geometry, mat, capacity)
    mesh.frustumCulled = false
    mesh.count = 0
    if (dynamic) mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    stands.add(mesh)
    return mesh
  }
  const sections = []
  rig(true).root.traverse((m) => {
    if (!m.isMesh) return
    const { name } = m
    const geo = kit(m.geometry, neutral)
    const indices = {}
    // Attribute slots are constant over each triangle, except for the
    // baked face shading. Split by surface so shirt, hair and shoe trims
    // have their own instance colors without duplicating vertex buffers.
    const { uv, position } = geo.attributes
    for (let j = 0; j < geo.index.count; j += 3) {
      const a = geo.index.getX(j),
        b = geo.index.getX(j + 1),
        c = geo.index.getX(j + 2)
      const slot = Math.round(uv.getX(a) * 10)
      let tint = 'skin'
      if (/^(leg|knee|hips)/.test(name)) tint = 'pants'
      else if (name.startsWith('shoe')) tint = slot === 5 ? 'shoe' : 'sole'
      else if (name.startsWith('elbow')) tint = slot === 2 ? 'trim' : 'sleeve'
      else if (name === 'head' && slot !== 0) tint = slot === 6 ? 'hair' : 'fixed'
      else if (/^(arm|body)/.test(name)) {
        tint = slot === 0 ? (name === 'body' ? 'skin' : 'sleeve') : slot === 2 ? 'trim' : 'shirt'
        if (name === 'body' && slot === 1) {
          const y = (position.getY(a) + position.getY(b) + position.getY(c)) / 3
          if (y > 0.3 && y < 0.353) tint = 'stripe'
        }
      }
      ;(indices[tint] ??= []).push(a, b, c)
    }
    for (const [tint, index] of Object.entries(indices)) {
      const part = new T.BufferGeometry()
      for (const [key, attribute] of Object.entries(geo.attributes)) part.setAttribute(key, attribute)
      part.setIndex(index)
      sections.push({ name, tint, mesh: instances(part, material, true) })
    }
  })
  const contact = graphic(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 32)
    g.addColorStop(0, '#17101bd9')
    g.addColorStop(1, '#21172900')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })
  const shadow = instances(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: contact, transparent: true, depthWrite: false }),
  )
  const chairs = instances(chairGeometry(), solid)
  const hair = instances(new T.SphereGeometry(1, 10, 7), solid, true)
  const visor = instances(new T.SphereGeometry(1, 12, 5), solid, true)
  const band = instances(new T.CylinderGeometry(1, 1, 1, 14, 1, true), solid, true)

  // Shared frames, lenses and temples for fans with glasses.
  const glasses = instances(
    mergeGeometries([
      ...[-1, 1].flatMap((s) => [
        new T.TorusGeometry(0.024, 0.0034, 4, 14).scale(1.15, 0.83, 1).translate(0.036 * s, 0.009, -0.107),
        new T.BoxGeometry(0.005, 0.006, 0.096).translate(0.067 * s, 0.014, -0.061),
      ]),
      new T.BoxGeometry(0.022, 0.005, 0.006).translate(0, 0.013, -0.107),
    ]),
    solid,
    true,
  )
  const scarf = instances(
    mergeGeometries([
      new T.TorusGeometry(0.094, 0.025, 6, 18).rotateX(Math.PI / 2).translate(0, 0.567, 0),
      ...[-1, 1].map((s) =>
        new T.BoxGeometry(0.057, 0.26, 0.019)
          .rotateX(0.295)
          .rotateZ(-s * 0.13)
          .translate(s * 0.077, 0.444, -0.126),
      ),
    ]),
    solid,
    true,
  )

  function placeStatic(mesh, x, y, z, yaw, scale, paint) {
    obj.position.set(x, y, z)
    obj.rotation.set(0, yaw, 0)
    obj.scale.setScalar(scale)
    if (mesh === shadow) {
      obj.rotation.set(-PI / 2, 0, yaw)
      obj.scale.set(0.96 * scale, 1.39 * scale, 1)
    }
    obj.updateMatrix()
    if (paint !== undefined) mesh.setColorAt(mesh.count, color.setHex(paint))
    mesh.setMatrixAt(mesh.count++, obj.matrix)
  }
  function accessory(joint, mesh, paint, y, z, w, h, d) {
    const index = mesh.count++
    obj.position.set(0, y, z)
    obj.rotation.set(0, 0, 0)
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    accessories.push({ mesh, joint, index, local: obj.matrix.clone() })
    mesh.setColorAt(index, color.setHex(paint))
  }

  function spectator(x, y, z, yaw, seated, row = 0, empty = false) {
    const i = people.length
    const scale = 0.91 + r() * 0.116
    placeStatic(shadow, x, y + 0.014, z, yaw, scale)
    if (seated && !row) {
      placeStatic(chairs, x, y, z, yaw, scale, pick([0xb93832, 0x118592, 0x156387, 0xc04734]))
    }
    if (empty) return
    const human = (pool[i] ??= rig(true))
    const { root, head, body } = human
    const skin = pick(complexion),
      shirt = pick(shirts)
    const fabric = {
      skin,
      fixed: 0xffffff,
      shirt,
      trim: pick([0xffedb7, 0xe9edf0, 0x1c3547, 0xffad34]),
      pants: pick(pants),
      sleeve: r() > 0.69 ? shirt : skin,
      shoe: pick([0xe7e5db, 0x41506a, 0xa64634, 0x272839]),
    }
    fabric.sole = 0xf5ebd7
    fabric.stripe = i % 3 === 0 ? fabric.trim : shirt
    fabric.hair = i % 8 === 2 ? 0x705d51 : i % 5 === 0 ? 0x472a26 : 0x251d27
    if (i % 6 === 1) {
      if (fabric.sleeve === shirt) fabric.sleeve = 0x087c5b
      fabric.shirt = 0x087c5b
      fabric.trim = 0xffe4a8
      fabric.stripe = 0xe83132
    }
    root.position.set(x, y, z)
    root.rotation.y = yaw + (r() - 0.5) * (seated ? 0.064 : 0.33)
    root.scale.set(scale * (0.89 + r() * 0.21), scale, scale)
    head.scale.set(1.015 + r() * 0.154, 0.93 + r() * 0.095, 1)
    body.scale.x = 0.93 + r() * 0.16
    const nodes = sections.map(({ name, tint, mesh }) => {
      mesh.setColorAt(i, color.setHex(fabric[tint]))
      mesh.count++
      return root.getObjectByName(name)
    })
    const style = Math.floor(r() * 6)
    const cut = r()
    if (cut < 0.22) {
      const cap = pick([0xb53138, 0x254c89, 0xf8cc69, 0xf4e8d3])
      accessory(head, hair, cap, 0.102, 0.0, 0.107, 0.085, 0.14)
      accessory(head, visor, cap, 0.065, -0.11, 0.105, 0.012, 0.099)
    } else if (cut < 0.45) {
      accessory(head, hair, 0x251921, 0.027, 0.12, 0.075, 0.087, 0.076)
    } else if (cut < 0.61) {
      accessory(head, band, fabric.trim, 0.047, 0.0, 0.105, 0.037, 0.13)
    } else if (cut < 0.75) {
      accessory(head, hair, fabric.hair, -0.074, 0.089, 0.098, 0.139, 0.075)
    }
    if (i % 5 === 2) accessory(head, glasses, 0x241d2b, 0, 0, 1, 1, 1)
    if (i % 8 === 3) accessory(body, scarf, fabric.trim, 0, 0, 1, 1, 1)
    people.push({
      human,
      nodes,
      seated,
      row,
      style,
      phase: r() * 2 * PI,
      delay: cheerDelay + r() * 0.18,
      pace: r(),
      stance: (r() - 0.5) * 0.127,
      seen: 0,
    })
  }

  function place(venue) {
    people.length = accessories.length = 0
    for (const mesh of stands.children) mesh.count = 0
    if (venue === 1) {
      for (let row = 0; row < 7; row++)
        for (let n = -13; n <= 13; n++) {
          if (r() < (lite ? 0.59 : 0.24) || Math.abs(n) === 7) continue
          spectator(n * 0.66, 0.33 + row * 0.35, -8.64 - row * 0.94, PI, true, row + 1)
        }
    } else {
      for (let s of [-1, 1]) {
        for (let j = 0; j < 5; j++) {
          const x = s * (1.1 + j * 0.765)
          spectator(x, 0, -8.08 - 0.08 * r(), PI + s * 0.12, true, 0, j === 3 && s === -1)
        }
      }
    }
    for (let s of [-1, 1]) {
      // Break the rows at the net so the red posts, umpire chairs and
      // floodlights stay clear. Leave some unoccupied chairs in each row.
      for (const end of [-1, 1]) {
        for (let j = 0; j < 7; j++) {
          const z = end * (1.46 + j * 0.81)
          // Leave a sight line past the floodlights to the far-side seats.
          const x = end < 0 ? 4.68 + j * 0.055 : 4.14 + j * 0.049
          const yaw = s * (PI / 2 - 0.052 * z)
          spectator(s * x, 0, z, yaw, true, 0, j === (s * end > 0 ? 2 : 4))
        }
      }
      for (let j = 0; j < 5; j++) {
        const z = -5.85 + 2.68 * j
        if (venue !== 3 && z < -3) continue
        spectator(s * (5.72 + 0.19 * r()), venue === 3 ? 0.047 : 0, z, s * (PI / 2 - 0.09 * z), false)
      }
    }
    for (const m of stands.children) {
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      m.instanceMatrix.needsUpdate = true
    }
  }

  let prev = -1,
    last = -1,
    smash = -10,
    prevHits = 0
  return function update(t, g, venue) {
    const changed = prev !== venue
    if (changed) {
      place(venue)
      prev = venue
    }
    const now = g.clock ?? t
    if (now < smash) smash = -10
    if (!g.replaying && g.flight?.kind === 'smash' && prevHits !== g.hits) smash = now
    prevHits = g.hits
    const reacting = g.phase === 'point' || g.replaying
    if (!changed && t - last < (reacting ? 1 / 40 : lite ? 1 / 18 : 1 / 28)) return
    last = t
    const target = g.pos
    people.forEach((fan, i) => {
      const { human, nodes, seated, phase, delay, style, row, pace, stance } = fan
      const { root, body, hips, head, arms, legs } = human
      if (!changed && row > 3 && !reacting && (i + Math.floor(t * 10)) % 2) return
      const { rise, lean, cheer, time } = celebration(g, delay)
      const sit = seated ? 1 - rise : 0
      const pulse = Math.sin(phase + (1.8 + 0.47 * pace) * now)
      const gazeDt = limit(now - fan.seen, 0, 0.16)
      fan.seen = now
      const gasp = Math.exp(-(((now - smash - delay - 0.095) / 0.149) ** 2))
      const pump = Math.sin(time * (7 + pace * 3) + phase)
      // Swap weight between feet and absorb the upward impulse through
      // flexed knees. The ankle solver compensates for the pelvic shift.
      const sway = Math.sin(0.99 * now + phase) + 0.38 * Math.sin(2.1 * now + 3 * phase)
      const rock = cheer * pump
      hips.position.x = (1 - sit) * (0.023 * sway + 0.013 * rock)
      hips.position.z = seated ? -0.336 * rise - 0.095 * lean : -0.011 * pulse
      hips.position.y =
        0.903 - sit * 0.359 + 0.011 * rock - 0.029 * lean - 0.019 * gasp - 0.008 * (1 - sit) * sway * sway
      const dx = target.x - root.position.x,
        dz = target.z - root.position.z
      const yaw = Math.atan2(-dx, -dz) - root.rotation.y
      const angle = limit(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -1.24, 1.24)
      const elevation = Math.atan2(
        target.y - root.position.y - (hips.position.y + 0.74) * root.scale.y,
        Math.hypot(dx, dz),
      )
      if (changed || !fan.look) {
        fan.look = { angle, speed: 0 }
        fan.pitch = { angle: elevation, speed: 0 }
      }
      const look = track(fan.look, angle, gazeDt, 11 + 5 * pace)
      const pitch = track(fan.pitch, elevation, gazeDt, 10 + 4 * pace)
      const nod = Math.sin(phase + now * 3.4)
      body.rotation.x =
        -0.055 -
        (0.085 + 0.13 * pace) * sit +
        0.022 * pulse -
        0.59 * lean -
        0.13 * gasp +
        0.08 * cheer +
        0.037 * rock
      body.rotation.y = 0.255 * look + 0.041 * Math.sin(now + phase) + 0.072 * rock
      body.rotation.z = -0.037 * sway * (1 - sit) + 0.03 * rock
      body.scale.z = 1 + 0.013 * pulse
      head.rotation.y = limit(0.93 * look - body.rotation.y, -0.94, 0.94) + 0.034 * nod
      head.rotation.x = -0.83 * body.rotation.x + 0.73 * pitch + 0.036 * pulse + 0.046 * rock
      head.rotation.z = -0.63 * body.rotation.z + 0.039 * nod
      for (let j = 0; j < 2; j++) {
        const s = j * 2 - 1
        standLeg(legs[j], s, hips, (seated ? -0.336 : 0) + s * stance)
      }
      applaud(arms, style, phase, sit, lean, gasp, cheer, time, pulse)
      root.updateMatrixWorld(true)
      nodes.forEach((node, k) => sections[k].mesh.setMatrixAt(i, node.matrixWorld))
    })
    for (const { mesh, joint, index, local } of accessories) {
      mesh.setMatrixAt(index, obj.matrix.multiplyMatrices(joint.matrixWorld, local))
    }
    for (const mesh of stands.children)
      if (mesh.instanceMatrix.usage === T.DynamicDrawUsage) mesh.instanceMatrix.needsUpdate = true
  }
}
