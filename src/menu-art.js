// A compact, slanted wordmark that stays sharp at any screen density.
const letters = {
  B: 'M0 0H15L18 3V10L15 12L18 14V21L15 24H0ZM6 5V10H12V5ZM6 14V19H12V14Z',
  A: 'M0 24L5 0H16L21 24H14.5L13.7 19H7.3L6.5 24ZM8 14H13L11.5 5H9.5Z',
  D: 'M0 0H14L18 4V20L14 24H0ZM6 5V19H12V5Z',
  M: 'M0 24V0H8L11 10L14 0H22V24H16V10L12.5 21H9.5L6 10V24Z',
  I: 'M0 0H6V24H0Z',
  N: 'M0 24V0H6L13 13V0H19V24H13L6 11V24Z',
  T: 'M0 0H18V5H12V24H6V5H0Z',
  O: 'M0 4L4 0H15L19 4V20L15 24H4L0 20ZM6 5V19H13V5Z',
}
export const wordmark = `<svg viewBox="0 0 224 40" aria-hidden="true">
<g fill="#ffca54"><path d="M1 19L25 9L30 17L8 35L13 24L26 15L8 23Z"/>
<path d="M0 29L10 25L7 30Z M7 12L22 8L13 13Z M27 8L30 6A5 5 0 0 1 36 14L32 16Z"/></g>
<g fill="currentColor" fill-rule="evenodd" transform="translate(47 8) skewX(-12)">
${[...'BADMINTON'].map((k, i) => `<path transform="translate(${[0, 19, 42, 62, 86, 94, 115, 135, 156][i]})" d="${letters[k]}"/>`).join('')}</g></svg>`

const cup = `<g transform="rotate(10 50 50)">
<path d="M26 25H10Q12 53 36 54M74 25H90Q88 53 64 54" fill="none" stroke="#c06a15" stroke-width="7"/>
<path d="M26 23H10Q12 51 36 52M74 23H90Q88 51 64 52" fill="none" stroke="#ffe698" stroke-width="4"/>
<path d="M24 17H76Q75 54 57 62L55 73L69 80H31L45 73L43 62Q25 54 24 17" fill="url(#gold)"/>
<path d="M25 18Q28 58 53 61L44 64Q25 57 24 18" fill="#963709" opacity=".6"/>
<path d="M28 23Q29 42 37 48L34 23" fill="#fff6af"/>
<path d="M50 28L54 36L63 37L56 43L58 52L50 47L42 52L44 43L37 37L46 36Z" fill="#b96110" stroke="#fff1a5"/>
<rect x="21" y="14" width="58" height="7" rx="3" fill="url(#gold)" stroke="#fff4bb"/>
<path d="M31 78H69L73 89H27Z" fill="#18263d" stroke="#ffcf65" stroke-width="2"/>
<path d="M39 81H61V86H39Z" fill="url(#gold)"/></g>`
const bolt = `<path d="M50 10H83L55 40H78L18 94L39 54H19Z" fill="#086486" stroke="#084666" stroke-width="4"/>
<path d="M47 6H80L52 36H75L15 90L36 50H16Z" fill="#47e5fc" stroke="#ecffff" stroke-width="2"/>
<path d="M47 6H80L16 50Z M52 36H75L15 90Z" fill="#d1ffff"/>`
const feather = `<g transform="rotate(39 50 50)">
<path d="M35 65L16 13Q22 4 31 12L40 63L35 10Q42 4 48 10L49 63H51L52 10Q58 4 65 10L60 63L69 12Q78 4 84 13L65 65Z" fill="#fffced"/>
<path d="M22 30L78 30L75 36H25Z M34 57H66V64H34Z" fill="#b6e0f3"/>
<path d="M34 64H66V73H34Z" fill="url(#gold)"/>
<path d="M34 73H66Q66 92 50 92T34 73" fill="#fff5d6"/>
<path d="M34 73H41Q41 89 54 91Q34 95 34 73" fill="#b2c8d3"/></g>`

export const modeArt = (mode) => `<svg viewBox="0 0 100 100" aria-hidden="true">
<defs><linearGradient id="gold"><stop stop-color="#d1690d"/><stop offset=".23" stop-color="#ffbd2c"/><stop offset=".46" stop-color="#fff7b2"/><stop offset=".68" stop-color="#f4a017"/><stop offset=".84" stop-color="#c06207"/><stop offset="1" stop-color="#ffe47c"/></linearGradient></defs>
${[cup, bolt, feather][mode]}
<path d="M17 9L19 15L25 17L19 19L17 25L15 19L9 17L15 15Z M81 54L83 62L91 64L83 66L81 74L79 66L71 64L79 62Z" fill="#fffbd0"/></svg>`
