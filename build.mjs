import { deflateRawSync } from 'node:zlib'
import { wordmark } from './src/menu-art.js'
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
    const src = readFileSync(path + '/files/' + face + '-' + range + '-' + weight + '-normal.woff2').toString(
      'base64',
    )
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
  loader: { '.mp3': 'binary' },
  plugins: [
    {
      name: 'compress-rigs',
      setup(builder) {
        builder.onLoad({ filter: /\.glb$/ }, ({ path }) => ({
          contents: deflateRawSync(readFileSync(path), { level: 9 }),
          loader: 'binary',
        }))
      },
    },
  ],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2020',
  legalComments: 'inline',
})
const html =
  read('src/index.html')
    .replace('/*styles*/', () => read('src/style.css') + fonts)
    .replace('<!--court-->', () => read('src/opening.svg'))
    .replace('<!--brand-->', () => read('src/brand.svg').replace('<svg ', '<svg class="launch-icon" '))
    .replace('<!--title-->', () => wordmark.replace('<svg ', '<svg class="launch-title" '))
    .replace('<!--trails-->', () =>
      Array.from(
        { length: 14 },
        (_, i) =>
          '<i style="--offset:' + (i - 6.5) * 5.7 + 'vmin;--delay:' + -((i * 19) % 15) / 15 + 's"></i>',
      ).join(''),
    )
    .replace('/*game*/', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script')) +
  '\n<!--\n' +
  licenses.replaceAll('--', '—') +
  '\n-->'
mkdirSync('dist', { recursive: true })
writeFileSync('dist/index.html', html)
// The Pages branch serves the identical standalone entry from its root.
writeFileSync('index.html', html)
console.log('Built standalone game (' + Math.round(Buffer.byteLength(html) / 1024) + ' KB)')
