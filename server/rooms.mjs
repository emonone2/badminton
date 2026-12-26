import { randomBytes, randomInt } from 'node:crypto'
import { WebSocketServer } from 'ws'
import { runRooms } from '../src/rooms.js'

export function attachRooms(server) {
  const wss = new WebSocketServer({ server, path: '/play', maxPayload: 1024, perMessageDeflate: false })
  return runRooms(wss, () => randomInt(100000, 1000000), () => randomBytes(24).toString('hex'))
}
