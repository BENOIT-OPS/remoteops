import { contextBridge } from 'electron'

const API_BASE =
  (typeof process !== 'undefined' && process.env.REMOTEOPS_API) ||
  'http://localhost:3000'

export type LoginResult = {
  access_token: string
  user: { id: string; email: string; name: string; role: string }
}

export type MachineRow = {
  id: string
  hostname: string
  osVersion: string | null
  status: 'online' | 'offline'
  lastSeenAt: string | null
  accessMode: string
}

contextBridge.exposeInMainWorld('remoteops', {
  apiBase: API_BASE,

  async login(email: string, password: string): Promise<LoginResult> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!res.ok) {
      const t = await res.text()
      throw new Error(t || `HTTP ${res.status}`)
    }
    return res.json() as Promise<LoginResult>
  },

  async listMachines(token: string): Promise<MachineRow[]> {
    const res = await fetch(`${API_BASE}/machines`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) throw new Error(`machines ${res.status}`)
    return res.json() as Promise<MachineRow[]>
  },

  consoleWsUrl(token: string): string {
    const http = new URL(API_BASE)
    const proto = http.protocol === 'https:' ? 'wss:' : 'ws:'
    const u = new URL(`${proto}//${http.host}/ws/console`)
    u.searchParams.set('token', token)
    return u.toString()
  },
})
