import * as React from 'react'
import { AppTopbar } from '@/components/layout/AppTopbar'
import { useRemoteSession } from '@/contexts/remote-session-context'
import { EndpointsTable } from '@/components/sessions/EndpointsTable'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function SessionsPage() {
  const { endpoints } = useRemoteSession()
  const [search, setSearch] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState('all')

  return (
    <>
      <AppTopbar
        title="Machines et sessions"
        subtitle="Inventaire des agents installés — statut temps réel simulé"
      />
      <ScrollArea className="flex-1">
        <div className="p-4 sm:p-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Endpoints</CardTitle>
            </CardHeader>
            <CardContent>
              <EndpointsTable
                endpoints={endpoints}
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
