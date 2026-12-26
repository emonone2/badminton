import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The chair faces local -Z, like the spectator. Build a single indexed
// geometry shared by the empty and occupied seats around all four courts.
export function chairGeometry() {
  const parts = []
  function slat(x, y, z, w, h, d, pitch = 0, roll = 0) {
    parts.push(new T.BoxGeometry(w, h, d).rotateX(pitch).rotateZ(roll).translate(x, y, z))
  }
  slat(0, 0.418, 0, 0.492, 0.045, 0.455)
  slat(0, 0.388, -0.213, 0.49, 0.055, 0.034)
  for (const side of [-1, 1]) {
    for (const end of [-1, 1])
      slat(side * 0.214, 0.2, end * 0.194, 0.046, 0.407, 0.045, -end * 0.104, side * 0.088)
    slat(side * 0.214, 0.355, 0, 0.043, 0.078, 0.398)
    slat(side * 0.221, 0.646, 0.242, 0.047, 0.481, 0.049, 0.14)
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * 0.057
    slat(x, 0.66, 0.266 - x * x * 0.67, 0.033, 0.389, 0.03, 0.15)
  }
  slat(0, 0.846, 0.274, 0.483, 0.089, 0.049, 0.14)
  slat(0, 0.48, 0.223, 0.471, 0.055, 0.041, 0.14)
  const geo = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return geo
}
