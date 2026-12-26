import * as T from 'three'
import { leaf } from './paving.js'

// The central recovery lanes and the two rear corners see the most movement.
// Distort the edges with coarse noise to avoid identical wear on both halves.
function wear(x, z) {
  const lane = Math.max(0, 1 - Math.abs(x * 0.44)) * Math.max(0, 1 - Math.abs(Math.abs(z) - 3.1) * 0.26)
  const corners =
    Math.max(0, 1 - Math.abs(Math.abs(x) - 1.8) * 0.94) *
    Math.max(0, 1 - Math.abs(Math.abs(z) - 5.25) * 0.7)
  return Math.max(lane, corners * 0.65)
}

// Short skid marks and tread in the service and recovery areas, in metres.
export function scuffs(c, r, soil) {
  for (let i = 0; i < (soil ? 220 : 115); i++) {
    const x = (r() + r() - 1) * 2.7,
      z = (r() < 0.5 ? -1 : 1) * (1.1 + r() * 5.1)
    c.save()
    c.translate(x, z)
    c.rotate((r() - 0.5) * 2.5)
    const radius = 0.04 + r() * 0.19
    const angle = r() * Math.PI
    c.strokeStyle = soil ? '#4a2b1842' : '#5331192b'
    c.lineWidth = soil ? 0.013 : 0.006
    c.beginPath()
    c.arc(0, 0, radius, angle, angle + 0.4 + r() * 0.9)
    c.stroke()
    c.lineWidth = 0.009
    c.strokeStyle = '#fff0bb48'
    c.beginPath()
    c.arc(0, 0, radius + 0.014, angle, angle + 1)
    c.stroke()
    if (soil && r() < 0.55) {
      c.fillStyle = '#573c2447'
      for (let j = 0; j < 9; j++) c.fillRect(-0.042, 0.016 * j, 0.048 + 0.036 * Math.sin(j * 0.41), 0.009)
    }
    c.restore()
  }
}

export function grass(c, w, h, r) {
  const data = c.createImageData(w, h),
    a = data.data
  const noise = Float32Array.from({ length: 65536 }, () => r() - 0.5)
  function n(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j,
      k = (i + 256 * j) & 65535
    return (
      (1 - v) * ((1 - u) * noise[k] + u * noise[(k + 1) & 65535]) +
      v * ((1 - u) * noise[(k + 256) & 65535] + u * noise[(k + 257) & 65535])
    )
  }
  for (let j = 0; j < h; j++) {
    const z = (j / h - 0.5) * 22
    const cut = Math.floor((z + 6.7) / 1.34) & 1 ? 6 : -6
    for (let i = 0; i < w; i++) {
      const x = (i / w - 0.5) * 12
      const traffic = wear(x + 0.42 * n(x * 2, z * 1.6), z)
      const rough = n(x * 4, z * 4) * 0.38 + n(x * 18, z * 18) * 0.25
      const dry = Math.min(
        1,
        Math.max(0, 0.12 + 1.5 * traffic + 0.7 * n(x * 0.9, z * 0.8) + rough + 0.21 * r()),
      )
      const grain = (r() + r() - 1) * 42 + 20 * n(x * 56, z * 64) + rough * 47 + cut * (1 - dry)
      const at = (i + j * w) * 4
      a[at] = 74 + 132 * dry + grain
      a[at + 1] = 126 + 44 * dry + grain
      a[at + 2] = 61 + 58 * dry + grain
      a[at + 3] = 255
    }
  }
  c.putImageData(data, 0, 0)
  c.save()
  c.translate(w / 2, h / 2)
  c.scale(w / 12, h / 22)
  // Paint short tufts in batches by shade. Keep bare ground fine-grained.
  for (const tone of ['#14270f68', '#f1f28266', '#daeea854', '#38281f51']) {
    c.strokeStyle = tone
    c.lineWidth = 0.012
    for (let batch = 0; batch < 20; batch++) {
      c.beginPath()
      for (let i = 0; i < 950; i++) {
        const x = r() * 12 - 6,
          z = r() * 22 - 11
        const size = (1 - wear(x, z)) * (0.025 + 0.047 * r())
        c.moveTo(x, z)
        c.lineTo(x + size * (r() - 0.3), z - size)
      }
      c.stroke()
    }
  }
  scuffs(c, r, true)
  for (let j = 0; j < 225; j++) {
    const x = (r() < 0.5 ? -1 : 1) * (3.2 + r() * 2)
    leaf(c, x, r() * 19 - 9.5, 0.046 + 0.1 * r(), r)
  }
  c.restore()
  markCourt(c, w, h)
}

export function markCourt(c, w, h) {
  c.save()
  c.translate(w / 2, h / 2)
  c.scale(w / 12, h / 22)
  c.beginPath()
  for (const s of [-1, 1]) {
    for (const x of [2.59, 3.05]) {
      c.moveTo(s * x, -6.7)
      c.lineTo(s * x, 6.7)
    }
    for (const z of [1.98, 5.94, 6.7]) {
      c.moveTo(-3.05, s * z)
      c.lineTo(3.05, s * z)
    }
    c.moveTo(0, s * 1.98)
    c.lineTo(0, s * 6.7)
  }
  c.lineCap = 'square'
  for (const [width, color] of [
    [0.068, '#4d37259c'],
    [0.046, '#ffdf73'],
    [0.027, '#fff1b2'],
  ]) {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  c.restore()
}

// One vertex-coloured mesh for the untrimmed strip at the edge of the grass.
export function verge(root, r, lite) {
  const vertices = [],
    colors = []
  const tips = [0x82a849, 0x9cb84d, 0xbcae61, 0x688b3c].map((v) => new T.Color(v))
  const base = new T.Color(0x35451e)
  for (const s of [-1, 1]) {
    for (let clump = 0; clump < (lite ? 640 : 1340); clump++) {
      const x = s * (5.17 - r() ** 3 * 1.83),
        z = r() * 20 - 9.5
      const h = 0.022 + 0.103 * r() * (Math.abs(x) - 3.2) * 0.5
      for (let i = 0; i < 5; i++) {
        const u = x + 0.06 * r(),
          v = z + 0.06 * r()
        const tip = tips[Math.floor(4 * r())]
        vertices.push(
          u,
          0,
          v,
          u + 0.023,
          0,
          v + 0.019,
          u + (r() - 0.5) * 0.13,
          h * (0.4 + r() * 0.8),
          v + 0.06 * r(),
        )
        colors.push(base.r, base.g, base.b, base.r, base.g, base.b, tip.r, tip.g, tip.b)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  root.add(new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })))
}
