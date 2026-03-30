import { AppTopbar } from '@/components/layout/AppTopbar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { MOCK_LOGS } from '@/data/mock/logs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function HistoryPage() {
  return (
    <>
      <AppTopbar
        title="Historique / journaux"
        subtitle="Événements agents, sessions et transferts (données fictives)"
      />
      <ScrollArea className="flex-1">
        <div className="p-4 sm:p-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Journal consolidé</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Horodatage</TableHead>
                    <TableHead>Niveau</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Message</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {MOCK_LOGS.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                        {new Date(row.at).toLocaleString('fr-FR')}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            row.level === 'error'
                              ? 'destructive'
                              : row.level === 'warn'
                                ? 'warning'
                                : 'secondary'
                          }
                        >
                          {row.level}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {row.source}
                      </TableCell>
                      <TableCell className="max-w-md text-sm">
                        {row.message}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </>
  )
}
