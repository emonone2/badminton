// The room accepts a racket index only. Each device and the server use
// the same trade-off between smash speed and the contact window.
export const rackets = [
  { power: 100, reach: 0, width: 1, thickness: 1 },
  { power: 90, reach: 0.1, width: 1.15, thickness: 0.86 },
  { power: 112, reach: -0.07, width: 0.92, thickness: 1.5 },
]
export const colorSlots = ['frame', 'shirt', 'trim', 'shorts']
export function cleanName(value) {
  if (typeof value !== 'string') return ''
  return Array.from(
    value
      .normalize('NFC')
      .replace(/[^\p{L}\p{N}\p{M} ._\-\u200c\u200d]/gu, '')
      .trim(),
  )
    .slice(0, 18)
    .join('')
}

export function equipment(input) {
  const result = {
    nickname: cleanName(input?.nickname),
    racket: Number.isInteger(input?.racket) && rackets[input.racket] ? input.racket : 0,
  }
  for (const slot of colorSlots) {
    const color = input?.[slot]
    if (Number.isInteger(color) && color >= 0 && color <= 0xffffff) result[slot] = color
  }
  return result
}
export function uniform(athlete, kit) {
  return {
    racket: 0,
    frame: athlete.number === 11 ? 0xff4733 : 0xffb237,
    shorts: 0x17213a,
    ...athlete,
    ...kit,
  }
}
