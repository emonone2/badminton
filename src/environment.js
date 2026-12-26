// Values are shared by the match setup, renderer and room protocol.
export const periods = ['day', 'dusk', 'night']
export const validPeriod = (value) => Number.isInteger(value) && value >= 0 && value < periods.length
export const defaultPeriod = (arena) => (arena === 3 ? 0 : 2)
export const zoomMin = 80,
  zoomMax = 160
export function cameraZoom(value) {
  return Number.isFinite(value) ? Math.round(Math.max(zoomMin, Math.min(value, zoomMax))) : 100
}
