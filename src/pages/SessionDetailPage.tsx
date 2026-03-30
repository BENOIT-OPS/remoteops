import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Cable,
  FileText,
  MonitorX,
  StickyNote,
  Terminal,
} from 'lucide-react'
import { AppTopbar } from '@/components/layout/AppTopbar'
import { getEndpointById } from '@/data/mock/endpoints'
import { getActivityForEndpoint } from '@/data/mock/activity'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { SessionPreview } from '@/components/sessions/SessionPreview'
import { ActivityTimeline } from '@/components/sessions/ActivityTimeline'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { useRemoteSession } from '@/contexts/remote-session-context'
import { ConnectionIndicator } from '@/components/shared/ConnectionIndicator'
import { EmptyState } from '@/components/shared/EmptyState'

export function SessionDetailPage() {
  const { id } = useParams()
  const {
    endpoints,
    clientScreenBlanked,
    setClientScreenBlanked,
    endRemoteControl,
    agentStillConnected,
    isPrincipalAdmin,
  } = useRemoteSession()
  const fromList = endpoints.find((e) => e.id === id)
  const fromMock = id ? getEndpointById(id) : undefined
  const endpoint = fromList ?? fromMock

  if (!endpoint) {
    return (
      <>
        <AppTopbar title="Session introuvable" />
        <div className="p-6">
          <EmptyState
            icon={MonitorX}
            title="Poste inconnu"
            description="L’identifiant ne correspond à aucun agent dans la maquette."
            actionLabel="Retour à la liste"
            onAction={() => {
              window.history.back()
            }}
          />
        </div>
      </>
    )
  }

  const activity = getActivityForEndpoint(endpoint.id)
  const agentLive = agentStillConnected(endpoint)

  return (
    <>
      <AppTopbar
        title={endpoint.displayName}
        subtitle={`${endpoint.hostname} · ${endpoint.loggedInUser}`}
      />
      <ScrollArea className="flex-1">
        <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-start lg:gap-6 lg:p-6">
          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link to="/sessions" className="gap-1">
                  <ArrowLeft className="h-4 w-4" />
                  Liste
                </Link>
              </Button>
              <StatusBadge status={endpoint.status} />
              <ConnectionIndicator
                quality={endpoint.status === 'offline' ? 'offline' : 'good'}
                label={
                  endpoint.status === 'offline'
                    ? 'Agent hors ligne'
                    : 'Stream contrôle · OK'
                }
              />
            </div>

            <SessionPreview
              hostname={endpoint.hostname}
              user={endpoint.loggedInUser}
              clientBlanked={clientScreenBlanked}
            />

            <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Label htmlFor="blank-detail" className="text-foreground">
                  Masquer l’écran utilisateur pendant le contrôle
                </Label>
                <p className="text-xs text-muted-foreground">
                  Raccourci du même réglage que dans le pupitre technicien.
                </p>
              </div>
              <Switch
                id="blank-detail"
                checked={clientScreenBlanked}
                onCheckedChange={setClientScreenBlanked}
                disabled={!isPrincipalAdmin}
              />
            </div>

            <Card>
              <CardHeader className="pb-0">
                <CardTitle className="text-base">Détails session</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="overview">
                  <TabsList className="w-full flex-wrap justify-start">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="activity">Activity</TabsTrigger>
                    <TabsTrigger value="files">Files</TabsTrigger>
                    <TabsTrigger value="commands">Commands</TabsTrigger>
                    <TabsTrigger value="notes">Notes</TabsTrigger>
                  </TabsList>
                  <TabsContent value="overview" className="space-y-3 text-sm">
                    <p className="text-muted-foreground">
                      Dernière activité rapportée :{' '}
                      <strong className="text-foreground">
                        {endpoint.lastActivityLabel}
                      </strong>
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-lg border border-border bg-muted/30 p-3">
                        <p className="text-xs text-muted-foreground">
                          Persistance agent
                        </p>
                        <p className="mt-1 font-medium">
                          {endpoint.agentPersistent
                            ? 'Toujours connecté à la console après fermeture de session graphique'
                            : 'À la demande uniquement'}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border bg-muted/30 p-3">
                        <p className="text-xs text-muted-foreground">
                          Reprise après redémarrage
                        </p>
                        <p className="mt-1 font-medium">
                          {endpoint.reconnectChannel === 'always_on'
                            ? 'Automatique si le poste revient sur Internet'
                            : 'Sur invitation'}
                        </p>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => endRemoteControl(endpoint.id)}
                      >
                        Fermer la prise en main (garder l’agent)
                      </Button>
                    </div>
                    {!endpoint.remoteControlActive && agentLive ? (
                      <p className="text-xs text-emerald-400">
                        L’agent reste joint : vous pouvez relancer une session à
                        tout moment.
                      </p>
                    ) : null}
                  </TabsContent>
                  <TabsContent value="activity">
                    <ActivityTimeline items={activity} />
                  </TabsContent>
                  <TabsContent value="files" className="text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <FileText className="h-4 w-4" />
                      Aucun fichier en file d’attente (données simulées).
                    </div>
                  </TabsContent>
                  <TabsContent value="commands" className="text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Terminal className="h-4 w-4" />
                      Historique des commandes distantes disponible dans
                      l’onglet Activity.
                    </div>
                  </TabsContent>
                  <TabsContent value="notes">
                    <Textarea
                      placeholder="Notes internes visibles par les techniciens habilités…"
                      className="min-h-[120px]"
                    />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>

          <aside className="w-full shrink-0 space-y-4 lg:w-80">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Cable className="h-4 w-4 text-primary" />
                  Infos système
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div>
                  <p className="text-muted-foreground">Système</p>
                  <p className="font-medium">
                    {endpoint.os}{' '}
                    {endpoint.osVersion ? `· ${endpoint.osVersion}` : ''}
                  </p>
                </div>
                <Separator />
                <div>
                  <p className="text-muted-foreground">Canal</p>
                  <p className="font-medium">
                    {endpoint.reconnectChannel === 'always_on'
                      ? 'Permanent (TLS)'
                      : 'À la demande'}
                  </p>
                </div>
                <Separator />
                <div>
                  <p className="text-muted-foreground">État prise en main</p>
                  <p className="font-medium">
                    {endpoint.remoteControlActive
                      ? 'Session graphique active'
                      : 'Aucune session graphique (agent actif)'}
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <StickyNote className="h-4 w-4 text-primary" />
                  Raccourcis
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Button type="button" variant="secondary" size="sm" asChild>
                  <Link to="/control">Pupitre technicien</Link>
                </Button>
                <Button type="button" variant="outline" size="sm" asChild>
                  <Link to="/history">Voir les journaux</Link>
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </ScrollArea>
    </>
  )
}
