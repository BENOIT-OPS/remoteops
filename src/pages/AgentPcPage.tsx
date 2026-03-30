import * as React from 'react'
import { AppTopbar } from '@/components/layout/AppTopbar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { API_URL } from '@/lib/env'
import {
  createInstallToken,
  downloadPcAgentFile,
  type InstallTokenResponse,
} from '@/lib/api'
import { toast } from '@/hooks/use-toast'
import { Copy, Download, KeyRound } from 'lucide-react'

const AGENT_SECRET_EXAMPLE =
  import.meta.env.VITE_AGENT_SHARED_SECRET ?? 'change-me-agent-secret'

export function AgentPcPage() {
  const [data, setData] = React.useState<InstallTokenResponse | null>(null)
  const [busy, setBusy] = React.useState(false)

  async function generateToken() {
    setBusy(true)
    try {
      const r = await createInstallToken()
      setData(r)
      toast({ title: 'Jeton généré', variant: 'success' })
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

  async function downloadAgent() {
    setBusy(true)
    try {
      await downloadPcAgentFile()
      toast({ title: 'Téléchargement démarré', variant: 'success' })
    } catch (e) {
      toast({
        title: 'Téléchargement',
        description: (e as Error).message,
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  const token = data?.token
  const ps1 = token
    ? `$env:CONNECWISE_SERVER='${API_URL}'\n$env:AGENT_SHARED_SECRET='${AGENT_SECRET_EXAMPLE}'\n$env:CONNECWISE_INSTALL_TOKEN='${token}'\n.\\connecwise-agent.exe`
    : ''

  const simplePs =
    token && data?.downloadUrl
      ? `# Téléchargez d'abord le script depuis la console (lien ci-dessous), ou :
Invoke-WebRequest -Uri '${data.downloadUrl}' -OutFile Join.ps1
.\\Join.ps1`
      : ''

  return (
    <>
      <AppTopbar
        title="Agent PC"
        subtitle="Installation : jeton, lien de script et binaire optionnel"
      />
      <ScrollArea className="flex-1">
        <div className="space-y-6 p-4 sm:p-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <KeyRound className="h-4 w-4" aria-hidden />
                Générer un jeton et un lien d’installation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Le jeton est lié à votre compte : la machine sera assignée à
                vous. Un jeton = une première inscription.
              </p>
              <Button
                type="button"
                onClick={() => void generateToken()}
                disabled={busy}
              >
                Générer un jeton
              </Button>
              {data ? (
                <div className="space-y-3 rounded-md border border-border bg-muted/30 p-3 text-sm">
                  <p className="text-xs text-muted-foreground">
                    Expire :{' '}
                    {data.expiresAt
                      ? new Date(data.expiresAt).toLocaleString('fr-FR')
                      : '—'}
                  </p>

                  <div className="space-y-1">
                    <p className="text-xs font-medium">Lien de téléchargement (script .ps1)</p>
                    <a
                      href={data.downloadUrl}
                      className="break-all text-primary underline-offset-4 hover:underline"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {data.downloadUrl}
                    </a>
                  </div>

                  <code className="block break-all rounded bg-background p-2 text-xs">
                    {data.token}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    onClick={() => {
                      void navigator.clipboard.writeText(data.token)
                      toast({ title: 'Copié', variant: 'default' })
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copier le jeton
                  </Button>

                  <p className="pt-2 text-xs font-medium text-foreground">
                    PowerShell simple (poste cible) :
                  </p>
                  <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all rounded bg-background p-2 text-xs">
                    {simplePs}
                  </pre>

                  <p className="pt-2 text-xs font-medium text-foreground">
                    Variables pour l’agent .exe :
                  </p>
                  <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all rounded bg-background p-2 text-xs">
                    {ps1}
                  </pre>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Download className="h-4 w-4" aria-hidden />
                Télécharger l’agent
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Nécessite <code className="rounded bg-muted px-1">npm run pkg:win</code> dans le
                dossier <code className="rounded bg-muted px-1">agent/</code>.
              </p>
              <Button
                type="button"
                variant="secondary"
                className="gap-2"
                onClick={() => void downloadAgent()}
                disabled={busy}
              >
                <Download className="h-4 w-4" />
                Télécharger connecwise-agent.exe
              </Button>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </>
  )
}
