import Peer from 'peerjs'
import { runRooms } from './rooms.js'

// Match traffic uses a reliable WebRTC data channel. The signalling service
// only introduces peers. The creator runs the same room engine as Node.
const prefix = 'emonone2-badminton-v1-'
const random = () => crypto.getRandomValues(new Uint32Array(1))[0]
const token = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) => n.toString(16).padStart(2, '0')).join('')

function hostRoom(code) {
  const events = {}
  const clients = new Set()
  runRooms({ clients, on: (name, fn) => (events[name] = fn) }, () => code, token)
  function attach(send, disconnect, local = false) {
    const handlers = {}
    const socket = {
      readyState: 1,
      send,
      on: (name, fn) => (handlers[name] = fn),
      ping: () => handlers.pong(),
      close() {
        if (!clients.delete(socket)) return
        socket.readyState = 3
        handlers.close()
        disconnect()
      },
      terminate() {
        socket.close()
      },
    }
    clients.add(socket)
    events.connection(socket)
    return {
      close: () => socket.close(),
      receive(data) {
        if (!clients.has(socket)) return
        if (typeof data !== 'string' || data.length > 1024) return socket.close()
        if (!local) {
          let message
          try {
            message = JSON.parse(data)
          } catch {
            return socket.close()
          }
          // A remote guest cannot create another room inside the host.
          if (!message || ['create', 'quick'].includes(message.type)) return socket.close()
        }
        handlers.message(data, false)
      },
    }
  }
  return {
    attach,
    clients,
    stop() {
      events.close()
      for (const socket of clients) socket.close()
    },
  }
}

export function friendSocket(options) {
  const host = options.type === 'create'
  const code = host ? 100000 + (random() % 900000) : Number(options.code.slice(-6))
  const id = prefix + code
  const peer = new Peer(host ? id : prefix + token(), { debug: 0 })
  let room, channel, local, timeout
  const socket = {
    readyState: 0,
    send(data) {
      if (local) local.receive(data)
      else if (channel?.open) channel.send(data)
    },
    close() {
      if (socket.readyState === 3) return
      socket.readyState = 3
      clearTimeout(timeout)
      room?.stop()
      peer.destroy()
      queueMicrotask(() => socket.onclose?.())
    },
  }
  function open() {
    if (socket.readyState !== 0) return
    socket.readyState = 1
    socket.onopen()
  }
  function deliver(data) {
    if (typeof data !== 'string' || data.length > 32768) return socket.close()
    // A remote host is untrusted. The game protocol has no HTML or free
    // text fields, even in the score and room updates shown by the HUD.
    if (!host) {
      try {
        const packet = JSON.parse(data, (key, value) => {
          if (key === '__proto__' || (typeof value === 'string' && /[<>]/.test(value))) throw new Error()
          return value
        })
        if (
          packet.type === 'room' &&
          (packet.code !== options.code ||
            packet.seat !== 1 ||
            !Array.isArray(packet.seats) ||
            packet.seats.length !== 2)
        )
          return socket.close()
      } catch {
        return socket.close()
      }
    }
    queueMicrotask(() => {
      if (socket.readyState !== 1) return
      try {
        socket.onmessage({ data })
      } catch {
        socket.close()
      }
    })
  }
  peer.on('error', (error) => {
    if (host && room && ['peer-unavailable', 'webrtc', 'network'].includes(error.type)) return
    socket.close()
  })
  peer.on('disconnected', () => {
    if (!peer.destroyed && socket.readyState === 1)
      timeout = setTimeout(() => {
        if (!peer.destroyed && peer.disconnected) peer.reconnect()
      }, 1200)
  })
  peer.on('connection', (conn) => {
    if (!host || !room || room.clients.size >= 2) {
      conn.close()
      return
    }
    conn.on('open', () => {
      if (room.clients.size >= 2 || socket.readyState !== 1) return conn.close()
      const guest = room.attach(
        (data) => {
          if (conn.open) conn.send(data)
        },
        () => conn.close(),
      )
      conn.on('data', guest.receive)
      conn.on('close', guest.close)
      conn.on('error', guest.close)
    })
  })
  peer.on('open', () => {
    if (socket.readyState !== 0) return
    if (host) {
      room = hostRoom(code)
      local = room.attach(deliver, () => queueMicrotask(socket.close), true)
      open()
    } else {
      channel = peer.connect(id, { reliable: true, serialization: 'json' })
      channel.on('open', open)
      channel.on('data', deliver)
      channel.on('close', socket.close)
      channel.on('error', socket.close)
    }
  })
  return socket
}
