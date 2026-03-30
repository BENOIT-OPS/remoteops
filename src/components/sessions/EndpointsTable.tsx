import * as React from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronRight,
  Command,
  Eye,
  FolderInput,
  PlugZap,
} from 'lucide-react'
import type { EndpointRecord } from '@/types/session'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/shared/EmptyState'
import { MonitorX } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from '@/hooks/use-toast'

interface EndpointsTableProps {
  endpoints: EndpointRecord[]
  search: string
  statusFilter: string
  onSearchChange: (v: string) => void
  onStatusFilterChange: (v: string) => void
}

/** Tableau dense des postes avec actions rapides et modales de confirmation. */
export function EndpointsTable({
  endpoints,
  search,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
}: EndpointsTableProps) {
  const [confirmAction, setConfirmAction] = React.useState<{
    type: 'connect' | 'transfer' | 'cmd'
    target: EndpointRecord
  } | null>(null)

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return endpoints.filter((e) => {
      const matchQ =
        !q ||
        e.hostname.toLowerCase().includes(q) ||
        e.displayName.toLowerCase().includes(q) ||
        e.loggedInUser.toLowerCase().includes(q) ||
        e.os.toLowerCase().includes(q)
      const matchS =
        statusFilter === 'all' || e.status === statusFilter
      return matchQ && matchS
    })
  }, [endpoints, search, statusFilter])

  function runConfirmed() {
    if (!confirmAction) return
    const { type, target } = confirmAction
    setConfirmAction(null)
    if (type === 'connect') {
      toast({
        title: 'Connexion lancée',
        description: `Ouverture de la session vers ${target.hostname}`,
        variant: 'success',
      })
    }
    if (type === 'transfer') {
      toast({
        title: 'Transfert de fichiers',
        description: `Canal prêt vers ${target.hostname} (simulation).`,
      })
    }
    if (type === 'cmd') {
      toast({
        title: 'Console à distance',
        description: `Invitation commande distante — ${target.hostname}`,
        variant: 'success',
      })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          className="flex h-9 w-full max-w-md rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:max-w-sm"
          placeholder="Filtrer par nom, utilisateur, OS…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Filtrer la liste"
        />
        <Select value={statusFilter} onValueChange={onStatusFilterChange}>
          <SelectTrigger className="w-full sm:w-[200px]" aria-label="Statut">
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value="online">En ligne</SelectItem>
            <SelectItem value="offline">Hors ligne</SelectItem>
            <SelectItem value="in_session">En session</SelectItem>
            <SelectItem value="pending">En attente</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={MonitorX}
          title="Aucun poste ne correspond aux filtres"
          description="Modifiez la recherche ou réinitialisez le filtre de statut."
          actionLabel="Réinitialiser les filtres"
          onAction={() => {
            onSearchChange('')
            onStatusFilterChange('all')
          }}
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Poste</TableHead>
              <TableHead className="hidden lg:table-cell">Utilisateur</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="hidden md:table-cell">OS</TableHead>
              <TableHead className="hidden xl:table-cell">Activité</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium">{row.displayName}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {row.hostname}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="hidden lg:table-cell text-muted-foreground">
                  {row.loggedInUser}
                </TableCell>
                <TableCell>
                  <StatusBadge status={row.status} />
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <div className="flex flex-col text-xs">
                    <span>{row.os}</span>
                    {row.osVersion ? (
                      <span className="text-muted-foreground">
                        {row.osVersion}
                      </span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="hidden xl:table-cell text-xs text-muted-foreground">
                  {row.lastActivityLabel}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap justify-end gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="default"
                      className="h-8 gap-1 px-2"
                      disabled={row.status === 'offline'}
                      onClick={() =>
                        setConfirmAction({ type: 'connect', target: row })
                      }
                    >
                      <PlugZap className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Connect</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="h-8 gap-1 px-2"
                      asChild
                    >
                      <Link to={`/sessions/${row.id}`}>
                        <Eye className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">View</span>
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 px-2"
                      disabled={row.status === 'offline'}
                      onClick={() =>
                        setConfirmAction({ type: 'transfer', target: row })
                      }
                    >
                      <FolderInput className="h-3.5 w-3.5" />
                      <span className="hidden lg:inline">Transfer</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 px-2"
                      disabled={row.status === 'offline'}
                      onClick={() =>
                        setConfirmAction({ type: 'cmd', target: row })
                      }
                    >
                      <Command className="h-3.5 w-3.5" />
                      <span className="hidden lg:inline">Remote Cmd</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 px-2"
                      asChild
                    >
                      <Link to={`/sessions/${row.id}`} aria-label="Détail">
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog
        open={!!confirmAction}
        onOpenChange={(o) => !o && setConfirmAction(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmer l’action</DialogTitle>
            <DialogDescription>
              {confirmAction?.type === 'connect' &&
                `Démarrer une session de prise en main vers ${confirmAction.target.hostname} ?`}
              {confirmAction?.type === 'transfer' &&
                `Ouvrir le gestionnaire de transfert vers ${confirmAction?.target.hostname} ?`}
              {confirmAction?.type === 'cmd' &&
                `Lancer une console commandes sur ${confirmAction?.target.hostname} ?`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmAction(null)}
            >
              Annuler
            </Button>
            <Button type="button" onClick={runConfirmed}>
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
