import { API_URL } from '@/lib/env'
import type { User, UserRole } from '@/contexts/auth-context'
import type { EndpointRecord } from '@/types/session'

export const LS_TOKEN_KEY = 'token'
export const LS_USER_KEY = 'user'

export function getStoredToken(): string | null {
  if (typeof localStorage === 'undefined') return null
  return localStorage.getItem(LS_TOKEN_KEY)
}

export function clearAuthStorage() {
  localStorage.removeItem(LS_TOKEN_KEY)
  localStorage.removeItem(LS_USER_KEY)
}

export type LoginResponse = {
  access_token: string
  user: {
    id: string
    email: string
    name: string
    role: UserRole
  }
}

export async function loginRequest(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(
      typeof body.error === 'string' ? body.error : `HTTP ${res.status}`,
    )
  }
  return body as LoginResponse
}

export function mapLoginUser(u: LoginResponse['user']): User {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
  }
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const t = getStoredToken()
  const headers = new Headers(init.headers)
  if (t) headers.set('Authorization', `Bearer ${t}`)

  const res = await fetch(`${API_URL}${path}`, { ...init, headers })

  if (res.status === 401) {
    clearAuthStorage()
    window.dispatchEvent(new Event('connecwise:session-expired'))
    throw new Error('Session expirée')
  }
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `API ${path} ${res.status}`)
  }
  return res
}

export async function getMachines(): Promise<EndpointRecord[]> {
  const res = await apiFetch('/machines')
  return res.json() as Promise<EndpointRecord[]>
}

export type SessionSummary = {
  id: string
  endpointId: string
  hostname: string
  displayName: string
  status: string
  remoteControlActive: boolean
  updatedAt: string
  ownerAgentId?: string
}

export async function getSessions(): Promise<SessionSummary[]> {
  const res = await apiFetch('/sessions')
  return res.json() as Promise<SessionSummary[]>
}

export type InstallTokenResponse = {
  token: string
  expiresAt: string
  createdByAgentId: string
  downloadUrl: string
}

export async function createInstallToken(): Promise<InstallTokenResponse> {
  const res = await apiFetch('/install-tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  })
  return res.json() as Promise<InstallTokenResponse>
}

export async function downloadPcAgentFile(): Promise<void> {
  const t = getStoredToken()
  const res = await fetch(`${API_URL}/downloads/pc-agent`, {
    headers: t ? { Authorization: `Bearer ${t}` } : {},
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(
      typeof err.error === 'string' ? err.error : `HTTP ${res.status}`,
    )
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'connecwise-agent.exe'
  a.click()
  URL.revokeObjectURL(url)
}
