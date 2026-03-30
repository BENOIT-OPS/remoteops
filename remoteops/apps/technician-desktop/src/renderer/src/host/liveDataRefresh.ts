import { findDefinitionByPath } from './sessionGroups'
import type { HostPanelState, MachineRow, WsMachinesPayload } from './types'

/** Empreinte de ligne (équivalent léger de LastAlteredVersion). */
export function machineRowFingerprint(m: MachineRow): string {
  return [m.status, m.lastSeenAt ?? '', m.osVersion ?? '', m.accessMode].join(
    '|',
  )
}

function structuralListChange(before: MachineRow[], after: MachineRow[]): boolean {
  if (before.length !== after.length) return true
  const ids = new Set(after.map((x) => x.id))
  for (const x of before) if (!ids.has(x.id)) return true
  return false
}

function anyRowAltered(before: MachineRow[], after: MachineRow[]): boolean {
  const map = new Map(before.map((m) => [m.id, m] as const))
  for (const n of after) {
    const o = map.get(n.id)
    if (!o) return true
    if (machineRowFingerprint(o) !== machineRowFingerprint(n)) return true
  }
  return false
}

export type LiveDataEventArgs = {
  payload: WsMachinesPayload
}

/**
 * Fusion des données live : même logique que « onLiveDataRefreshed » —
 * détermine stratégie rebuild vs patch et propage les drapeaux dirty.
 */
export function onLiveDataRefreshed(
  prev: HostPanelState,
  args: LiveDataEventArgs,
): HostPanelState {
  const { payload } = args
  const incoming = payload.data

  const structural = structuralListChange(prev.allSessions, incoming)
  const altered = anyRowAltered(prev.allSessions, incoming)
  const versionAdvanced = payload.payloadVersion > prev.liveRequestVersion
  const isInitial = payload.event === 'machines:initial'

  let strategy: HostPanelState['lastRefreshStrategy'] = 'none'
  if (isInitial || structural) strategy = 'rebuild'
  else if (versionAdvanced && altered) strategy = 'patch'
  else if (versionAdvanced) strategy = 'patch'

  const groupDef = findDefinitionByPath(prev.groupPath)
  const filterFn = groupDef?.filter ?? (() => true)
  const groupListDirty =
    structural || altered || isInitial || versionAdvanced

  const next: HostPanelState = {
    ...prev,
    allSessions: incoming,
    lastPayloadVersion: payload.payloadVersion,
    serverTime: payload.serverTime ?? prev.serverTime,
    liveRequestVersion: Math.max(prev.liveRequestVersion, payload.payloadVersion),
    lastRefreshStrategy: strategy,
    dirty: {
      SessionGroupList: groupListDirty,
      SessionList: versionAdvanced || isInitial,
      SessionDetails:
        (versionAdvanced || isInitial) && prev.selectedSessionId !== null,
    },
  }

  if (prev.selectedSessionId) {
    const still = incoming.some((m) => m.id === prev.selectedSessionId)
    if (!still) next.selectedSessionId = null
  }

  const checked = new Set(prev.checkedIds)
  for (const id of [...checked]) {
    if (!incoming.some((m) => m.id === id)) checked.delete(id)
  }
  next.checkedIds = [...checked]

  return next
}

export function setLoadingComplete(
  state: HostPanelState,
  level: keyof HostPanelState['dirty'],
): HostPanelState {
  return {
    ...state,
    dirty: { ...state.dirty, [level]: false },
  }
}
