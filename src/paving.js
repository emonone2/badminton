import * as T from 'three'
import { box, graphic, decal } from './model.js'

// Silt wash and aggregate are baked once, in the same coordinate space as
// the expansion joints. Each texture spans a full ten-metre stretch of path.
function concrete(c, w, h, r) {
  c.fillStyle = '#bfb3a2'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 420; i++) {
    const x = r() * w,
      y = r() * h,
      size = 8 + r() * 106
    const g = c.createRadialGradient(x, y, 0, x, y, size)
    g.addColorStop(0, r() < 0.6 ? '#58484234' : '#ffffe43b')
    g.addColorStop(1, '#a2907a00')
    c.fillStyle = g
    c.fillRect(x - size, y - size, 2 * size, 2 * size)
  }
  const data = c.getImageData(0, 0, w, h)
  for (let i = 0; i < data.data.length; i += 4) {
    const grain = (r() + r() - 1) * 38
    for (let j = i; j < i + 3; j++) data.data[j] += grain
  }
  c.putImageData(data, 0, 0)
  for (let i = 0; i < 14500; i++) {
    c.fillStyle = r() < 0.5 ? '#55443920' : '#fffde92c'
    c.fillRect(r() * w, r() * h, r() * 55, 0.65 + r())
  }
  for (let i = 0; i < 7; i++) {
    const y = (i * h) / 7
    c.fillStyle = i % 2 ? '#64472c0f' : '#fff5d50c'
    c.fillRect(0, y, w, h / 7)
    c.fillStyle = '#f9eee19e'
    c.fillRect(0, y + 4, w, 2)
    c.fillStyle = '#433e39'
    c.fillRect(0, y, w, 4)
    // Chips along joints and fine cracks branching off a few of them.
    c.fillStyle = '#6b6158'
    for (let k = 0; k < 32; k++) c.fillRect(r() * w, y - 2 + r() * 4, 2 + r() * 9, 3 + r() * 4)
    if (i % 3 === 1) {
      let x = i === 1 ? 28 : w - 28,
        z = y
      c.beginPath()
      c.moveTo(x, z)
      for (let j = 0; j < 46; j++) {
        x += (i === 1 ? 1 : -1) * (r() * 12 - 3)
        z += r() * 10 - 2
        c.lineTo(x, z)
      }
      c.strokeStyle = '#453e388a'
      c.lineWidth = 2
      c.stroke()
    }
  }
  // Narrow brick soldier courses with recessed mortar along the edges.
  for (const side of [0, w - 38]) {
    c.fillStyle = '#594e44'
    c.fillRect(side, 0, 38, h)
    for (let j = 0; j < 64; j++) {
      const y = (j * h) / 64
      c.fillStyle = ['#b67d60', '#b98a70', '#996757', '#ae7154'][Math.floor(r() * 4)]
      c.fillRect(side + 1, y + 1, 35, h / 64 - 3)
      c.fillStyle = '#ffc19594'
      c.fillRect(side + 1, y + 1, 35, 2)
    }
  }
  const edge = c.createLinearGradient(0, 0, w, 0)
  for (const [stop, a] of [
    [0, 0.56],
    [0.09, 0.22],
    [0.23, 0],
    [0.74, 0],
    [0.94, 0.2],
    [1, 0.51],
  ])
    edge.addColorStop(stop, `rgba(47,37,32,${a})`)
  c.fillStyle = edge
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 10000; i++) {
    c.fillStyle = r() < 0.75 ? '#493b3566' : '#fff3ce57'
    c.fillRect(r() * w, r() * h, r() * 3 + 1, r() * 3 + 1)
  }
  for (const y of [340, 1450]) {
    c.fillStyle = '#4d4239'
    c.fillRect(39, y, 58, 105)
    c.fillStyle = '#8f877b'
    c.fillRect(41, y + 2, 54, 101)
    for (let j = 0; j < 10; j++) {
      c.fillStyle = '#d1bfab'
      c.fillRect(46, y + 7 + j * 9.5, 44, 8)
      c.fillStyle = '#24272a'
      c.fillRect(46, y + 6 + j * 9.5, 44, 6)
    }
  }
  c.save()
  c.translate(321, 960)
  for (const [radius, col] of [
    [65, '#44382e'],
    [61, '#a2947f'],
    [56, '#272729'],
    [52, '#655f57'],
  ]) {
    c.fillStyle = col
    c.beginPath()
    c.arc(0, 0, radius, 0, Math.PI * 2)
    c.fill()
  }
  c.clip()
  c.rotate(0.62)
  for (let i = -60; i < 60; i += 10) {
    c.fillStyle = '#332b2a88'
    c.fillRect(i, -60, 2, 120)
    c.fillRect(-60, i, 120, 2)
  }
  c.restore()
  for (let i = 0; i < 170; i++) {
    const offset = r() ** 3 * w * 0.52
    leaf(c, r() < 0.5 ? offset : w - offset, r() * h, 6 + r() * 15, r)
  }
}

// Irregular, folded leaf with a short cast shadow.
export function leaf(c, x, y, size, r) {
  c.save()
  c.translate(x, y)
  c.rotate(r() * Math.PI * 2)
  c.scale(size, size)
  c.fillStyle = '#211b1666'
  c.beginPath()
  c.ellipse(0.06, 0.09, 0.53, 0.21, 0, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = ['#b27332', '#997038', '#c8a446', '#786735'][Math.floor(r() * 4)]
  c.beginPath()
  c.moveTo(-0.54, 0)
  c.quadraticCurveTo(0.15, -0.46, 0.52, 0.05)
  c.quadraticCurveTo(-0.14, 0.4, -0.54, 0)
  c.fill()
  c.fillStyle = '#ffdf9759'
  c.beginPath()
  c.moveTo(-0.54, 0)
  c.quadraticCurveTo(0.15, -0.46, 0.52, 0.05)
  c.fill()
  c.restore()
}

export function paths(root, r) {
  const paving = graphic(512, 2048, (c, w, h) => concrete(c, w, h, r))
  const stone = new T.MeshStandardMaterial({
    map: paving,
    roughness: 0.91,
    bumpMap: paving,
    bumpScale: 0.006,
  })
  // BoxGeometry's top face maps the path across its width and along its depth.
  for (const s of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      box(root, stone, 6.61 * s, 0.004, 10.56 * i + s * 1.65, 2.67, 0.086, 10.56).rotation.y =
        s < 0 ? Math.PI : 0
    }
    for (const edge of [5.23, 7.99])
      for (let i = -16; i < 19; i++)
        box(root, i % 4 === 1 ? 0xae9c82 : 0xd6c5ad, s * edge, 0.024, i * 0.84, 0.102, 0.1, 0.825)
  }
  box(root, stone, 0, 0.004, -10.68, 2.31, 0.086, 10.55).rotation.y = -Math.PI / 2
  // Warm pools under the hall's ground-floor windows. The same decal handles
  // the whole walkway, so each window does not need its own dynamic light.
  const glow = graphic(128, 1024, (c, w, h) => {
    c.scale(w / 2.67, h / 26)
    for (let bay = -3; bay <= 3; bay++) {
      for (const offset of [-0.7, 0.7]) {
        c.save()
        c.translate(0.11, 13 + bay * 3.35 + offset)
        c.scale(2.53, 1.15)
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
        g.addColorStop(0, '#ffa44ac4')
        g.addColorStop(0.45, '#ffa24458')
        g.addColorStop(1, '#ffa24400')
        c.fillStyle = g
        c.fillRect(-1, -1, 2, 2)
        c.restore()
      }
    }
  })
  const spill = decal(root, glow, -6.61, 0.05, 0, 2.67, 26)
  spill.rotation.x = -Math.PI / 2
  spill.material.blending = T.AdditiveBlending
  spill.renderOrder = -3
  return (period) => {
    spill.material.opacity = period === 2 ? 0.54 : 0.21
  }
}
