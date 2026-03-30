/** Ligne machine = « session invitée » côté produit (données API). */
export type MachineRow = {
  id: string
  hostname: string
  osVersion: string | null
  status: 'online' | 'offline'
  lastSeenAt: string | null
  accessMode: string
}

/** Niveaux de chargement type panneau hôte (liste groupes / table / détail). */
export type DirtyLevel = 'SessionGroupList' | 'SessionList' | 'SessionDetails'

export const DIRTY_LEVELS: Record<DirtyLevel, DirtyLevel> = {
  SessionGroupList: 'SessionGroupList',
  SessionList: 'SessionList',
  SessionDetails: 'SessionDetails',
}

export type DetailTab = 'overview' | 'activity' | 'notes'

/** Définition d’un nœud de groupe (chemin hiérarchique + filtre). */
export type SessionGroupDefinition = {
  /** Chemin affiché, ex: ['Par statut', 'En ligne'] */
  path: string[]
  /** Filtre sur la liste brute serveur */
  filter: (m: MachineRow) => boolean
}

export type WsMachinesPayload = {
  event: 'machines:initial' | 'machines:update'
  data: MachineRow[]
  payloadVersion: number
  serverTime?: number
}

export type HostPanelState = {
  allSessions: MachineRow[]
  lastPayloadVersion: number
  serverTime: number | null
  /** Requête live Data — pour décider rebuild vs refresh (comme requestVersion). */
  liveRequestVersion: number
  groupPath: string[]
  filterText: string
  selectedSessionId: string | null
  checkedIds: string[]
  activeTab: DetailTab
  dirty: Record<DirtyLevel, boolean>
  /** Dernière stratégie appliquée (debug / UX). */
  lastRefreshStrategy: 'rebuild' | 'patch' | 'none'
}
