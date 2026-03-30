import * as React from 'react'
import {
  MonitorDot,
  PlugZap,
  ShieldAlert,
  Users,
} from 'lucide-react'
import { AppTopbar } from '@/components/layout/AppTopbar'
import { StatCard } from '@/components/dashboard/StatCard'
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useRemoteSession } from '@/contexts/remote-session-context'
import { ConnectionIndicator } from '@/components/shared/ConnectionIndicator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { EndpointsTable } from '@/components/sessions/EndpointsTable'

export function DashboardPage() {
  const { endpoints } = useRemoteSession()
  const [loading, setLoading] = React.useState(true)
  const [search, setSearch] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState('all')

  React.useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 700)
    return () => window.clearTimeout(t)
  }, [])

  const online = endpoints.filter((e) => e.status === 'online').length
  const inSession = endpoints.filter((e) => e.status === 'in_session').length
  const pending = endpoints.filter((e) => e.status === 'pending').length

  return (
    <>
      <AppTopbar
        title="Tableau de bord"
        subtitle="Vue d’ensemble des postes et sessions actives"
      />
      <ScrollArea className="flex-1">
        <div className="space-y-6 p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <ConnectionIndicator
              quality="excellent"
              label="Console · connectée · latence 12 ms"
            />
            <ConnectionIndicator
              quality="good"
              label="Relais agents · stable"
            />
          </div>

          {loading ? (
            <DashboardSkeleton />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Postes en ligne"
                value={String(online + inSession)}
                hint="Prêts pour intervention"
                icon={MonitorDot}
              />
              <StatCard
                title="Sessions actives"
                value={String(inSession)}
                trend={inSession > 0 ? '1 transfert en cours (simulé)' : undefined}
                hint="Prise en main graphique"
                icon={PlugZap}
              />
              <StatCard
                title="Approbations"
                value={String(pending)}
                hint="En attente de consentement"
                icon={ShieldAlert}
              />
              <StatCard
                title="Techniciens"
                value="12"
                hint="Connectés sur la file aujourd’hui"
                icon={Users}
              />
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Aperçu des postes</CardTitle>
            </CardHeader>
            <CardContent>
              <EndpointsTable
                endpoints={endpoints.slice(0, 4)}
                search={search}
                statusFilter={statusFilter}
                onSearchChange={setSearch}
                onStatusFilterChange={setStatusFilter}
              />
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </>
  )
}
