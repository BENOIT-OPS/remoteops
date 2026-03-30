import * as React from 'react'
import { Link } from 'react-router-dom'
import { AppTopbar } from '@/components/layout/AppTopbar'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/auth-context'
import { getSessions, type SessionSummary } from '@/lib/api'
import { toast } from '@/hooks/use-toast'
import { ChevronRight } from 'lucide-react'

export function MySessionsPage() {
  const { user } = useAuth()
  const [rows, setRows] = React.useState<SessionSummary[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const list = await getSessions()
        if (!cancelled) setRows(list)
      } catch (e) {
        if (!cancelled) {
          toast({
            title: 'Sessions',
            description: (e as Error).message,
            variant: 'destructive',
          })
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const subtitle =
    user?.role === 'admin'
      ? 'Sessions sur vos machines visibles (tout parc pour admin)'
      : 'Sessions liées à vos machines uniquement'

  return (
    <>
      <AppTopbar title="Mes sessions" subtitle={subtitle} />
      <ScrollArea className="flex-1">
        <div className="p-4 sm:p-6">
          {loading ? (
            <p className="text-sm text-muted-foreground">Chargement…</p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucune session active pour le moment.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Machine</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Prise en main</TableHead>
                  <TableHead className="w-[100px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.hostname}</TableCell>
                    <TableCell>{r.status}</TableCell>
                    <TableCell>
                      {r.remoteControlActive ? 'Oui' : 'Non'}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={`/sessions/${r.endpointId}`}>
                          Ouvrir
                          <ChevronRight className="ml-1 h-4 w-4" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </ScrollArea>
    </>
  )
}
