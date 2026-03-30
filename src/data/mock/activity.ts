import type { ActivityEvent } from '@/types/session'

/** Timeline d’activité pour la fiche session. */
export function getActivityForEndpoint(endpointId: string): ActivityEvent[] {
  const base = [
    {
      id: `${endpointId}-a1`,
      at: new Date(Date.now() - 120_000).toISOString(),
      label: 'Session ouverte',
      detail: 'Authentification à deux facteurs validée',
      type: 'success' as const,
    },
    {
      id: `${endpointId}-a2`,
      at: new Date(Date.now() - 90_000).toISOString(),
      label: 'Transfert de fichier',
      detail: 'hotfix-v3.msi → C:\\Temp',
      type: 'info' as const,
    },
    {
      id: `${endpointId}-a3`,
      at: new Date(Date.now() - 40_000).toISOString(),
      label: 'Commande à distance',
      detail: 'ipconfig /all',
      type: 'info' as const,
    },
    {
      id: `${endpointId}-a4`,
      at: new Date(Date.now() - 10_000).toISOString(),
      label: 'Co-technicien ajouté',
      detail: 'Marie L. — droits co-pilote',
      type: 'warn' as const,
    },
  ]
  return base
}
