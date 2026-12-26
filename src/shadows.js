import * as T from 'three'
import { graphic, V, decal } from './model.js'
import { lampX, lampY, lampZ, lighting } from './lighting.js'

// Project the pose after the joint transforms, independently of the static
// depth map. One surface holds both athletes, their rackets and the shuttle.
export function shadows(scene) {
  const texture = graphic(512, 512, () => {})
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  texture.anisotropy = 1
  const width = 22
  const plane = decal(scene, texture, 0, 0.012, 0, width, width)
  plane.rotation.x = -Math.PI / 2
  plane.renderOrder = -2
  const target = texture.image.getContext('2d')
  const layer = document.createElement('canvas')
  layer.width = layer.height = 512
  const c = layer.getContext('2d')
  const scale = 512 / width
  c.setTransform(scale, 0, 0, scale, 256, 256)
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = c.fillStyle = '#11102a'
  const point = V()
  const spot = graphic(64, 64, (c) => {
    const gradient = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    gradient.addColorStop(0, '#140d1c')
    gradient.addColorStop(0.45, '#171120ae')
    gradient.addColorStop(1, '#18142f00')
    c.fillStyle = gradient
    c.fillRect(0, 0, 64, 64)
  }).image
  function contact(x, z, w, h, opacity) {
    target.globalAlpha = opacity
    target.drawImage(spot, 256 + (x - w) * scale, 256 + (z - h) * scale, 2 * w * scale, 2 * h * scale)
  }
  function silhouette(a, light, side, strength) {
    const [x, y, z] = light
    function project(joint, height = 0) {
      point.set(0, height, 0).applyMatrix4(joint.matrixWorld)
      if (!side) return [point.x - (x * point.y) / y, point.z - (z * point.y) / y]
      // The wide lamps create a softer shadow that dissipates at distance.
      const ratio = point.y / Math.max(y * 0.52, y - point.y)
      return [point.x + (point.x - side * x) * ratio, point.z + (point.z - z) * ratio]
    }
    function line(w, ...bones) {
      c.beginPath()
      c.lineWidth = w
      bones.forEach((bone, i) => c[i ? 'lineTo' : 'moveTo'](...project(bone)))
      c.stroke()
    }
    c.clearRect(-width / 2, -width / 2, width, width)
    line(0.254, a.arms[0].arm, a.hips, a.arms[1].arm)
    line(0.12, a.hips, a.head)
    c.beginPath()
    c.arc(...project(a.head), 0.121, 0, Math.PI * 2)
    c.fill()
    for (const { leg, knee, shoe } of a.legs) {
      line(0.164, leg, knee)
      line(0.112, knee, shoe)
      c.beginPath()
      c.ellipse(...project(shoe), 0.073, 0.133, 0, 0, Math.PI * 2)
      c.fill()
    }
    for (const { arm, elbow, hand } of a.arms) line(0.112, arm, elbow, hand)
    c.beginPath()
    c.moveTo(...project(a.bat))
    c.lineTo(...project(a.bat, 0.38))
    c.lineWidth = 0.031
    c.stroke()
    c.beginPath()
    c.ellipse(...project(a.bat, 0.53), 0.11, 0.151, 0, 0, Math.PI * 2)
    c.stroke()
    target.globalAlpha = strength * 0.68
    target.drawImage(layer, 0, 0)
    target.globalAlpha = strength * 0.21
    target.drawImage(layer, 1, 1)
    target.drawImage(layer, -1, -1)
  }
  const flood = [lampX, lampY, lampZ]
  const street = [3.56, 2.78, 0.35]
  return (players, shuttle, venue, period) => {
    target.clearRect(0, 0, 512, 512)
    for (const a of players) {
      const { x, z } = a.root.position
      const height = Math.max(0, a.hips.position.y - 0.88)
      contact(x, z, 0.52, 0.29, 0.34 / (1 + height * 5))
      for (const { shoe } of a.legs) {
        shoe.getWorldPosition(point)
        contact(
          point.x,
          point.z - 0.05 * Math.cos(a.root.rotation.y),
          0.164,
          0.235,
          0.69 / (1 + Math.max(0, point.y - 0.1) * 16),
        )
      }
      if (period !== 2) {
        silhouette(a, lighting[period].position, 0, period === 0 ? 0.36 : 0.33)
      } else {
        const lamp = venue === 3 ? flood : street
        for (const side of [-1, 1]) {
          const dx = x - side * lamp[0],
            dz = z - lamp[2]
          const opacity = 0.34 / (1 + 0.024 * (dx * dx + dz * dz))
          silhouette(a, lamp, side, opacity)
        }
      }
    }
    // The ground marker stays directly below the shuttle so height is readable.
    contact(shuttle.x, shuttle.z, 0.167, 0.133, 0.93 / (1 + shuttle.y * 0.37))
    texture.needsUpdate = true
  }
}
