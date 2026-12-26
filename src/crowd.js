import * as T from 'three'
import { rig, group, kit, graphic } from './model.js'
import { limit } from './sport.js'
const PI = Math.PI
const shirts = [
  0x296668, 0xeed9ae, 0x24374c, 0x823551, 0xa8432f, 0xfcab38, 0x217aac, 0x277c58, 0xf8efdc, 0x75627e,
]
const complexion = [0xb27554, 0xa45a36, 0xd69a73, 0x86452e, 0xbb7045, 0xe8af82]
const neutral = { skin: 0xffefe3, shirt: 0xffffff, trim: 0xfcefc2, shorts: 0x485065, hair: 0x2f2121 }
// Keep the joint hierarchy off-scene and upload a matrix per visible joint.
// Each section, including the entire grandstand, shares one draw per part.
export function makeCrowd(scene, r, lite) {
  const stands = group(scene)
  let people = [],
    seats = [],
    hats = [],
    prev = -1,
    last = 0,
    reaction = -10,
    smash = -10,
    prevHits = 0
  const example = rig(true)
  const names = []
  example.root.traverse((m) => {
    if (m.isMesh) names.push(m.name)
  })
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  const hatMaterial = new T.MeshLambertMaterial()
  const contact = graphic(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 32)
    g.addColorStop(0, '#17101bb5')
    g.addColorStop(1, '#21172900')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })
  const shadow = new T.InstancedMesh(
    new T.PlaneGeometry(1, 0.72),
    new T.MeshBasicMaterial({ map: contact, transparent: true, depthWrite: false }),
    212,
  )
  const bench = new T.InstancedMesh(
    new T.BoxGeometry(0.49, 0.465, 0.39),
    new T.MeshLambertMaterial({ color: 0x634238 }),
    60,
  )
  const hair = new T.InstancedMesh(new T.SphereGeometry(1, 9, 6), hatMaterial, 212)
  const obj = new T.Object3D()
  const color = new T.Color()
  const meshes = names.map((name) => {
    const geo = kit(example.root.getObjectByName(name).geometry, neutral)
    const part = new T.InstancedMesh(geo, material, 212)
    part.instanceMatrix.setUsage(T.DynamicDrawUsage)
    part.frustumCulled = false
    return part
  })
  for (const m of [shadow, bench, hair, ...meshes]) {
    m.frustumCulled = false
    stands.add(m)
  }
  const pool = []
  function spectator(x, y, z, yaw, sitting, row = 0) {
    const i = people.length
    const human = (pool[i] ??= rig(true))
    const { root } = human,
      scale = 0.88 + r() * 0.165
    const skin = complexion[Math.floor(r() * complexion.length)]
    const shirt = shirts[Math.floor(r() * shirts.length)]
    const jacket = r() > 0.64,
      gray = r() > 0.88
    root.position.set(x, y, z)
    root.rotation.y = yaw + (r() - 0.5) * 0.31
    root.scale.set(scale * (0.89 + r() * 0.31), scale, scale)
    human.head.scale.set(0.92 + r() * 0.24, 0.95 + r() * 0.12, 1)
    human.body.scale.x = 0.92 + r() * 0.17
    const nodes = names.map((name, k) => {
      const part = meshes[k]
      const uniform = /^(arm|body)/.test(name) || (jacket && name.startsWith('elbow'))
      const legs = /^(shoe|leg|knee|hips)/.test(name)
      color.setHex(uniform ? shirt : legs ? (i % 3 === 0 ? 0x957469 : 0x8ab1de) : skin)
      part.setColorAt(i, color)
      return root.getObjectByName(name)
    })
    obj.position.set(x, y + (Math.abs(x) > 5.2 ? 0.058 : 0.012), z)
    obj.rotation.set(-PI / 2, 0, yaw)
    obj.scale.setScalar(scale)
    obj.updateMatrix()
    shadow.setMatrixAt(i, obj.matrix)
    if (sitting && !row) {
      obj.position.set(x, y + 0.226, z)
      obj.rotation.set(0, yaw, 0)
      obj.updateMatrix()
      bench.setMatrixAt(seats.length, obj.matrix)
      seats.push(i)
    }
    const fan = {
      human,
      nodes,
      sitting,
      phase: r() * 6,
      delay: 0.06 + r() * 0.41,
      style: Math.floor(r() * 4),
      stand: r() > 0.55,
      row,
    }
    people.push(fan)
    if (gray || r() > 0.37) {
      const bun = !gray && r() > 0.67
      hair.setColorAt(
        hats.length,
        color.setHex(gray ? 0x999696 : bun ? 0x201719 : i % 4 === 0 ? shirt : 0x302425),
      )
      hats.push({ i, bun })
    }
  }
  function place(venue) {
    people = []
    seats = []
    hats = []
    if (venue === 1) {
      for (let row = 0; row < 7; row++)
        for (let n = -13; n <= 13; n++) {
          if (r() < (lite ? 0.59 : 0.24) || Math.abs(n) === 7) continue
          spectator(n * 0.66, 0.241 + row * 0.35, -8.61 - row * 0.94, PI, true, row + 1)
        }
    } else if (venue !== 3) {
      for (let n = -8; n <= 8; n++) spectator(n * 0.79, 0, -7.84 - r() * 0.42, PI, r() > 0.63)
    }
    for (let s of [-1, 1]) {
      const campus = venue === 3
      for (let i = 0; i < 17; i++) {
        const z = -7 + i * 0.82
        if (Math.abs(z) < 1.12 || r() < (campus ? 0.53 : 0.23)) continue
        const x = (campus ? 4.95 : 4.37) + r() * 0.76
        spectator(s * x, 0, z, (s * PI) / 2 - 0.09 * z * s, r() > 0.61)
      }
      if (campus) {
        for (let j = 0; j < 4; j++)
          spectator(s * (2.21 + j * 0.76), 0, -8.15 - 0.53 * r(), PI + s * 0.23, r() > 0.58)
      }
    }
    for (const m of meshes) {
      m.count = people.length
      m.instanceColor.needsUpdate = true
    }
    bench.count = seats.length
    hair.count = hats.length
    shadow.count = people.length
    hair.instanceColor.needsUpdate = true
    bench.instanceMatrix.needsUpdate = shadow.instanceMatrix.needsUpdate = true
  }
  function update(t, g, venue) {
    const changed = prev !== venue
    if (changed) {
      place(venue)
      prev = venue
    }
    if (g.phase === 'point' && last !== 'point') reaction = t
    if (g.flight?.kind === 'smash' && prevHits !== g.hits) smash = t
    prevHits = g.hits
    last = g.phase
    if (!changed && t - update.time < (lite ? 0.088 : 0.045)) return
    update.time = t
    const target = g.pos
    people.forEach(({ human, nodes, sitting, phase, delay, style, stand, row }, i) => {
      const { root, body, hips, head, arms, legs } = human
      // Back rows update on alternate frames. Blend up, pause, then sit.
      if (!changed && row > 3 && (i + Math.floor(t * 10)) % 2) return
      const age = t - reaction - delay
      const cheer = limit(Math.min(age * 4.6, (1.95 - age) * 2.6), 0, 1)
      const gasp = limit(1 - Math.abs(t - smash - delay - 0.18) * 4, 0, 1)
      const sit = sitting ? 1 - (stand ? cheer : 0) : 0
      const pulse = Math.sin(phase + 2.23 * t)
      hips.position.y =
        (row ? 1.003 : 0.924) - sit * 0.421 + cheer * 0.053 * Math.max(0, Math.sin(phase + t * 9))
      body.rotation.x = -0.071 - 0.125 * sit + 0.042 * pulse + 0.14 * gasp + 0.11 * cheer
      body.rotation.y = 0.076 * Math.sin(t + phase)
      let dx = target.x - root.position.x,
        dz = target.z - root.position.z
      const yaw = Math.atan2(-dx, -dz) - root.rotation.y
      head.rotation.y = limit(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -0.94, 0.94) * 0.83 + 0.067 * pulse
      head.rotation.x =
        -body.rotation.x +
        0.77 * Math.atan2(target.y - 1.53, Math.hypot(dx, dz)) +
        0.043 * Math.sin(t * 2.52 + phase)
      for (let j = 0; j < 2; j++) {
        const s = j ? 1 : -1,
          { leg, knee, shoe } = legs[j],
          { arm, elbow } = arms[j]
        leg.rotation.set(0.135 + s * 0.085 + sit * 1.39, 0, s * (0.1 + 0.08 * sit))
        knee.rotation.x = -0.214 - sit * 1.34
        shoe.rotation.x = 0.04
        const wave = style === 0 || (style === 1 && j)
        const swing = Math.sin(t * (12 + phase) + phase)
        const raise = wave ? cheer : 0,
          clap = wave ? 0 : cheer
        arm.rotation.set(
          0.14 + 0.07 * pulse + 0.55 * sit + raise * 2.42 + 0.86 * clap + 0.28 * gasp,
          0,
          s * (0.139 + 0.033 * pulse + raise * (0.49 + 0.21 * Math.sin(t * 8 + phase)) - 0.18 * clap),
          'XZY',
        )
        elbow.rotation.set(
          0.25 + 0.36 * sit + 0.74 * clap + 0.25 * raise,
          0,
          -s * clap * (0.47 + 0.31 * swing),
          'XZY',
        )
      }
      root.updateMatrixWorld(true)
      nodes.forEach((node, k) => meshes[k].setMatrixAt(i, node.matrixWorld))
    })
    hats.forEach(({ i, bun }, k) => {
      obj.rotation.set(0, 0, 0)
      obj.position.set(0, bun ? 0.032 : 0.098, bun ? 0.09 : 0.002)
      if (bun) obj.scale.set(0.073, 0.098, 0.066)
      else obj.scale.set(0.1, 0.078, 0.126)
      obj.updateMatrix()
      hair.setMatrixAt(k, obj.matrix.premultiply(people[i].human.head.matrixWorld))
    })
    hair.instanceMatrix.needsUpdate = true
    for (const m of meshes) m.instanceMatrix.needsUpdate = true
  }
  return update
}
