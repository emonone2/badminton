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
  // Soft penumbra and broken leaf shadows baked into the playing surface.
  for (let j = 0; j < 56; j++) {
    const x = 5.4 - r() * 3 - (j % 3 === 0 ? 6 : 0),
      z = r() * 24 - 12
    if (x < 2 && z < 5 && z > -6) continue
    for (let k = 0; k < 65; k++) {
      const X = x + (r() + r() - 1) * 2,
        Y = z + r() + r() - 1
      c.fillStyle = 'rgba(20,32,61,' + (0.025 + 0.075 * r()) + ')'
      c.beginPath()
      c.ellipse(X, Y, 0.06 + r() * 0.38, 0.05 + r() * 0.16, r() - 0.5, 0, 2 * PI)
      c.fill()
    }
  }
  c.fillStyle = '#1e1e3447'
  for (const x of [-3.16, 3.16]) {
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x - 1.27, -0.67)
    c.lineWidth = 0.036
    c.strokeStyle = '#19203865'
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
    grids = ['#392d2b', '#292632', '#554744', '#e5c185', '#49413b'].map(
      (v, i) =>
        new T.MeshStandardMaterial({
          map: graphic(256, 256, (c, w, h) => grille(c, w, h, v, i === 3 ? 52 : i === 4 ? 8 : 16)),
          roughness: 0.36,
        }),
    )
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
  for (const [y, h, mat] of [
    [3.69, 0.26, blue],
    [3.67, 0.12, red],
    [4.06, 0.57, new T.MeshBasicMaterial({ map: title })],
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
}
function greenery(root, r, lite) {
  const leaf = graphic(256, 256, (c, w, h) => {
    for (let i = 0; i < 2000; i++) {
      const t = r() * 2 * PI,
        b = Math.pow(r(), 0.7) * 118,
        x = w / 2 + Math.cos(t) * b,
        y = h / 2 + Math.sin(t) * b
      c.fillStyle = ['#183f32', '#385a2d', '#315139', '#688039', '#9ea740'][
        Math.floor((1 - y / 256) * 2.6 + r() * 2.38)
      ]
      c.beginPath()
      c.ellipse(x, y, 4 + r() * 8, 2 + r() * 3, r() * PI, 0, 2 * PI)
      c.fill()
    }
  })
  const crown = new T.MeshBasicMaterial({ map: leaf, side: T.DoubleSide, alphaTest: 0.46 })
  const bark = 0x503e32,
    branch = new T.CylinderGeometry(0.64, 1, 1, 9)
  for (const [x, z] of [
    [6.18, -10.51],
    [9.1, -5.6],
    [8.7, 1],
    [9.6, 6.7],
    [12, -14],
    [14, -3],
    [17, 1],
    [4.6, -17],
  ]) {
    const fork = V(x - 0.33, 2.55 + r(), z)
    const limb = (a, b, width) => {
      let d = b.clone().sub(a)
      const m = shape(root, branch, bark, ...a.clone().lerp(b, 0.5).toArray(), width, d.length(), width)
      m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize())
    }
    limb(V(x, -0.4, z), fork, 0.42)
    for (let j = 0; j < 8; j++) {
      const t = j * 2.4,
        end = fork.clone().add(V(Math.cos(t) * 2.48, 1.31 + 2.4 * r(), Math.sin(t) * 2.48))
      const mid = fork.clone().lerp(end, 0.58)
      mid.y -= 0.36
      limb(fork, mid, 0.18)
      limb(mid, end, 0.126)
      for (let n = 0; n < (lite ? 3 : 8); n++) {
        let b = panel(
          root,
          crown,
          end.x + r() * 2 - 1,
          end.y + r() * 2 - 0.55,
          end.z + r() * 2 - 1,
          2.2 + r() * 1.5,
          2 + r(),
        )
        b.rotation.set((r() - 0.6) * PI, r() * PI, r() * PI)
      }
    }
  }
  box(root, 0x827e73, 12, 0.48, -12.4, 15, 0.96, 0.26)
  for (let i = 0; i < 68; i++) box(root, 0x343c40, 5 + i * 0.21, 1.34, -12.4, 0.039, 0.87, 0.041)
  box(root, 0x505154, 12, 1.76, -12.4, 15, 0.056, 0.065)
}
function net(root) {
  const meshMap = graphic(1536, 192, (c, w, h) => {
    c.fillStyle = '#463f3030'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#fff5ccba'
    for (let i = 0; i < w; i += 6) {
      c.fillRect(i, 0, 1.2, h)
      c.fillRect(0, i, w, 1.2)
    }
    c.fillStyle = '#fffef1'
    c.fillRect(0, 0, w, 10)
    c.fillRect(0, h - 3, w, 3)
  })
  const geom = new T.PlaneGeometry(6.31, 0.771, 72, 3)
  const pos = geom.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    pos.setY(i, pos.getY(i) - 0.045 * (1 - (x * x) / 10) + 0.009 * Math.sin(x * 11))
    pos.setZ(i, 0.021 * Math.sin(x * 9 + pos.getY(i)))
  }
  const m = shape(
    root,
    geom,
    new T.MeshBasicMaterial({ map: meshMap, transparent: true, side: T.DoubleSide, depthWrite: false }),
    0,
    1.171,
    0,
  )
  m.renderOrder = 2
  for (let s of [-1, 1]) {
    const x = s * 3.16
    rod(root, 0xc52329, V(x, 0, 0), V(x, 1.95, 0), 0.026)
    box(root, 0x694637, x, 1.92, 0, 0.24, 0.24, 0.074)
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        orb(root, 0xe0d6bf, x + 0.069 * i, 1.92 + 0.069 * j, 0.049, 0.028, 0.028, 0.028)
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
}
export function makeCampus(scene, r, lite) {
  const root = group(scene)
  hall(root, r)
  greenery(root, r, lite)
  net(root)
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
  panel(root, new T.MeshStandardMaterial({ map: soil, roughness: 1 }), 0, 0, 0, 12, 22).rotation.x = -PI / 2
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
  return root
}
