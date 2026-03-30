export {}

type ROUser = { id: string; email: string; name: string; role: string }

type ROMachine = {
  id: string
  hostname: string
  osVersion: string | null
  status: 'online' | 'offline'
  lastSeenAt: string | null
  accessMode: string
}

declare global {
  interface Window {
    remoteops: {
      apiBase: string
      login: (
        email: string,
        password: string,
      ) => Promise<{ access_token: string; user: ROUser }>
      listMachines: (token: string) => Promise<ROMachine[]>
      consoleWsUrl: (token: string) => string
    }
  }
}
