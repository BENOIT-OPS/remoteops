import type { ReactNode } from 'react'

/** Hook de marque pour composants partagés (à étendre avec votre design system). */
export function RemoteOpsBrandMark({ label = 'RemoteOps' }: { label?: string }): ReactNode {
  return (
    <span className="ro-brand" data-remoteops-brand>
      {label}
    </span>
  )
}
