import { Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/auth-context'
import { MainLayout } from '@/components/layout/MainLayout'

/** Redirige vers /login si la session locale n’existe pas. */
export function ProtectedLayout() {
  const { isAuthenticated } = useAuth()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  return <MainLayout />
}
