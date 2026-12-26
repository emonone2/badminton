import * as T from 'three'
import { V, group, box, rod, graphic, decal } from './model.js'

// Position is also used to project the athletes and the low-cost ground pass.
export const lighting = [
  {
    sun: 0xfff1d8,
    power: 2.36,
    position: [14, 20, 8],
    sky: 0xcbe3ff,
    bounce: 0xe8c9a1,
    fill: 1.68,
    haze: 0xc9e0ee,
    background: 0x96caff,
    near: 17,
    far: 57,
    lamp: 0xfff8e5,
    watts: 0,
  },
  {
    sun: 0xff9550,
    power: 4.3,
    position: [17, 10, -11],
    sky: 0xb5bdfa,
    bounce: 0xff996a,
    fill: 1.06,
    haze: 0xffaf88,
    background: 0xff9067,
    near: 15,
    far: 51,
    lamp: 0xffc280,
    watts: 17,
  },
  {
    sun: 0x93beff,
    power: 1.14,
    position: [-11, 22, 9],
    sky: 0x879bff,
    bounce: 0x997ebd,
    fill: 0.76,
    haze: 0x202d5a,
    background: 0x0b1432,
    near: 14,
    far: 47,
    lamp: 0xffedce,
    watts: 60,
  },
]
export const lampX = 4.16,
  lampY = 4.55,
  lampZ = -0.85

export function campusFixtures(root, flare) {
  const luminaires = [],
    flares = []
  const glass = new T.MeshBasicMaterial()
  const housing = 0x293645
  for (const side of [-1, 1]) {
    const x = side * lampX
    rod(root, housing, V(x, 0, lampZ), V(x, lampY, lampZ), 0.042, 0.027)
    const bank = group(root, x, lampY, lampZ)
    bank.rotation.order = 'YXZ'
    bank.rotation.y = -side * 0.98
    bank.rotation.x = 0.34
    box(bank, housing, 0, 0, 0, 0.71, 0.33, 0.142)
    for (let j = -2; j <= 2; j++) box(bank, glass, j * 0.133, 0, 0.079, 0.107, 0.248, 0.025)
    flares.push(flare(root, x - side * 0.12, lampY - 0.09, lampZ + 0.085, 0xffffff, 5))
    const beam = new T.PointLight(0xffffff, 1, 13.5, 1.85)
    beam.position.set(x - side * 0.16, lampY - 0.12, lampZ)
    root.add(beam)
    luminaires.push(beam)
  }
  // Warm light below the hall entrance canopy.
  const lobby = new T.PointLight(0xffb76b, 0, 6, 1.85)
  lobby.position.set(0, 3.15, -11.16)
  root.add(lobby)
  box(root, glass, 0, 3.53, -11.15, 1.25, 0.045, 0.15)
  const porch = flare(root, 0, 3.38, -10.87, 0xffa15b, 5)
  const sunset = flare(root, 6.6, 5.25, -10.1, 0xff9252, 16)
  return (period) => {
    const { lamp, watts } = lighting[period]
    glass.color.setHex(watts ? lamp : 0xaeb6b8)
    for (const l of luminaires) {
      l.color.setHex(lamp)
      l.intensity = watts
    }
    for (const s of flares) {
      s.material.color.setHex(lamp)
      s.material.opacity = [0, 0.74, 1.21][period]
    }
    porch.material.opacity = [0, 0.43, 0.86][period]
    lobby.intensity = [0, 9, 25][period]
    sunset.visible = period === 1
    sunset.material.opacity = 0.48
  }
}

// Always retain contact occlusion under the trees, lamps and the two chairs.
// On devices without a depth map project the actual canopy distribution onto
// the turf too. This layer is cached until time of day or quality changes.
export function groundShade(root, trees) {
  const texture = graphic(768, 768, () => {})
  const c = texture.image.getContext('2d')
  const plane = decal(root, texture, 0, 0.006, 0, 26, 26)
  plane.rotation.x = -Math.PI / 2
  plane.renderOrder = -3
  function pool(x, z, w, d, amount) {
    c.save()
    c.translate(x, z)
    c.scale(w, d)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, 'rgba(17,17,34,' + amount + ')')
    g.addColorStop(1, 'rgba(17,17,34,0)')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  return (period, depth) => {
    const [x, y, z] = lighting[period].position
    const dx = -x / y,
      dz = -z / y
    c.setTransform(768 / 26, 0, 0, 768 / 26, 384, 384)
    c.clearRect(-13, -13, 26, 26)
    if (!depth) {
      c.globalAlpha = [0.19, 0.135, 0.036][period]
      for (const p of trees.silhouettes)
        c.drawImage(trees.leaves, p.x + dx * p.y - 1.66, p.z + dz * p.y - 1.45, 3.32, 2.9)
      c.globalCompositeOperation = 'source-in'
      c.fillStyle = '#121834'
      c.globalAlpha = 0.69
      c.fillRect(-13, -13, 26, 26)
      c.globalCompositeOperation = 'source-over'
      c.globalAlpha = 1
      c.lineCap = 'round'
      c.strokeStyle = 'rgba(24,20,43,.29)'
      for (const sign of [-1, 1]) {
        for (const [x, h, z] of [
          [3.16, 1.95, 0],
          [lampX, lampY, lampZ],
        ]) {
          c.beginPath()
          c.moveTo(x * sign, z)
          c.lineTo(x * sign + dx * h, z + dz * h)
          c.lineWidth = 0.05
          c.stroke()
        }
      }
    }
    for (const { x, z, girth } of trees.trunks) pool(x, z, girth * 5, girth * 4, 0.76)
    for (const s of [-1, 1]) {
      pool(4.09 * s, 0.32, 0.61, 0.49, 0.69)
      pool(3.16 * s, 0, 0.24, 0.24, 0.66)
      pool(lampX * s, lampZ, 0.32, 0.32, 0.6)
    }
    texture.needsUpdate = true
  }
}
