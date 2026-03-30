import type { LogEntry } from '@/types/session'

/** Journal global (page Historique). */
export const MOCK_LOGS: LogEntry[] = [
  {
    id: 'l1',
    at: new Date(Date.now() - 3600_000).toISOString(),
    level: 'info',
    source: 'agent',
    message: 'Agent DESK-FIN-042: battement de cœur OK · latence 42 ms',
  },
  {
    id: 'l2',
    at: new Date(Date.now() - 3500_000).toISOString(),
    level: 'warn',
    source: 'session',
    message: 'Session fermée côté client — agent toujours joint (reconnexion auto)',
  },
  {
    id: 'l3',
    at: new Date(Date.now() - 3000_000).toISOString(),
    level: 'info',
    source: 'auth',
    message: 'Connexion console : tech@corp.local',
  },
  {
    id: 'l4',
    at: new Date(Date.now() - 2000_000).toISOString(),
    level: 'error',
    source: 'transfer',
    message: 'Échec transfert vers SRV-REPORT-01 (hors ligne)',
  },
]
