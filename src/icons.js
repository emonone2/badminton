const glyphs = {
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.6"/>',
  friends:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 6 0 0 1 14 0M16 5a3 3 0 0 1 0 6M17 14q5 1 5 6"/>',
  dusk: '<path d="M7 15a5 5 0 0 1 10 0M2 15h20M5 19h14M12 4v2M4 8l1.5 1.5M20 8l-1.5 1.5"/>',
  night: '<path d="M20.5 14A9 9 0 0 1 10 3a9.1 9.1 0 1 0 10.5 11zM17 3v5m-2.5-2.5h5"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M3 21c0-9 18-9 18 0"/>',
  settings:
    '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/>' +
    Array.from(
      { length: 8 },
      (_, i) => '<path d="M12 2v3" transform="rotate(' + i * 45 + ' 12 12)"/>',
    ).join(''),
  left: '<path d="M14 6l-6 6 6 6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  right: '<path d="M10 6l6 6-6 6"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  pause: '<path stroke-width="3" d="M8 5v14m8-14v14"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>',
  cup: '<path d="M6 3h12v5c0 10-12 10-12 0zM6 5H2q0 7 6 7m10-7h4q0 7-6 7M12 16v4M7 21h10"/>',
  play: '<path fill="currentColor" d="M6 4l13 8-13 8z"/>',
  back: '<path d="M10 5l-7 7 7 7M3 12h18"/>',
  edit: '<path d="M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4"/>',
  check: '<path d="M3 12l6 6L21 5"/>',
  key: '<rect x="1" y="5" width="22" height="14" rx="3"/><path d="M7 15h10M5 9h1m3 0h1m3 0h1m3 0h1"/>',
}
export const icon = (key) =>
  '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
  glyphs[key] +
  '</svg>'
const shuttle = (x, y, rot, scale) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})" stroke-width="1.7" fill="#fff8de"><path d="M-6 0l-11-18q-2-6 4-5 0-6 6-4 3-8 7-3 5-5 8 3 6-2 6 4 5-1 3 5L6 0Z"/><path d="M-13-23l10 20m-4-24L-1-3M0-30V-3M8-27L2-3m12-20L4-3M-11-11Q0-16 11-11" stroke-width="1.1" fill="none"/><rect x="-6" y="-5" width="12" height="13" rx="5" fill="#ffcf9f"/><path d="M-7-4H7" stroke-width="4"/><path d="M-6-5H6" stroke="#fff" stroke-width="1"/></g>`
function net(x, y, w, h, skew) {
  let lines = ''
  for (let i = 1; i < 9; i++) lines += '<path d="M' + (w * i) / 9 + ' 2v' + h + '"/>'
  for (let i = 1; i < 5; i++) lines += '<path d="M0 ' + (h * i) / 5 + 'h' + w + '"/>'
  return `<g transform="translate(${x} ${y}) skewY(${skew})"><rect width="${w}" height="${h}" fill="#22254155" stroke-width="3"/><g stroke="#fff2d6" stroke-width="1.2">${lines}</g><path d="M0 0h${w}" stroke-width="3" stroke="#fff"/><path d="M0 -2v${h + 10}M${w} -2v${h + 10}" stroke-width="6"/><path d="M0 -2v${h + 10}M${w} -2v${h + 10}" stroke-width="3" stroke="#fff1d9"/></g>`
}
function racket(x, y, angle, scale) {
  let lines = ''
  for (let i = -9; i <= 9; i += 3) {
    let a = Math.sqrt(110 - i * i) * 1.32,
      b = Math.sqrt(112 - i * i)
    lines += '<path d="M' + i + ' ' + -a + 'v' + a * 2 + 'M' + -b + ' ' + i * 1.32 + 'h' + 2 * b + '"/>'
  }
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})"><path d="M0 13V47" stroke="#fff" stroke-width="8"/><path d="M0 13V47" stroke-width="4"/><ellipse rx="12" ry="16" fill="#fff5ddc9" stroke="#fff" stroke-width="6"/><ellipse rx="12" ry="16" fill="none" stroke-width="2.7"/><g stroke-width=".6">${lines}</g><path d="M0 36V49" stroke-width="6"/></g>`
}
const dive = `<g stroke-width="1.6" fill="#fff9dc"><path d="M40 57l-18-1-8-7-4 5 12 10 19-1"/><path d="M43 61L25 68l-14-2 2-6 12 2 12-9" fill="#fbf2d5"/><path fill="#263357" d="M13 60L9 58 4 68l3 2 6-5m3-16-3-3-8 5 1 3 8-1"/><path fill="#ff9129" d="M36 54l18-6 9 7-22 10z"/><path fill="#ffb481" d="M54 48q-4-13 5-15l7 5-2 12-5 3zM52 59l6 9 13 1-1 4-15-1-9-11"/><path d="M52 44q-4-14 8-12l7-1q2 7-4 8l-7-1-1 6" fill="#263357"/><path fill="#ffc48d" d="M60 53l13 3 5-5 2 4-5 6-18-2"/></g>`
// A leaping player, facing right, with the racket at full extension.
const jump = `<g fill="none" stroke="#fff6d8" stroke-width="3.8">
  <path d="M13 49l8-9 8 9m-16 11 8-9 8 9" />
  <path d="M30 75l-3 8m9-13-2 10" stroke-width="2.6"/>
</g>
<g stroke-width="2.2" fill="#ffbf86">
  <path d="M44 56L29 68l-13-4-2 6 17 6 19-10z"/>
  <path d="M46 60l19-8 6 3 5 20-7 2-6-15-15 10z"/>
  <path fill="#fffbed" d="M18 64l-6-2-4 11 4 2 5-5zm50 10 8-2 9 6-1 3-15-1z"/>
  <path fill="#173e71" d="M38 54l17-2 7 11-12 8-4-5-8 5-7-8z"/>
  <path d="M42 37L29 28l-4-7-4 2 3 10 15 13zM51 38l9-6 5-12 5 2-3 14-11 10z"/>
  <path fill="#ff732e" d="M38 35l6 2 7-3 7 8-4 6 3 9-20 3 2-10-5-8z"/>
  <path d="M40 40l2 16m4-15 6 12" stroke="#ffd842" fill="none" stroke-width="3"/>
  <path d="M41 31q-6-15 6-15l6 4 2 10-5 4-1 4-7-1z"/>
  <path fill="#18294e" d="M40 31l-4-8q-1-8 10-9l9 2q1 7-10 7l-1 5-3-2z"/>
</g>
${racket(76, 17, 30, 0.52)}`
const art = {
  jump,
  clear:
    '<path stroke-dasharray="3 4" fill="none" stroke-width="2" d="M15 81Q24 2 67 25"/>' +
    net(32, 54, 34, 16, 7) +
    shuttle(78, 37, -37, 0.75),
  drop:
    '<path stroke-dasharray="3 4" fill="none" stroke-width="2" d="M17 58Q19 6 58 25"/>' +
    net(19, 51, 62, 25, -10) +
    shuttle(69, 41, -32, 0.96),
  smash:
    '<path stroke="#fff6d9" fill="none" stroke-width="2" d="M60 19q21 12 21 43M64 28q12 10 12 30M62 35q7 5 8 17"/><path d="M31 62l13-10m-9 14 15-11M38 70l12-10" stroke-width="1.5"/>' +
    racket(43, 34, -45, 1.11) +
    shuttle(21, 78, 46, 0.89),
  dive: dive + racket(84, 38, 30, 0.53),
}
export const shots = ['clear', 'drop', 'smash', 'dive']
export const artButton = (id) =>
  `<span class="disc ${id}"><svg viewBox="0 0 100 100" aria-hidden="true" stroke="#202038" stroke-linecap="round" stroke-linejoin="round">${art[id]}</svg></span>`
