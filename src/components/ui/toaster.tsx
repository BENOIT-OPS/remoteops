import { X } from 'lucide-react'
import { useToastState } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

/** Zone fixe pour les toasts (coin inférieur droit). */
export function Toaster() {
  const { toasts, dismiss } = useToastState()

  if (toasts.length === 0) return null

  return (
    <div
      className="pointer-events-none fixed bottom-0 right-0 z-[100] flex max-h-screen w-full flex-col gap-2 p-4 sm:max-w-sm"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'pointer-events-auto relative flex flex-col gap-1 rounded-lg border border-border bg-card p-4 pr-10 shadow-lg animate-in slide-in-from-bottom-4 fade-in-0',
            t.variant === 'destructive' &&
              'border-destructive/50 bg-destructive/10',
            t.variant === 'success' && 'border-emerald-500/40 bg-emerald-950/40',
          )}
        >
          <p className="text-sm font-semibold">{t.title}</p>
          {t.description ? (
            <p className="text-xs text-muted-foreground">{t.description}</p>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1 h-7 w-7"
            onClick={() => dismiss(t.id)}
            aria-label="Fermer la notification"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
    </div>
  )
}
