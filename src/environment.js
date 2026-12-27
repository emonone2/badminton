// Values are shared by the match setup, renderer and room protocol.
// Preserve wire IDs and saved preferences. Retired daylight (0) falls back to night.
export const periods = [
  { id: 1, icon: 'dusk' },
  { id: 2, icon: 'night' },
]
export const validPeriod = (value) => periods.some(({ id }) => id === value)
export const defaultPeriod = () => 2
export const zoomMin = 80,
  zoomMax = 160
export function cameraZoom(value) {
  return Number.isFinite(value) ? Math.round(Math.max(zoomMin, Math.min(value, zoomMax))) : 100
}

// Net appearance is local to each screen, even in a shared online room.
export const defaultNetColor = 0xffda25
export const netColor = (value) =>
  Number.isInteger(value) && value >= 0 && value <= 0xffffff ? value : defaultNetColor
