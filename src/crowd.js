import * as T from 'three'
import { rig, group, kit, graphic } from './model.js'
import { limit } from './sport.js'
import { chairGeometry } from './chairs.js'
import { celebration, cheerDelay, standLeg } from './celebration.js'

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
      else if (name.startsWith('elbow')) tint = 'sleeve'
      else if (name === 'head' && slot === 6) tint = 'hair'
      else if (/^(arm|body)/.test(name)) {
        tint = slot === 0 ? (name === 'body' ? 'skin' : 'sleeve') : slot === 2 ? 'trim' : 'shirt'
        if (name === 'body' && slot === 1) {
          const y = (position.getY(a) + position.getY(b) + position.getY(c)) / 3
          if ((y > 0.23 && y < 0.247) || (y > 0.115 && y < 0.135)) tint = 'stripe'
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
  function accessory(head, mesh, paint, y, z, w, h, d) {
    const index = mesh.count++
    obj.position.set(0, y, z)
    obj.rotation.set(0, 0, 0)
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    accessories.push({ mesh, head, index, local: obj.matrix.clone() })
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
      shirt,
      trim: pick([0xffedb7, 0xe9edf0, 0x1c3547, 0xffad34]),
      pants: pick(pants),
      sleeve: r() > 0.69 ? shirt : skin,
      shoe: pick([0xe7e5db, 0x41506a, 0xa64634, 0x272839]),
    }
    fabric.sole = 0xf5ebd7
    fabric.stripe = i % 3 === 0 ? shirt : fabric.trim
    fabric.hair = i % 8 === 2 ? 0x705d51 : i % 5 === 0 ? 0x472a26 : 0x251d27
    if (i % 6 === 1) {
      fabric.shirt = 0x087c5b
      fabric.trim = 0xffe4a8
      fabric.stripe = 0xe83132
    }
    root.position.set(x, y, z)
    root.rotation.y = yaw + (r() - 0.5) * (seated ? 0.064 : 0.33)
    root.scale.set(scale * (0.89 + r() * 0.21), scale, scale)
    head.scale.set(0.97 + r() * 0.17, 0.99 + r() * 0.11, 1)
    body.scale.x = 0.93 + r() * 0.16
    const nodes = sections.map(({ name, tint, mesh }) => {
      mesh.setColorAt(i, color.setHex(fabric[tint]))
      mesh.count++
      return root.getObjectByName(name)
    })
    const style = Math.floor(r() * 5)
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
    people.push({ human, nodes, seated, row, style, phase: r() * 2 * PI, delay: cheerDelay + r() * 0.18 })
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
    const now = g.clock || t
    if (now < smash) smash = -10
    if (g.flight?.kind === 'smash' && prevHits !== g.hits) smash = now
    prevHits = g.hits
    const reacting = g.phase === 'point' || g.replaying
    if (!changed && t - last < (reacting ? 1 / 40 : lite ? 1 / 18 : 1 / 28)) return
    last = t
    const target = g.pos
    people.forEach(({ human, nodes, seated, phase, delay, style, row }, i) => {
      const { root, body, hips, head, arms, legs } = human
      if (!changed && row > 3 && !reacting && (i + Math.floor(t * 10)) % 2) return
      const { rise, lean, cheer, time } = celebration(g, delay)
      const sit = seated ? 1 - rise : 0
      const pulse = Math.sin(phase + 2.23 * now)
      const gasp = limit(1 - Math.abs(now - smash - delay - 0.18) * 4, 0, 1)
      const pump = Math.sin(time * (8 + style) + phase)
      hips.position.z = seated ? -0.336 * rise - 0.075 * lean : 0
      hips.position.y = 0.907 - sit * 0.363 + 0.015 * pump * cheer - 0.026 * lean
      body.rotation.x = -0.064 - 0.117 * sit + 0.03 * pulse - 0.43 * lean - 0.12 * gasp + 0.095 * cheer
      body.rotation.y = 0.064 * Math.sin(now + phase) + 0.09 * pump * cheer
      const dx = target.x - root.position.x,
        dz = target.z - root.position.z
      const yaw = Math.atan2(-dx, -dz) - root.rotation.y
      head.rotation.y = limit(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -0.94, 0.94) * 0.83 + 0.047 * pulse
      head.rotation.x =
        -body.rotation.x +
        0.69 * Math.atan2(target.y - root.position.y - hips.position.y - 0.7, Math.hypot(dx, dz)) +
        0.04 * pulse
      const cycle = 0.5 + 0.5 * Math.cos(2 * PI * (3.1 + phase * 0.08) * time)
      for (let j = 0; j < 2; j++) {
        const s = j ? 1 : -1
        const { arm, elbow } = arms[j]
        standLeg(legs[j], s, hips, (seated ? -0.336 : 0) + s * 0.043)
        const wave = style === 0 || (style === 1 && j) || style === 4
        const raise = wave ? cheer : 0,
          clap = style === 2 || style === 3 ? cheer : 0
        arm.rotation.set(
          0.14 +
            0.045 * pulse +
            0.39 * sit +
            raise * (2.51 + 0.19 * pump) +
            0.72 * clap +
            0.19 * gasp +
            0.3 * lean,
          0,
          s *
            (0.123 +
              0.031 * pulse * (1 - clap) +
              raise * (0.46 + 0.18 * Math.sin(time * 8 + phase + j)) -
              0.123 * clap),
          'XZY',
        )
        elbow.rotation.set(
          0.23 + 0.66 * sit + 0.72 * clap + raise * (style === 4 ? 0.92 - 0.43 * pump : 0.21),
          0,
          -s * (0.17 * sit + clap * (0.08 + 0.45 * cycle)),
          'XZY',
        )
      }
      root.updateMatrixWorld(true)
      nodes.forEach((node, k) => sections[k].mesh.setMatrixAt(i, node.matrixWorld))
    })
    for (const { mesh, head, index, local } of accessories) {
      mesh.setMatrixAt(index, obj.matrix.multiplyMatrices(head.matrixWorld, local))
    }
    for (const mesh of stands.children)
      if (mesh.instanceMatrix.usage === T.DynamicDrawUsage) mesh.instanceMatrix.needsUpdate = true
  }
}
