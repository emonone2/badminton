import * as T from 'three'
import { rackets } from './equipment.js'

// Measured from the centre of the gripping hand, in metres.
export const sweetSpot = 0.474
const carbon = 0x182233,
  rubber = 0x24202a,
  foil = 0xe2e6d8,
  gold = 0xffc442
const up = new T.Vector3(0, 1, 0)
const v = (...args) => new T.Vector3(...args)
const models = []

// Bake the frame, grommets, strings, ferrule and grip into one indexed
// mesh. The marked vertices take the owner's frame colour at dress time.
function build(spec) {
  const positions = [],
    normals = [],
    indices = [],
    colors = [],
    enamel = []
  const color = new T.Color()
  function add(geometry, paint, center, dir) {
    if (dir) geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, dir))
    if (center) geometry.translate(...center.toArray())
    const offset = positions.length / 3
    const { position, normal } = geometry.attributes
    positions.push(...position.array)
    normals.push(...normal.array)
    for (const i of geometry.index.array) indices.push(i + offset)
    for (let i = 0; i < position.count; i++) {
      const code = typeof paint === 'function' ? paint(i, geometry.attributes.uv) : paint
      if (code === null) enamel.push(offset + i)
      color.setHex(code ?? 0xffffff).toArray(colors, colors.length)
    }
  }
  function stem(start, end, r1, r2, c, k = 14) {
    add(new T.CylinderGeometry(r2, r1, end - start, k), c, v(0, (end + start) / 2, 0))
  }
  stem(-0.085, -0.072, 0.0188, 0.0178, carbon)
  stem(-0.082, -0.078, 0.0192, 0.0192, null)
  stem(-0.073, 0.091, 0.0162, 0.0141, rubber, 8)
  const wrap = Array.from({ length: 104 }, (_, i) => {
    const u = i / 103,
      a = u * 24 * Math.PI
    return v(Math.cos(a) * (0.0159 - 0.002 * u), -0.072 + 0.157 * u, Math.sin(a) * (0.0159 - 0.002 * u))
  })
  add(new T.TubeGeometry(new T.CatmullRomCurve3(wrap), 130, 0.00125, 5), 0x49404b)
  stem(0.085, 0.098, 0.0146, 0.0152, carbon)
  stem(0.094, 0.098, 0.0155, 0.0155, foil)
  stem(0.098, 0.128, 0.015, 0.0052, null)
  stem(0.126, 0.135, 0.006, 0.0055, carbon)
  stem(0.134, 0.333, 0.0049, 0.0042, carbon)
  stem(0.144, 0.204, 0.005, 0.00495, null)
  for (const h of [0.15, 0.155, 0.31, 0.314]) stem(h, h + 0.002, 0.0052, 0.0052, foil)
  stem(0.302, 0.334, 0.0058, 0.01, null)
  stem(0.326, 0.337, 0.01, 0.015, carbon)
  // A slightly wider crown, slimmer throat and squared shoulders give a
  // badminton string bed its characteristic isometric shape.
  const w = 0.108 * spec.width,
    h = 0.14
  function outline(a) {
    const x = Math.cos(a),
      y = Math.sin(a)
    return v(w * x * (1 + 0.09 * y + 0.11 * y * y), sweetSpot + h * y, 0)
  }
  const loop = new T.CatmullRomCurve3(
    Array.from({ length: 80 }, (_, i) => outline((i * Math.PI) / 40)),
    true,
  )
  const radius = 0.0066 * spec.thickness
  const hoop = new T.TubeGeometry(loop, 144, radius, 10, true)
  add(hoop, (i, uv) => {
    const a = Math.abs(uv.getX(i) - 0.5)
    const side = Math.min(a, 0.5 - a)
    if (side < 0.042 || (side > 0.185 && side < 0.206)) return carbon
    if ((side > 0.047 && side < 0.057) || (side > 0.17 && side < 0.18)) return foil
    if (side > 0.06 && side < 0.067) return gold
    return null
  })
  for (const sign of [-1, 1]) {
    const edge = loop.clone()
    for (const pt of edge.points) pt.z = sign * radius * 0.83
    add(new T.TubeGeometry(edge, 96, 0.00118, 5, true), carbon)
  }
  const grommet = new T.SphereGeometry(0.0021, 5, 4)
  const lace = (a, b, sign) => {
    const dir = b.clone().sub(a).normalize()
    for (const pt of [a, b]) {
      add(grommet.clone(), 0x151a21, pt.clone().lerp(v(0, sweetSpot, 0), 0.055))
    }
    const across = a.x !== b.x
    const geo = new T.CylinderGeometry(0.0007, 0.0007, a.distanceTo(b), 4, 1, true)
    add(
      geo,
      across ? 0xeadfbe : 0xfff9ea,
      a
        .clone()
        .lerp(b, 0.5)
        .setZ(sign * 0.00067),
      dir,
    )
  }
  for (let i = 0; i < 23; i++) {
    const edge = outline(Math.asin((i - 11) / 12))
    lace(edge, edge.clone().setX(-edge.x), 1)
  }
  // Solve each main against the real rim, including the asymmetry at its top.
  function end(x, sign) {
    let a = 0,
      b = 1
    for (let i = 0; i < 15; i++) {
      const t = (a + b) / 2
      if (outline(Math.asin(t * sign)).x > Math.abs(x)) a = t
      else b = t
    }
    return v(x, sweetSpot + (sign * h * (a + b)) / 2, 0)
  }
  for (let i = 0; i < 20; i++) {
    const x = ((i - 9.5) * w) / 10.5
    lace(end(x, 1), end(x, -1), -1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  return { geometry, enamel }
}

export function racket(parent) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.21, roughness: 0.33 })
  const mesh = new T.Mesh(new T.BufferGeometry(), mat)
  parent.add(mesh)
  let current
  return ({ frame, racket: index }) => {
    const model = (models[index] ??= build(rackets[index]))
    if (current !== model) {
      mesh.geometry.dispose()
      mesh.geometry = model.geometry.clone()
      current = model
    }
    const c = new T.Color(frame)
    const attr = mesh.geometry.attributes.color
    for (const i of model.enamel) attr.setXYZ(i, c.r, c.g, c.b)
    attr.needsUpdate = true
  }
}
