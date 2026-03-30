import { Wifi, WifiOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useRealtimePulse } from '@/hooks/use-realtime-pulse'

type Quality = 'excellent' | 'good' | 'degraded' | 'offline'

/** Pastille réseau / latence simulée pour l’UI technique. */
export function ConnectionIndicator({
  quality,
  label,
  className,
}: {
  quality: Quality
  label: string
  className?: string
}) {
  const beat = useRealtimePulse()
  const ok = quality !== 'offline'

  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1 text-xs',
        className,
      )}
      title={label}
    >
      {ok ? (
        <Wifi
          className={cn(
            'h-3.5 w-3.5 text-primary',
            quality === 'degraded' && 'text-amber-400',
            beat % 2 === 0 && 'opacity-100',
            beat % 2 === 1 && 'opacity-70',
          )}
          aria-hidden
        />
      ) : (
        <WifiOff className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
      )}
      <span className="text-muted-foreground">{label}</span>
    </div>
  )
}
