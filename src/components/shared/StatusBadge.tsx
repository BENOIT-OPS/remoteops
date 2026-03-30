import type { EndpointStatus } from '@/types/session'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useRealtimePulse } from '@/hooks/use-realtime-pulse'

const LABELS: Record<EndpointStatus, string> = {
  online: 'En ligne',
  offline: 'Hors ligne',
  in_session: 'En session',
  pending: 'En attente',
}

/** Badge de statut + point pulsé pour les états « vivants ». */
export function StatusBadge({
  status,
  className,
}: {
  status: EndpointStatus
  className?: string
}) {
  const beat = useRealtimePulse()
  const isLive = status === 'online' || status === 'in_session'

  return (
    <Badge
      variant={
        status === 'online'
          ? 'success'
          : status === 'in_session'
            ? 'default'
            : status === 'pending'
              ? 'warning'
              : 'secondary'
      }
      className={cn('gap-1.5 font-normal tabular-nums', className)}
    >
      {isLive ? (
        <span
          className={cn(
            'size-1.5 rounded-full bg-current',
            beat % 2 === 0 && 'opacity-100',
            beat % 2 === 1 && 'opacity-60',
          )}
          aria-hidden
        />
      ) : null}
      {LABELS[status]}
    </Badge>
  )
}
