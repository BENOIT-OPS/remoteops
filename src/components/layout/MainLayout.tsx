import { Outlet } from 'react-router-dom'
import { AppSidebar } from '@/components/layout/AppSidebar'

/** Coquille : sidebar fixe + zone de contenu scrollable. */
export function MainLayout() {
  return (
    <div className="flex min-h-dvh w-full bg-background text-foreground">
      <AppSidebar />
      <div className="flex min-h-dvh flex-1 flex-col overflow-hidden">
        <Outlet />
      </div>
    </div>
  )
}
