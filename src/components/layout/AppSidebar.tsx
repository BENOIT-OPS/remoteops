import { NavLink } from 'react-router-dom'
import {
  Activity,
  Download,
  LayoutDashboard,
  Laptop,
  LogOut,
  MonitorPlay,
  ScrollText,
  Settings2,
  Shield,
  UserCog,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/auth-context'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'

const nav = [
  { to: '/', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/my-machines', label: 'Mes machines', icon: Laptop },
  { to: '/my-sessions', label: 'Mes sessions', icon: MonitorPlay },
  { to: '/agent-pc', label: 'Agent PC', icon: Download },
  { to: '/control', label: 'Pupitre technicien', icon: UserCog },
  { to: '/history', label: 'Historique / journaux', icon: ScrollText },
  { to: '/settings', label: 'Paramètres', icon: Settings2 },
]

export function AppSidebar() {
  const { logout } = useAuth()

  return (
    <aside className="flex h-full w-60 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2 px-4 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15">
          <Shield className="h-5 w-5 text-primary" aria-hidden />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight">
            RemoteOps
          </p>
          <p className="truncate text-xs text-muted-foreground">
            Console support
          </p>
        </div>
      </div>
      <Separator className="bg-sidebar-border" />
      <ScrollArea className="flex-1 px-2 py-3">
        <nav className="flex flex-col gap-0.5" aria-label="Navigation principale">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-foreground'
                    : 'text-muted-foreground hover:bg-sidebar-accent/80 hover:text-foreground',
                )
              }
            >
              <item.icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </ScrollArea>
      <Separator className="bg-sidebar-border" />
      <div className="p-2">
        <Button
          type="button"
          variant="ghost"
          className="w-full justify-start gap-2 text-muted-foreground"
          onClick={() => logout()}
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Déconnexion
        </Button>
      </div>
      <div className="flex items-center gap-2 border-t border-sidebar-border px-4 py-3 text-xs text-muted-foreground">
        <Activity className="h-3.5 w-3.5 text-primary" aria-hidden />
        Canal agent : toujours actif
      </div>
    </aside>
  )
}
