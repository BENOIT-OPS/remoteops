import { Cpu, HardDrive, Monitor, Wifi } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface SessionPreviewProps {
  hostname: string
  user: string
  /** Écran « noir » côté client (simulation admin principal). */
  clientBlanked: boolean
  resolution?: string
}

/** Zone type aperçu bureau distant (placeholder graphique). */
export function SessionPreview({
  hostname,
  user,
  clientBlanked,
  resolution = '1920 × 1080',
}: SessionPreviewProps) {
  return (
    <Card
      className={cn(
        'relative flex aspect-video w-full flex-col overflow-hidden border-muted bg-gradient-to-br from-muted/40 to-card',
        clientBlanked && 'bg-black',
      )}
    >
      {!clientBlanked ? (
        <>
          <div className="absolute inset-0 opacity-30">
            <div
              className="h-full w-full"
              style={{
                backgroundImage: `
                  linear-gradient(rgba(0,255,200,0.04) 1px, transparent 1px),
                  linear-gradient(90deg, rgba(0,255,200,0.04) 1px, transparent 1px)
                `,
                backgroundSize: '24px 24px',
              }}
            />
          </div>
          <div className="relative z-[1] m-4 flex flex-1 flex-col justify-between rounded-lg border border-white/10 bg-background/75 p-4 text-sm shadow-sm backdrop-blur-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Aperçu session
                </p>
                <p className="mt-1 font-mono text-base font-semibold">
                  {hostname}
                </p>
                <p className="text-xs text-muted-foreground">{user}</p>
              </div>
              <div className="flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1 text-xs text-muted-foreground">
                <Monitor className="h-3.5 w-3.5" aria-hidden />
                {resolution}
              </div>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-primary" aria-hidden />
                CPU charge simulée · 24 %
              </div>
              <div className="flex items-center gap-1.5">
                <HardDrive className="h-3.5 w-3.5 text-primary" aria-hidden />
                Disque · OK
              </div>
              <div className="flex items-center gap-1.5">
                <Wifi className="h-3.5 w-3.5 text-primary" aria-hidden />
                Latence · 38 ms
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
          <p className="text-sm font-medium text-zinc-400">
            Écran utilisateur masqué
          </p>
          <p className="max-w-sm text-xs text-zinc-600">
            Le poste distant affiche un voile noir pendant que vous contrôlez la
            session (comportement simulé côté interface).
          </p>
        </div>
      )}
    </Card>
  )
}
