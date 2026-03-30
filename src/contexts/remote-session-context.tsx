import * as React from 'react'
import type { CoTechnician, EndpointRecord } from '@/types/session'
import { toast } from '@/hooks/use-toast'
import { useAuth } from '@/contexts/auth-context'
import { getMachines } from '@/lib/api'
import { createMachinesSocket, type MachinesSocketPayload } from '@/lib/socket'
import type { Socket } from 'socket.io-client'

interface RemoteSessionContextValue {
  endpoints: EndpointRecord[]
  /** Connecté au backend (REST + Socket.IO). */
  realtimeConnected: boolean
  coTechnicians: CoTechnician[]
  clientScreenBlanked: boolean
  setClientScreenBlanked: (v: boolean) => void
  isPrincipalAdmin: boolean
  /** Recharge GET /machines (ex. après enrôlement d’un PC). */
  refreshEndpoints: () => Promise<void>
  inviteCoTechnician: (name: string, email: string) => void
  revokeCoTechnician: (id: string) => void
  endRemoteControl: (endpointId: string) => void
  agentStillConnected: (endpoint: EndpointRecord) => boolean
}

const RemoteSessionContext =
  React.createContext<RemoteSessionContextValue | null>(null)

const INITIAL_CO: CoTechnician[] = [
  {
    id: 't1',
    name: 'Marie Lefèvre',
    email: 'mlef@corp.local',
    role: 'co_tech',
    isConnected: true,
  },
]

function isEndpointList(v: unknown): v is EndpointRecord[] {
  return Array.isArray(v) && v.every((x) => x && typeof (x as EndpointRecord).id === 'string')
}

function applyPayload(
  setEndpoints: React.Dispatch<React.SetStateAction<EndpointRecord[]>>,
  raw: unknown,
) {
  let list: unknown = raw
  if (raw && typeof raw === 'object' && 'data' in raw) {
    list = (raw as MachinesSocketPayload).data
  }
  if (isEndpointList(list)) {
    setEndpoints(list)
  }
}

export function RemoteSessionProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const { isAuthenticated, user } = useAuth()
  const [endpoints, setEndpoints] = React.useState<EndpointRecord[]>([])
  const [realtimeConnected, setRealtimeConnected] = React.useState(false)
  const [coTechnicians, setCoTechnicians] =
    React.useState<CoTechnician[]>(INITIAL_CO)
  const [clientScreenBlanked, setClientScreenBlanked] = React.useState(false)
  const socketRef = React.useRef<Socket | null>(null)

  React.useEffect(() => {
    if (!isAuthenticated) {
      setEndpoints([])
      setRealtimeConnected(false)
      socketRef.current?.disconnect()
      socketRef.current = null
      return
    }

    let cancelled = false
    ;(async () => {
      try {
        const list = await getMachines()
        if (!cancelled) setEndpoints(list)
      } catch {
        if (!cancelled) {
          toast({
            title: 'Machines',
            description: 'Impossible de charger /machines — vérifiez le backend.',
            variant: 'destructive',
          })
        }
      }
    })()

    let socket: Socket
    try {
      socket = createMachinesSocket()
    } catch {
      return () => {
        cancelled = true
      }
    }

    socketRef.current = socket

    const onConnect = () => setRealtimeConnected(true)
    const onDisconnect = () => setRealtimeConnected(false)
    const onInitial = (payload: unknown) => applyPayload(setEndpoints, payload)
    const onUpdate = (payload: unknown) => applyPayload(setEndpoints, payload)

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.on('machines:initial', onInitial)
    socket.on('machines:update', onUpdate)

    return () => {
      cancelled = true
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.off('machines:initial', onInitial)
      socket.off('machines:update', onUpdate)
      socket.disconnect()
      if (socketRef.current === socket) socketRef.current = null
    }
  }, [isAuthenticated, user?.id])

  const refreshEndpoints = React.useCallback(async () => {
    if (!isAuthenticated) return
    try {
      const list = await getMachines()
      setEndpoints(list)
    } catch {
      toast({
        title: 'Machines',
        description: 'Impossible de rafraîchir la liste.',
        variant: 'destructive',
      })
    }
  }, [isAuthenticated])

  React.useEffect(() => {
    function onRefresh() {
      void refreshEndpoints()
    }
    window.addEventListener('connecwise:machines-refresh', onRefresh)
    return () =>
      window.removeEventListener('connecwise:machines-refresh', onRefresh)
  }, [refreshEndpoints])

  const inviteCoTechnician = React.useCallback((name: string, email: string) => {
    const id = `t-${Date.now()}`
    setCoTechnicians((prev) => [
      ...prev,
      {
        id,
        name,
        email,
        role: 'co_tech',
        isConnected: true,
      },
    ])
    toast({
      title: 'Co-technicien invité',
      description: `${name} peut rejoindre la session (droits co-pilote).`,
      variant: 'success',
    })
  }, [])

  const revokeCoTechnician = React.useCallback((id: string) => {
    setCoTechnicians((prev) => prev.filter((t) => t.id !== id))
    toast({
      title: 'Accès retiré',
      description: 'Le co-technicien ne contrôle plus la session.',
    })
  }, [])

  const endRemoteControl = React.useCallback((endpointId: string) => {
    setEndpoints((prev) =>
      prev.map((e) =>
        e.id === endpointId
          ? {
              ...e,
              remoteControlActive: false,
              status:
                e.status === 'in_session' ? ('online' as const) : e.status,
            }
          : e,
      ),
    )
    toast({
      title: 'Session graphique fermée',
      description:
        'L’agent reste connecté à la console : reprise possible après redémarrage si le poste revient en ligne.',
      variant: 'default',
    })
  }, [])

  const agentStillConnected = React.useCallback((endpoint: EndpointRecord) => {
    return endpoint.agentPersistent && endpoint.status !== 'offline'
  }, [])

  const value = React.useMemo(
    () => ({
      endpoints,
      realtimeConnected,
      coTechnicians,
      clientScreenBlanked,
      setClientScreenBlanked,
      isPrincipalAdmin: user?.role === 'admin',
      refreshEndpoints,
      inviteCoTechnician,
      revokeCoTechnician,
      endRemoteControl,
      agentStillConnected,
    }),
    [
      endpoints,
      realtimeConnected,
      coTechnicians,
      clientScreenBlanked,
      user?.role,
      refreshEndpoints,
      inviteCoTechnician,
      revokeCoTechnician,
      endRemoteControl,
      agentStillConnected,
    ],
  )

  return (
    <RemoteSessionContext.Provider value={value}>
      {children}
    </RemoteSessionContext.Provider>
  )
}

export function useRemoteSession() {
  const ctx = React.useContext(RemoteSessionContext)
  if (!ctx)
    throw new Error('useRemoteSession doit être dans RemoteSessionProvider')
  return ctx
}
