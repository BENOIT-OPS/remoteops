import * as React from 'react'
import { AppTopbar } from '@/components/layout/AppTopbar'
import { useRemoteSession } from '@/contexts/remote-session-context'
import { EndpointsTable } from '@/components/sessions/EndpointsTable'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/auth-context'
import { AddComputerDialog } from '@/components/install/AddComputerDialog'

export function MyMachinesPage() {
  const { endpoints } = useRemoteSession()
  const { user } = useAuth()
  const [search, setSearch] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState('all')

  const subtitle =
    user?.role === 'admin'
      ? 'Toutes les machines (administrateur)'
      : 'Postes dont vous êtes propriétaire (jeton d’installation)'

  return (
    <>
      <AppTopbar title="Mes machines" subtitle={subtitle} />
      <ScrollArea className="flex-1">
        <div className="p-4 sm:p-6">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <CardTitle className="text-base">
                Inventaire filtré côté serveur
              </CardTitle>
              <AddComputerDialog />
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
