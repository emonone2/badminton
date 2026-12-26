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
    power: 0.58,
    position: [-11, 22, 9],
    sky: 0x879bff,
    bounce: 0x997ebd,
    fill: 0.69,
    haze: 0x202d5a,
    background: 0x0b1432,
    near: 14,
    far: 47,
    lamp: 0xffd89e,
    watts: 37,
  },
]
const lampX = 3.82,
  lampY = 2.63,
  lampZ = -0.07

// Mirror this emitter across the court for both lighting and player shadows.
export const lampSource = [lampX - 0.26, lampY, lampZ + 0.06]

function lampGlow(c, w) {
  const r = w / 2
  const g = c.createRadialGradient(r, r, 0, r, r, r)
  g.addColorStop(0, '#fffef2')
  g.addColorStop(0.064, '#fffbd5ff')
  g.addColorStop(0.108, '#ffe79aef')
  g.addColorStop(0.182, '#ffc27796')
  g.addColorStop(0.33, '#ffb66859')
  g.addColorStop(0.6, '#ffac6a27')
  g.addColorStop(1, '#ffc17800')
  c.fillStyle = g
  c.fillRect(0, 0, w, w)
}

export function courtLamps(root) {
  const glow = new T.SpriteMaterial({
    map: graphic(256, 256, lampGlow),
    transparent: true,
    depthWrite: false,
    fog: false,
  })
  const glass = new T.MeshBasicMaterial({ fog: false })
  const bronze = new T.MeshLambertMaterial({ color: 0xb18250 })
  const beams = []
  const [sx, sy, sz] = lampSource
  for (const side of [-1, 1]) {
    const x = side * lampX
    rod(root, bronze, V(x, 0, lampZ), V(x, lampY, lampZ), 0.03, 0.022)
    const bank = group(root, x, lampY, lampZ)
    bank.rotation.order = 'YXZ'
    bank.rotation.y = -side * 1.32
    bank.rotation.x = 0.08
    box(bank, bronze, 0, -0.41, 0, 0.12, 0.18, 0.1)
    box(bank, bronze, 0, 0, 0, 0.64, 0.8, 0.075)
    box(bank, glass, 0, 0, 0.048, 0.59, 0.73, 0.03)
    for (const y of [-0.17, 0.17]) box(bank, 0x432b1f, side * 0.29, y, 0.085, 0.082, 0.061, 0.085)
    // Folded metal shade above the reflector, open towards midcourt.
    box(bank, bronze, 0, 0.415, 0.18, 0.68, 0.036, 0.465).rotation.x = 0.15
    box(bank, 0x714525, 0, 0.373, 0.402, 0.68, 0.044, 0.025)
    const beam = new T.SpotLight(0xffffff, 0, 12, 1.2, 0.78, 1.7)
    beam.position.set(side * sx, sy, sz)
    beam.target.position.set(-side * 0.9, 0, 0)
    root.add(beam, beam.target)
    beams.push(beam)
    // Place the glow just in front of the hood along the camera sight line.
    // Depth testing keeps foreground objects clear without a fullscreen bloom pass.
    const halo = new T.Sprite(glow)
    halo.position.set(side * (sx - 0.1), sy + 0.21, sz + 0.69)
    halo.scale.set(4.4, 4.4, 1)
    halo.renderOrder = 4
    root.add(halo)
  }
  return (period) => {
    const { lamp, watts } = lighting[period]
    glass.color.setHex([0xa29c90, 0xffc072, 0xffdc76][period])
    bronze.emissive.setHex([0, 0x563118, 0x704925][period])
    glow.visible = watts > 0
    glow.opacity = [0, 0.6, 1][period]
    for (const beam of beams) {
      beam.color.setHex(lamp)
      beam.intensity = watts
    }
  }
}

export function campusFixtures(root, flare) {
  const glass = new T.MeshBasicMaterial()
  // Warm light below the hall entrance canopy.
  const lobby = new T.PointLight(0xffab19, 0, 6, 1.85)
  lobby.position.set(0, 3.15, -11.16)
  root.add(lobby)
  box(root, glass, 0, 3.53, -11.15, 1.25, 0.045, 0.15)
  const porch = flare(root, 0, 3.38, -10.87, 0xffa319, 5)
  const sunset = flare(root, 6.6, 5.25, -10.1, 0xff9252, 16)
  return (period) => {
    const { lamp, watts } = lighting[period]
    glass.color.setHex(watts ? lamp : 0xaeb6b8)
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
