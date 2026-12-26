import { build } from 'esbuild'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
let fonts = '',
  licenses = read('node_modules/three/LICENSE') + '\n' + read('node_modules/peerjs/LICENSE')
for (const [face, range, weights] of [
  ['baloo-2', 'latin', [600, 800]],
  ['hind-siliguri', 'bengali', [500, 700]],
]) {
  const path = 'node_modules/@fontsource/' + face
  licenses += '\n' + read(path + '/LICENSE')
  for (const weight of weights) {
    const src = readFileSync(
      path + '/files/' + face + '-' + range + '-' + weight + '-normal.woff2',
    ).toString('base64')
    fonts +=
      '@font-face{font-family:Game;src:url(data:font/woff2;base64,' +
      src +
      ') format("woff2");font-weight:' +
      weight +
      ';}'
  }
}
const js = await build({
  entryPoints: ['src/main.js'],
  loader: { '.mp3': 'binary', '.glb': 'binary' },
  bundle: true,
  minify: true,
  write: false,
  target: 'es2020',
  legalComments: 'inline',
})
const html =
  read('src/index.html')
    .replace('/*styles*/', () => fonts + read('src/style.css'))
    .replace('/*game*/', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script')) +
  '\n<!--\n' +
  licenses.replaceAll('--', '—') +
  '\n-->'
mkdirSync('dist', { recursive: true })
writeFileSync('dist/index.html', html)
// The Pages branch serves the identical standalone entry from its root.
writeFileSync('index.html', html)
console.log('Built standalone game (' + Math.round(Buffer.byteLength(html) / 1024) + ' KB)')
