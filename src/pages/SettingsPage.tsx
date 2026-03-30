import { AppTopbar } from '@/components/layout/AppTopbar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Checkbox } from '@/components/ui/checkbox'
import * as React from 'react'
import { toast } from '@/hooks/use-toast'

export function SettingsPage() {
  const [sound, setSound] = React.useState(true)
  const [notifySession, setNotifySession] = React.useState(true)

  return (
    <>
      <AppTopbar
        title="Paramètres"
        subtitle="Préférences locales de la console (maquette)"
      />
      <ScrollArea className="flex-1">
        <div className="space-y-6 p-4 sm:p-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Notifications</CardTitle>
              <CardDescription>
                Comportement des alertes dans l’interface technicien.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="snd" className="text-foreground">
                    Sons discrets
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Bips sur nouvelle session et file d’attente.
                  </p>
                </div>
                <Switch
                  id="snd"
                  checked={sound}
                  onCheckedChange={(v) => {
                    setSound(v)
                    toast({
                      title: 'Préférence enregistrée',
                      description: v ? 'Sons activés' : 'Sons désactivés',
                    })
                  }}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="sess" className="text-foreground">
                    Alertes session
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Toast lorsqu’un utilisateur accepte ou refuse une prise en main.
                  </p>
                </div>
                <Switch
                  id="sess"
                  checked={notifySession}
                  onCheckedChange={setNotifySession}
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Sécurité de l’interface</CardTitle>
              <CardDescription>
                Options liées à l’affichage sensible (démo).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <Checkbox id="mask" defaultChecked />
                <div>
                  <Label htmlFor="mask" className="text-foreground">
                    Masquer les mots de passe collés dans les notes
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Remplace les secrets détectés par des puces dans l’éditeur.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </>
  )
}
