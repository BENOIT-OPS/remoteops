import * as React from 'react'
import { Link } from 'react-router-dom'
import { Crown, UserPlus, Users } from 'lucide-react'
import { AppTopbar } from '@/components/layout/AppTopbar'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useRemoteSession } from '@/contexts/remote-session-context'
import { Separator } from '@/components/ui/separator'
import { toast } from '@/hooks/use-toast'

export function TechnicianPage() {
  const {
    coTechnicians,
    inviteCoTechnician,
    revokeCoTechnician,
    clientScreenBlanked,
    setClientScreenBlanked,
    isPrincipalAdmin,
  } = useRemoteSession()

  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [open, setOpen] = React.useState(false)

  return (
    <>
      <AppTopbar
        title="Pupitre technicien"
        subtitle="Contrôles avancés — admin principal et co-pilotage"
      />
      <ScrollArea className="flex-1">
        <div className="space-y-6 p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            {isPrincipalAdmin ? (
              <Badge variant="default" className="gap-1">
                <Crown className="h-3 w-3" aria-hidden />
                Admin principal de session
              </Badge>
            ) : (
              <Badge variant="secondary">Co-technicien</Badge>
            )}
            <Button type="button" variant="outline" size="sm" asChild>
              <Link to="/sessions">Retour aux postes</Link>
            </Button>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Affichage côté utilisateur</CardTitle>
                <CardDescription>
                  Simule l’écran noir / masqué pendant que vous manipulez le
                  poste distant. Visible aussi sur la fiche session.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 p-4">
                  <div className="space-y-1">
                    <Label htmlFor="blank" className="text-foreground">
                      Masquer l’interface utilisateur (écran noir)
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Le poste reste sous contrôle ; l’utilisateur ne voit pas
                      vos actions (maquette UI).
                    </p>
                  </div>
                  <Switch
                    id="blank"
                    checked={clientScreenBlanked}
                    onCheckedChange={setClientScreenBlanked}
                    disabled={!isPrincipalAdmin}
                    aria-label="Masquer l’écran utilisateur"
                  />
                </div>
                {!isPrincipalAdmin ? (
                  <p className="text-xs text-amber-400">
                    Seul l’admin principal peut activer le masquage complet.
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Users className="h-4 w-4 text-primary" aria-hidden />
                    Co-techniciens
                  </CardTitle>
                  <CardDescription>
                    Partagez la session : les invités contrôlent en co-pilote
                    sous votre autorité.
                  </CardDescription>
                </div>
                <Dialog open={open} onOpenChange={setOpen}>
                  <DialogTrigger asChild>
                    <Button type="button" size="sm" className="gap-1 shrink-0">
                      <UserPlus className="h-4 w-4" />
                      Inviter
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Inviter un technicien</DialogTitle>
                      <DialogDescription>
                        Envoie une invitation (simulée) avec droits de
                        co-pilotage.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                      <div className="space-y-2">
                        <Label htmlFor="co-name">Nom</Label>
                        <Input
                          id="co-name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Prénom Nom"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="co-email">E-mail</Label>
                        <Input
                          id="co-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="tech2@corp.local"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                        Annuler
                      </Button>
                      <Button
                        type="button"
                        onClick={() => {
                          if (!name.trim() || !email.trim()) {
                            toast({
                              title: 'Champs requis',
                              description: 'Nom et e-mail pour l’invitation.',
                              variant: 'destructive',
                            })
                            return
                          }
                          inviteCoTechnician(name.trim(), email.trim())
                          setName('')
                          setEmail('')
                          setOpen(false)
                        }}
                      >
                        Envoyer l’invitation
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent className="space-y-3">
                {coTechnicians.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Aucun co-technicien pour l’instant.
                  </p>
                ) : (
                  coTechnicians.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{t.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {t.email}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <Badge variant={t.role === 'principal' ? 'default' : 'secondary'}>
                            {t.role === 'principal' ? 'Principal' : 'Co-pilote'}
                          </Badge>
                          <Badge variant={t.isConnected ? 'success' : 'muted'}>
                            {t.isConnected ? 'Connecté' : 'Absent'}
                          </Badge>
                        </div>
                      </div>
                      {isPrincipalAdmin && t.role !== 'principal' ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => revokeCoTechnician(t.id)}
                        >
                          Retirer
                        </Button>
                      ) : null}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Persistance & reprise</CardTitle>
              <CardDescription>
                Comportement cible du produit (simulé dans cette interface).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                L’agent installé sur le poste maintient un canal sécurisé vers la
                console même lorsque la session de prise en main graphique est
                fermée. Après un redémarrage, dès que la machine retrouve
                Internet, le poste réapparaît comme joignable pour une nouvelle
                session.
              </p>
              <Separator />
              <ul className="list-inside list-disc space-y-1 text-xs">
                <li>Session graphique : activable / désactivable à la demande.</li>
                <li>Agent : reste rattaché au parc tant qu’il n’est pas révoqué.</li>
                <li>
                  Co-techniciens : droits pilotés par l’admin principal (vous, en
                  démo).
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </>
  )
}
