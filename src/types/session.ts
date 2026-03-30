/** Statut affiché pour un endpoint distant. */
export type EndpointStatus =
  | 'online'
  | 'offline'
  | 'in_session'
  | 'pending'

/** Rôle dans une session multi-techniciens. */
export type TechRole = 'principal' | 'co_tech'

export interface CoTechnician {
  id: string
  name: string
  email: string
  role: TechRole
  /** Indicateur temps réel simulé */
  isConnected: boolean
}

export interface EndpointRecord {
  id: string
  hostname: string
  displayName: string
  os: string
  osVersion: string
  /** Utilisateur Windows / session */
  loggedInUser: string
  status: EndpointStatus
  /** Propriétaire (identifiant utilisateur console). */
  ownerAgentId?: string
  /** ID stable de l’agent PC ayant joint la machine. */
  createdByAgentId?: string
  /** Dernière activité (ISO), aligné API. */
  lastSeen?: string
  lastSeenAt: string
  lastActivityLabel: string
  /** Agent reste enregistré — reconnexion après reboot si réseau OK */
  agentPersistent: boolean
  /** Session de prise en main active (peut être false alors que l’agent reste connecté à la console) */
  remoteControlActive: boolean
  /** Canal préféré pour reprise */
  reconnectChannel: 'always_on' | 'on_demand'
}

export interface ActivityEvent {
  id: string
  at: string
  label: string
  detail?: string
  type: 'info' | 'success' | 'warn' | 'error'
}

export interface LogEntry {
  id: string
  at: string
  level: 'info' | 'warn' | 'error'
  source: string
  message: string
}
