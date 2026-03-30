import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Shield } from 'lucide-react'
import { useAuth } from '@/contexts/auth-context'
import { loginRequest, mapLoginUser } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { API_URL } from '@/lib/env'

export function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('tech@corp.local')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md border-border shadow-xl">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15">
            <Shield className="h-7 w-7 text-primary" aria-hidden />
          </div>
          <CardTitle className="text-2xl">RemoteOps Console</CardTitle>
          <CardDescription>
            API :{' '}
            <span className="font-mono text-xs text-muted-foreground">
              {API_URL}
            </span>
            <br />
            Comptes démo (mot de passe <span className="font-medium">changeme</span>) :{' '}
            <span className="font-medium">admin@corp.local</span> (admin),{' '}
            <span className="font-medium">tech@corp.local</span> (technicien)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault()
              setError(null)
              setPending(true)
              try {
                const data = await loginRequest(email, password)
                login(data.access_token, mapLoginUser(data.user))
                navigate('/', { replace: true })
              } catch (err) {
                setError((err as Error).message)
              } finally {
                setPending(false)
              }
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="email">Identifiant</Label>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error ? (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : null}
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? 'Connexion…' : 'Se connecter'}
            </Button>
          </form>
        </CardContent>
      </Card>
      <p className="mt-6 max-w-md text-center text-xs text-muted-foreground">
        Backend Express + Socket.IO — port 8040 par défaut (
        <code className="rounded bg-muted px-1">VITE_API_URL</code>).
      </p>
    </div>
  )
}
