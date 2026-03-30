import * as React from 'react'
import { Plus, Copy, Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { createInstallToken } from '@/lib/api'
import { API_URL } from '@/lib/env'
import { toast } from '@/hooks/use-toast'
import { useRemoteSession } from '@/contexts/remote-session-context'

const AGENT_SECRET_EXAMPLE =
  import.meta.env.VITE_AGENT_SHARED_SECRET ?? 'change-me-agent-secret'

export function AddComputerDialog() {
  const { refreshEndpoints } = useRemoteSession()
  const [open, setOpen] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [token, setToken] = React.useState<string | null>(null)
  const [expiresAt, setExpiresAt] = React.useState<string | null>(null)
  const [downloadUrl, setDownloadUrl] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!open) {
      setToken(null)
      setExpiresAt(null)
      setDownloadUrl(null)
    }
  }, [open])

  React.useEffect(() => {
    if (!open || !token) return
    let n = 0
    const id = window.setInterval(() => {
      n += 1
      if (n > 20) window.clearInterval(id)
      void refreshEndpoints()
    }, 4000)
    return () => window.clearInterval(id)
  }, [open, token, refreshEndpoints])

  async function handleCreate() {
    setBusy(true)
    try {
      const r = await createInstallToken()
      setToken(r.token)
      setExpiresAt(r.expiresAt)
      setDownloadUrl(r.downloadUrl)
      toast({ title: 'Jeton créé', description: 'Partagez le lien ou le script sur le PC cible.', variant: 'success' })
      void refreshEndpoints()
    } catch (e) {
      toast({
        title: 'Erreur',
        description: (e as Error).message,
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  const ps1 = token
    ? `$env:CONNECWISE_SERVER='${API_URL}'\n$env:AGENT_SHARED_SECRET='${AGENT_SECRET_EXAMPLE}'\n$env:CONNECWISE_INSTALL_TOKEN='${token}'\n.\\connecwise-agent.exe`
    : ''

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" className="gap-2">
          <Plus className="h-4 w-4" aria-hidden />
          Ajouter un ordinateur
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ajouter un ordinateur</DialogTitle>
          <DialogDescription>
            Génère un jeton lié à votre compte et un lien de téléchargement du
            script d’inscription. Le PC exécute le script ou appelle l’API ; la
            liste se met à jour automatiquement (temps réel ou rafraîchissement
            toutes les 4 s tant que cette fenêtre est ouverte).
          </DialogDescription>
        </DialogHeader>

        {!token ? (
          <div className="py-2">
            <Button type="button" onClick={() => void handleCreate()} disabled={busy}>
              {busy ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Génération…
                </>
              ) : (
                'Créer un jeton et un lien d’installation'
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            <p className="text-muted-foreground">
              Expire :{' '}
              {expiresAt ? new Date(expiresAt).toLocaleString('fr-FR') : '—'}
            </p>

            {downloadUrl ? (
              <div className="space-y-2">
                <p className="font-medium">Lien de téléchargement (script)</p>
                <a
                  href={downloadUrl}
                  className="inline-flex items-center gap-2 break-all text-primary underline-offset-4 hover:underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  {downloadUrl}
                </a>
                <p className="text-xs text-muted-foreground">
                  À ouvrir sur le PC à enrôler (PowerShell : enregistrer puis{' '}
                  <code className="rounded bg-muted px-1">
                    Set-ExecutionPolicy -Scope Process Bypass
                  </code>{' '}
                  si besoin, puis exécuter le .ps1).
                </p>
              </div>
            ) : null}

            <div className="space-y-2">
              <p className="font-medium">Jeton (API)</p>
              <code className="block max-h-24 overflow-auto break-all rounded border bg-muted/50 p-2 text-xs">
                {token}
              </code>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1"
                onClick={() => {
                  void navigator.clipboard.writeText(token)
                  toast({ title: 'Jeton copié' })
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copier le jeton
              </Button>
            </div>

            <div className="space-y-2">
              <p className="font-medium">PowerShell manuel (agent .exe)</p>
              <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all rounded border bg-background p-2 text-xs">
                {ps1}
              </pre>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
            Fermer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
