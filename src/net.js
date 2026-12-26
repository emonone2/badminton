import * as T from 'three'
import { graphic, shape } from './model.js'

// UVs run from the hem at ground level to the top tape. Only the
// upper part sags, leaving the hem level with the playing surface.
export function courtNet(root, width, sag = 0) {
  const map = graphic(1536, 384, (c, w, h) => {
    c.fillStyle = '#ffdb25b3'
    for (let i = 0; i < w; i += 8) c.fillRect(i, 0, 1.3, h)
    for (let i = 0; i < h; i += 8) c.fillRect(0, i, w, 1.3)
    c.fillStyle = '#ffe033ce'
    for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 2.2, h)
    for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 2.2)
    c.fillStyle = '#f6bf04'
    c.fillRect(0, 0, w, 15)
    c.fillRect(0, h - 8, w, 8)
    c.fillRect(0, 0, 7, h)
    c.fillRect(w - 7, 0, 7, h)
    c.fillStyle = '#ffeb42'
    c.fillRect(0, 0, w, 9)
    c.fillRect(0, h - 5, w, 5)
  })
  const geometry = new T.PlaneGeometry(width, 1.55, 72, 4)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      v = uv.getY(i)
    const dip = sag * (1 - ((2 * x) / width) ** 2) * (1 + 0.12 * Math.sin(11 * x))
    position.setY(i, v * (1.55 - dip))
    position.setZ(i, sag * 0.48 * Math.sin(9 * x + 2 * v))
  }
  const net = shape(
    root,
    geometry,
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    0,
    0,
    0,
  )
  net.renderOrder = 2
}
