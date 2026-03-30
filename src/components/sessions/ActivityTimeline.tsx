import type { ActivityEvent } from '@/types/session'
import { cn } from '@/lib/utils'

const dot: Record<ActivityEvent['type'], string> = {
  info: 'bg-primary',
  success: 'bg-emerald-500',
  warn: 'bg-amber-400',
  error: 'bg-destructive',
}

/** Timeline verticale d’événements. */
export function ActivityTimeline({ items }: { items: ActivityEvent[] }) {
  return (
    <ol className="relative space-y-4 border-l border-border pl-4">
      {items.map((ev) => (
        <li key={ev.id} className="relative">
          <span
            className={cn(
              'absolute -left-[21px] top-1.5 size-2.5 rounded-full ring-4 ring-background',
              dot[ev.type],
            )}
          />
          <p className="text-sm font-medium">{ev.label}</p>
          {ev.detail ? (
            <p className="text-xs text-muted-foreground">{ev.detail}</p>
          ) : null}
          <time
            className="mt-0.5 block text-[10px] uppercase tracking-wide text-muted-foreground"
            dateTime={ev.at}
          >
            {new Date(ev.at).toLocaleString('fr-FR')}
          </time>
        </li>
      ))}
    </ol>
  )
}
