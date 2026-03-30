import { io, type Socket } from 'socket.io-client'
import { API_URL } from '@/lib/env'
import { getStoredToken } from '@/lib/api'

export type MachinesSocketPayload = {
  event?: string
  data: unknown[]
  payloadVersion?: number
  serverTime?: number
  reason?: string
}

export function createMachinesSocket(): Socket {
  const token = getStoredToken()
  if (!token) {
    throw new Error('Non authentifié')
  }
  return io(API_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    autoConnect: true,
  })
}
