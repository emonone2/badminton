import { attachRooms } from './server/rooms.mjs'
import http from 'node:http'
import { readFile } from 'node:fs/promises'
const port = Number(process.env.PORT || 3000)
const server = http
  .createServer(async (req, res) => {
    if (req.url === '/health') return res.writeHead(200).end('ok')
    if (!['/', '/index.html'].includes(req.url.split('?')[0])) return res.writeHead(404).end()
    try {
      const html = await readFile(new URL('./dist/index.html', import.meta.url))
      res
        .writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
        .end(html)
    } catch {
      res.writeHead(503).end('Run npm run build first')
    }
  })
  .listen(port, '0.0.0.0', () => console.log('BADMINTON on port ' + port))
attachRooms(server)
