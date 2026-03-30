import { WebSocketServer } from 'ws'
import type { ProtocolEnvelope } from '@remoteops/protocol'

const PORT = Number(process.env.RELAY_PORT ?? 8090)

const wss = new WebSocketServer({ port: PORT })

wss.on('listening', () => {
  console.log(`[relay-server] WebSocket signaling on ws://localhost:${PORT}`)
})

wss.on('connection', (socket) => {
  socket.on('message', (raw) => {
    try {
      const msg = JSON.parse(String(raw)) as ProtocolEnvelope
      if (msg.v !== 1) return
      // Maillage minimal : broadcast aux autres pairs (à remplacer par rooms / sessions).
      for (const client of wss.clients) {
        if (client !== socket && client.readyState === 1) {
          client.send(JSON.stringify(msg))
        }
      }
    } catch {
      /* ignore invalid frames */
    }
  })
})
