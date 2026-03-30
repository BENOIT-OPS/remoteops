import type { EndpointStatus } from '@remoteops/shared-types'

/** Domaine du message WebSocket / future enveloppe binaire. */
export type ProtocolChannel = 'signaling' | 'agent' | 'technician'

export interface ProtocolEnvelope<T = unknown> {
  v: 1
  channel: ProtocolChannel
  type: string
  payload: T
  ts: number
}

export interface HeartbeatPayload {
  endpointId: string
  status: EndpointStatus
}

export const SIGNALING = {
  HELLO: 'signaling.hello',
  ICE_CANDIDATE: 'signaling.ice',
  SDP_OFFER: 'signaling.offer',
  SDP_ANSWER: 'signaling.answer',
} as const
