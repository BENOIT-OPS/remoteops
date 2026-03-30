import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/contexts/auth-context'
import { RemoteSessionProvider } from '@/contexts/remote-session-context'
import { ProtectedLayout } from '@/components/ProtectedLayout'
import { Toaster } from '@/components/ui/toaster'
import { LoginPage } from '@/pages/LoginPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { SessionsPage } from '@/pages/SessionsPage'
import { SessionDetailPage } from '@/pages/SessionDetailPage'
import { TechnicianPage } from '@/pages/TechnicianPage'
import { HistoryPage } from '@/pages/HistoryPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { MyMachinesPage } from '@/pages/MyMachinesPage'
import { MySessionsPage } from '@/pages/MySessionsPage'
import { AgentPcPage } from '@/pages/AgentPcPage'

export default function App() {
  return (
    <AuthProvider>
      <RemoteSessionProvider>
        <TooltipProvider delayDuration={200}>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<ProtectedLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="my-machines" element={<MyMachinesPage />} />
                <Route path="my-sessions" element={<MySessionsPage />} />
                <Route path="agent-pc" element={<AgentPcPage />} />
                <Route path="sessions" element={<SessionsPage />} />
                <Route path="sessions/:id" element={<SessionDetailPage />} />
                <Route path="control" element={<TechnicianPage />} />
                <Route path="history" element={<HistoryPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <Toaster />
          </BrowserRouter>
        </TooltipProvider>
      </RemoteSessionProvider>
    </AuthProvider>
  )
}
