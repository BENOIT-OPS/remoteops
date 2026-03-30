/** Types partagés API / agent / relay / clients UI. */

export type EndpointStatus =
  | 'online'
  | 'offline'
  | 'in_session'
  | 'pending'

export interface EndpointSummaryDto {
  id: string
  hostname: string
  displayName: string
  status: EndpointStatus
  os?: string
  lastSeenAt: string
}

export interface TechnicianProfileDto {
  id: string
  name: string
  email: string
  role: 'principal' | 'co_tech'
}
