// Targets are in metres in the hitter's own view. Positive depth goes away
// from the camera. Only the rally turns these into world-space coordinates.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
export function targetFor(aim, servicePoints = null) {
  if (!Number.isFinite(aim?.x) || !Number.isFinite(aim.depth)) return null
  let x = clamp(aim.x, -2.54, 2.54)
  const serve = servicePoints !== null
  if (serve) {
    const side = servicePoints % 2 ? 1 : -1
    x = side * clamp(x * side, 0.09, 2.54)
  }
  return { x, depth: clamp(aim.depth, serve ? 2.06 : 0.56, 6.59) }
}

// Thumb travel is independent on each axis. A diagonal can reach both
// limits, including from the buttons close to the bottom or right bezel.
export function dragTarget(dx, dy, radius, servicePoints = null) {
  const across = clamp(dx / radius, -1, 1)
  const long = clamp(-dy / radius, -1, 1)
  if (servicePoints === null) return targetFor({ x: 2.54 * across, depth: 3.575 + 3.015 * long })
  const side = servicePoints % 2 ? 1 : -1
  return targetFor({ x: side * 1.315 + across * 1.225, depth: 4.325 + long * 2.265 }, servicePoints)
}

// Keep the feel of each stroke. A longer diagonal needs more flight time
// to avoid a free increase in launch speed. The flight solver adds loft
// for short targets that would otherwise clip the tape.
export function aimedTime(shot, range, duration) {
  if (shot === 'serve') return 0.7 + 0.122 * range
  if (shot === 'smash') return duration * clamp(range / 8, 0.53, 1.42)
  if (shot === 'drop') return 0.64 + 0.082 * range
  if (shot === 'dive') return 1.04 + 0.085 * range
  return 1.19 + 0.064 * range
}
