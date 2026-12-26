import { courtNet } from './net.js'
import { plantTrees } from './trees.js'
import { groundShade, campusFixtures } from './lighting.js'
import * as T from 'three'
import { V, box, group, orb, shape, rod, panel, graphic } from './model.js'
const PI = Math.PI
// Ground texture in court coordinates. Dry patches concentrate at the service
// marks, the grass becomes denser along the edges and under the trees.
function grass(c, w, h, r) {
  const data = c.createImageData(w, h),
    a = data.data
  const noise = Float32Array.from({ length: 65536 }, () => r() - 0.5)
  function n(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j
    const k = (i + 256 * j) & 65535
    return (
      (1 - v) * ((1 - u) * noise[k] + u * noise[(k + 1) & 65535]) +
      v * ((1 - u) * noise[(k + 256) & 65535] + u * noise[(k + 257) & 65535])
    )
  }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = (i / w - 0.5) * 12,
        z = (j / h - 0.5) * 22
      const worn = Math.max(0, 1 - Math.abs(x) * 0.27) * Math.max(0, 1 - Math.abs(Math.abs(z) - 3) * 0.21)
      const dry = Math.min(
        1,
        Math.max(
          0,
          0.2 +
            1.2 * worn +
            0.76 * n(x * 0.9, z * 0.8) +
            0.5 * n(x * 3, z * 3) +
            0.33 * n(x * 12, z * 12) +
            0.25 * r(),
        ),
      )
      let grain = (r() + r() - 1) * 49 + 11 * n(x * 74, z * 74) + 16 * n(x * 15, z * 15)
      const at = (i + j * w) * 4
      a[at] = 106 + 103 * dry + grain
      a[at + 1] = 134 + 39 * dry + grain
      a[at + 2] = 65 + 56 * dry + grain
      a[at + 3] = 255
    }
  c.putImageData(data, 0, 0)
  c.save()
  c.translate(w / 2, h / 2)
  c.scale(w / 12, h / 22)
  for (let i = 0; i < 45000; i++) {
    let x = r() * 12 - 6,
      z = r() * 22 - 11
    c.fillStyle = r() > 0.5 ? '#51380d50' : '#fff6b76b'
    c.fillRect(x, z, 0.011 + r() * 0.019, 0.026 + r() * 0.037)
  }
  c.restore()
  markCourt(c, w, h)
}
function markCourt(c, w, h) {
  c.save()
  c.translate(w / 2, h / 2)
  c.scale(w / 12, h / 22)
  for (const s of [-1, 1]) {
    c.beginPath()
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
    c.lineWidth = 0.065
    c.strokeStyle = '#6a46288c'
    c.stroke()
    c.lineWidth = 0.044
    c.strokeStyle = '#ffe379'
    c.stroke()
  }
  c.restore()
}
function grille(c, w, h, fill, step) {
  c.fillStyle = fill
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffefcf65'
  for (let i = 0; i < w; i += step) c.fillRect(i, 0, 1.3, h)
  for (let j = 0; j < h; j += step) c.fillRect(0, j, w, 1.3)
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#131f338a')
  grad.addColorStop(0.32, '#1513282a')
  grad.addColorStop(1, '#e4b88a27')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
}
// Reuse a few glazed window textures across the whole facade. Dark bars
// in the emissive map keep the grille visible when the rooms are lit.
function glazing(c, w, h, index) {
  const glass = c.createLinearGradient(0, 0, w * 0.23, h)
  glass.addColorStop(0, ['#38272a', '#1c2531', '#473328', '#a9703d'][index])
  glass.addColorStop(0.34, ['#935944', '#3a5065', '#ffda93', '#f7cb80'][index])
  glass.addColorStop(1, ['#4b2a27', '#1a2636', '#8b502c', '#b47d49'][index])
  c.fillStyle = glass
  c.fillRect(0, 0, w, h)
  if (index !== 3) {
    for (const side of [-1, 1]) {
      c.save()
      if (side === 1) {
        c.translate(w, 0)
        c.scale(-1, 1)
      }
      const width = [81, 31, 52][index] + side * 12
      for (let j = 0; j < 7; j++) {
        c.fillStyle = ['#261d2da8', '#56352a8f', '#40273f45'][j % 3]
        const x = width * (1 - j / 7)
        c.beginPath()
        c.moveTo(x, 0)
        c.quadraticCurveTo(x * 0.42, h * 0.59, x * 0.85, h)
        c.lineTo(0, h)
        c.lineTo(0, 0)
        c.fill()
      }
      c.restore()
    }
    // A few objects in silhouette on the inside sill.
    if (index === 2) {
      c.fillStyle = '#30262a'
      for (let i = 0; i < 5; i++) c.fillRect(35 + i * 12, h - 31 - (i % 3) * 6, 10, 31 + (i % 3) * 6)
      c.fillRect(159, h - 32, 29, 32)
      for (let j = -2; j <= 2; j++) {
        c.beginPath()
        c.ellipse(174 + j * 9, h - 41 + Math.abs(j) * 4, 5, 18, j * 0.48, 0, Math.PI * 2)
        c.fill()
      }
    }
  }
  c.fillStyle = '#c3e7ff20'
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(w, 0)
  c.lineTo(0, h * 0.56)
  c.fill()
  c.fillStyle = '#201c24'
  for (let j = 20; j < h; j += 30) c.fillRect(0, j, w, 3)
  for (let i = 0; i <= 4; i++) c.fillRect((i * w) / 4 - 2, 0, 4, h)
  for (const y of [0, 62, h - 8]) {
    c.fillStyle = '#242128'
    c.fillRect(0, y, w, 9)
    c.fillStyle = '#948570'
    c.fillRect(0, y, w, 2)
  }
}
function hall(root, r) {
  const plaster = graphic(256, 256, (c, w, h) => {
    c.fillStyle = '#98d6dc'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = r() < 0.5 ? '#35475f0a' : '#fffffe10'
      c.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 8)
    }
  })
  const blue = new T.MeshStandardMaterial({ map: plaster, roughness: 0.94 })
  const red = 0xc64c50,
    grids = Array.from(
      { length: 5 },
      (v, i) =>
        new T.MeshLambertMaterial({
          map: graphic(256, 368, (c, w, h) =>
            i === 4 ? grille(c, w, h, '#49413b', 10) : glazing(c, w, h, i),
          ),
        }),
    )
  for (const g of grids) g.emissiveMap = g.map
  const rear = group(root, 0, 0, -13.4),
    side = group(root, -8.55, 0, 0)
  side.rotation.y = PI / 2
  for (const w of [rear, side]) {
    for (let i = -4; i <= 4; i++) {
      if (w === rear && i > 2) continue
      const x = i * 3.35
      box(w, blue, x, 8, -1.65, 3.355, 16, 3.28)
      box(w, 0x716965, x, 0.24, 0, 3.35, 0.48, 0.11)
      box(w, blue, x - 1.65, 8, 0.045, 0.13, 16, 0.14)
      for (let j = 0; j < 5; j++) {
        const y = j * 3.2
        if (w === rear && i === 0) {
          panel(w, grids[4], 0, y + 1.5, 0.04, 3.08, 2.53)
          if (!j) box(w, 0x211e2a, 0, 1.36, 0.12, 2.4, 2.64, 0.15)
          continue
        }
        for (const s of [-1, 1]) {
          const wx = x + s * 0.703
          box(w, 0x374556, wx, y + 1.82, 0.025, 1.09, 1.53, 0.12)
          panel(w, grids[j ? Math.floor(r() * 3) : 3], wx, y + 1.82, 0.095, 1, 1.44)
          box(w, 0x383238, wx, y + 1.82, 0.104, 0.035, 1.46, 0.027)
          box(w, 0x86a8a8, wx, y + 1.034, 0.13, 1.25, 0.078, 0.34)
          box(w, 0x364151, wx, y + 2.28, 0.114, 1.04, 0.047, 0.046)
          for (const edge of [-1, 1]) box(w, 0x394651, wx + edge * 0.52, y + 1.82, 0.107, 0.05, 1.5, 0.093)
          for (let n = 0; n < 3; n++)
            box(w, 0x57828a, wx + n * 0.079 - 0.08, y + 2.91, 0.02, 0.047, 0.084, 0.045)
        }
        box(w, blue, x, y + 2.68, 0.2, 3.23, 0.12, 0.55)
        box(w, red, x, y + 2.72, 0.465, 3.24, 0.144, 0.063)
        box(w, 0x699397, x, y + 2.52, 0.01, 3.18, 0.18, 0.054)
      }
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 2.81
    const column = new T.CylinderGeometry(1.17, 1.17, 16.3, 36)
    shape(rear, column, blue, x, 8.15, 0.06)
    for (let j = 0; j < 5; j++) {
      shape(rear, new T.CylinderGeometry(1.18, 1.18, 0.155, 36), red, x, j * 3.2 + 2.72, 0.06)
      panel(rear, grids[1], x, j * 3.2 + 1.25, 1.24, 0.52, 2.57)
    }
    shape(rear, new T.CylinderGeometry(0.205, 0.25, 3.75, 28), blue, s * 1.69, 1.88, 2.02)
  }
  for (let i = 0; i < 4; i++)
    box(rear, i % 2 ? 0xc6b49e : 0xcabda9, 0, 0.067 + i * 0.123, 1.27, 4.58, 0.14, 3.64 - i * 0.63)
  // The shallow cylindrical face carries the hall name around the entrance.
  const title = graphic(1024, 112, (c, w, h) => {
    c.fillStyle = '#fff9ea'
    c.fillRect(0, 0, w, h)
    c.font = '700 75px Game'
    c.fillStyle = '#aa243b'
    c.textAlign = 'center'
    c.fillText('শের-ই-বাংলা এ কে ফজলুল হক হল', 512, 81, 983)
  })
  const fascia = new T.MeshBasicMaterial({ map: title })
  for (const [y, h, mat] of [
    [3.69, 0.26, blue],
    [3.67, 0.12, red],
    [4.06, 0.57, fascia],
  ]) {
    const radius = y === 3.67 ? 5.42 : 5.4
    shape(
      rear,
      new T.CylinderGeometry(radius, radius, h, 32, 1, mat !== blue, -0.57, 1.14),
      mat,
      0,
      y,
      -2.5,
    )
  }
  for (let i = 0; i < 23; i++) {
    const pot = group(root, -7.81, 0.065, i * 0.63 - 9.55)
    box(pot, i % 3 === 0 ? 0xa03833 : 0xab6441, 0, 0.132, 0, 0.32, 0.274, 0.36)
    for (let j = 0; j < 3; j++) {
      orb(
        pot,
        j % 2 ? 0x588034 : 0x305932,
        r() * 0.27 - 0.14,
        0.26 + r() * 0.15,
        r() * 0.32 - 0.16,
        0.081,
        0.166,
        0.072,
      ).rotation.z = r() * 1.67 - 0.8
      if (r() > 0.6)
        orb(pot, j % 2 ? 0xffba29 : 0xe75e48, 0.076, 0.49, r() * 0.25 - 0.12, 0.057, 0.06, 0.06)
    }
  }
  box(root, 0xc73532, -4.98, 0.115, -9.45, 1.5, 0.23, 1.21)
  for (let i = 0; i < 2; i++)
    rod(root, 0xbdbbb3, V(-5.35 + i * 0.74, 0.2, -9.45), V(-5.35 + i * 0.74, 7, -9.45), 0.045, 0.033)
  return (period) => {
    fascia.color.setHex([0xffffff, 0xffdcc6, 0xd0d7ff][period])
    grids.forEach((mat, i) => {
      mat.emissive.setHex(i === 1 ? 0x7097ff : 0xffb743)
      mat.emissiveIntensity = [0, 0.45, 1][period] * [1.75, 0.16, 1.6, 1.08, 1.15][i]
    })
  }
}
function fence(root) {
  box(root, 0x827e73, 12, 0.48, -12.4, 15, 0.96, 0.26)
  for (let i = 0; i < 68; i++) box(root, 0x343c40, 5 + i * 0.21, 1.34, -12.4, 0.039, 0.87, 0.041)
  box(root, 0x505154, 12, 1.76, -12.4, 15, 0.056, 0.065)
}
function net(root, flare) {
  courtNet(root, 6.31, 0.033)
  const bulbs = new T.MeshBasicMaterial()
  const housing = new T.MeshBasicMaterial({ color: 0x493435 })
  const lights = group(root)
  for (let s of [-1, 1]) {
    const x = s * 3.16
    rod(root, 0xc52329, V(x, 0, 0), V(x, 1.95, 0), 0.026)
    box(root, housing, x, 1.92, 0, 0.24, 0.24, 0.074)
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        orb(root, bulbs, x + 0.069 * i, 1.92 + 0.069 * j, 0.049, 0.035, 0.035, 0.035)
    flare(lights, x, 1.92, 0.11, 0xff9d10, 1.8, 0.68)
    const lamp = new T.PointLight(0xffad22, 9, 3.9, 1.85)
    lamp.position.set(x - s * 0.09, 1.92, 0.14)
    lights.add(lamp)
    const chair = group(root, s * 4.09, 0, 0.32),
      color = s === -1 ? 0x0d9ba7 : 0x9a352f
    chair.rotation.y = -s * 1.18
    box(chair, color, 0, 0.45, 0, 0.46, 0.05, 0.42)
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        box(chair, color, i * 0.186, 0.233, j * 0.163, 0.046, 0.47, 0.046).rotation.z = i * 0.092
    for (let i = -3; i <= 3; i++)
      box(chair, color, i * 0.065, 0.634, -0.204, 0.038, 0.398, 0.036).rotation.x = -0.127
    box(chair, color, 0, 0.845, -0.23, 0.45, 0.086, 0.052)
  }
  return (period) => {
    lights.visible = period === 2
    bulbs.color.setHex(lights.visible ? 0xffcf43 : 0xb9ad94)
  }
}
export function makeCampus(scene, r, lite, flare) {
  const root = group(scene)
  const windows = hall(root, r)
  const trees = plantTrees(root, r, lite)
  const fixtures = campusFixtures(root, flare)
  const shade = groundShade(root, trees)
  fence(root)
  const netLights = net(root, flare)
  const soil = graphic(1024, 2048, (c, w, h) => grass(c, w, h, r))
  const strip = graphic(256, 256, (c, w, h) => {
    c.fillStyle = '#8d9059'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 21000; i++) {
      c.fillStyle = r() < 0.5 ? '#f2d68648' : '#2438274d'
      c.fillRect(w * r(), h * r(), 1 + r() * 2, 1 + r() * 3)
    }
  })
  strip.wrapS = strip.wrapT = T.RepeatWrapping
  strip.repeat.set(17, 16)
  // Reflective court tape stays legible at the edge of the floodlight beams.
  const tape = graphic(512, 1024, (c, w, h) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, w, h)
    markCourt(c, w, h)
  })
  const turf = panel(
    root,
    new T.MeshStandardMaterial({ map: soil, roughness: 1, emissiveMap: tape, emissive: 0xffffdd }),
    0,
    0,
    0,
    12,
    22,
  )
  turf.rotation.x = -PI / 2
  box(root, new T.MeshStandardMaterial({ map: strip }), 0, -0.135, 0, 59, 0.21, 55)
  const paving = graphic(384, 256, (c, w, h) => {
    c.fillStyle = '#cfbcad'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 12500; i++) {
      c.fillStyle = r() < 0.5 ? '#efe4d923' : '#775e5226'
      c.fillRect(w * r(), h * r(), 1 + r() * 3, 1 + r() * 2)
    }
    const g = c.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, '#4c383343')
    g.addColorStop(0.16, '#92807009')
    g.addColorStop(1, '#68545014')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  })
  const stone = new T.MeshStandardMaterial({ map: paving })
  for (const x of [-6.61, 6.61])
    for (let j = 0; j < 18; j++) box(root, stone, x, 0.004, j * 1.55 - 12, 2.67, 0.086, 1.541)
  for (let j = 0; j < 13; j++) box(root, 0xc2b5a2, j * 1.55 - 8, 0.007, -10.68, 1.54, 0.086, 2.31)
  return {
    root,
    wind: trees.wind,
    illuminate(period, depth) {
      turf.material.emissiveIntensity = [0.18, 0.41, 0.52][period]
      windows(period)
      fixtures(period)
      netLights(period)
      shade(period, depth)
    },
  }
}
