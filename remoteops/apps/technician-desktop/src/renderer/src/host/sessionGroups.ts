import type { MachineRow, SessionGroupDefinition } from './types'

/** Arborescence fixe de groupes (équivalent « SessionGroupPath » sans serveur de groupes). */
export const SESSION_GROUP_DEFINITIONS: SessionGroupDefinition[] = [
  { path: ['Toutes les machines'], filter: () => true },
  { path: ['Par statut', 'En ligne'], filter: (m) => m.status === 'online' },
  { path: ['Par statut', 'Hors ligne'], filter: (m) => m.status === 'offline' },
  {
    path: ['Par mode', 'Accès non assisté'],
    filter: (m) => m.accessMode === 'unattended_allowed',
  },
  { path: ['Par mode', 'À la demande'], filter: (m) => m.accessMode === 'on_demand' },
]

export function pathKey(path: string[]): string {
  return path.join('\x1f')
}

export function definitionsForLevel(
  parentPath: string[],
): SessionGroupDefinition[] {
  const pl = parentPath.length
  return SESSION_GROUP_DEFINITIONS.filter((d) => {
    if (pl === 0) return d.path.length === 1
    if (d.path.length !== pl + 1) return false
    return parentPath.every((seg, i) => d.path[i] === seg)
  })
}

export function findDefinitionByPath(
  path: string[],
): SessionGroupDefinition | undefined {
  return SESSION_GROUP_DEFINITIONS.find((d) => pathKey(d.path) === pathKey(path))
}

export function countForDefinition(
  sessions: MachineRow[],
  def: SessionGroupDefinition,
): number {
  return sessions.filter(def.filter).length
}
