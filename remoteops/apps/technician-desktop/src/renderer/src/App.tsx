import { FormEvent, useState } from 'react'
import { HostConsole } from './host/HostConsole'
import './App.css'

export default function App() {
  const ro = window.remoteops
  const [email, setEmail] = useState('admin@remoteops.local')
  const [password, setPassword] = useState('changeme')
  const [token, setToken] = useState<string | null>(null)
  const [userLabel, setUserLabel] = useState('')
  const [error, setError] = useState<string | null>(null)

  const apiBase = ro.apiBase

  async function onLogin(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      const res = await ro.login(email, password)
      setToken(res.access_token)
      setUserLabel(`${res.user.name} · ${res.user.email}`)
    } catch (err) {
      setToken(null)
      setError((err as Error).message)
    }
  }

  function logout() {
    setToken(null)
    setUserLabel('')
  }

  if (!token) {
    return (
      <div className="shell">
        <header className="header">
          <h1>RemoteOps — Console technicien</h1>
          <p className="muted">API : {apiBase}</p>
        </header>
        <form className="card" onSubmit={onLogin}>
          <h2>Connexion</h2>
          <label>
            E-mail
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
            />
          </label>
          <label>
            Mot de passe
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error ? <p className="err">{error}</p> : null}
          <button type="submit">Se connecter</button>
        </form>
      </div>
    )
  }

  return (
    <HostConsole
      authToken={token}
      userLabel={userLabel}
      onLogout={logout}
    />
  )
}
