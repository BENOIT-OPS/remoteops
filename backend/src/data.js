import { randomBytes, randomUUID } from 'node:crypto'

/** Mot de passe démo pour les deux comptes : `changeme` */
const HASH_CHANGEME =
  '$2b$10$H84EH79No1qWFdLG4DgxLeMofVpiM2nNO73Lxgeoyj.EajCakNCnK'

export const seedUsers = [
  {
    id: 'usr-admin',
    email: 'admin@corp.local',
    passwordHash: HASH_CHANGEME,
    name: 'Super Admin',
    role: 'admin',
  },
  {
    id: 'usr-tech',
    email: 'tech@corp.local',
    passwordHash: HASH_CHANGEME,
    name: 'Jean Technicien',
    role: 'technician',
  },
]

/** @param {string} email */
export function findUserByEmail(email) {
  const e = String(email || '')
    .trim()
    .toLowerCase()
  return seedUsers.find((u) => u.email.toLowerCase() === e) || null
}

/** Jetons d’installation (usage unique, TTL). */
let installTokens = []

/**
 * @param {string} createdByUserId
 * @param {number} [ttlMs]
 */
export function createInstallTokenRecord(createdByUserId, ttlMs) {
  const ttl = ttlMs ?? 7 * 24 * 3600 * 1000
  const token = randomBytes(24).toString('hex')
  const rec = {
    token,
    createdByUserId,
    expiresAt: Date.now() + ttl,
    usedAt: null,
    usedByPcAgentId: null,
  }
  installTokens.push(rec)
  return {
    token,
    expiresAt: new Date(rec.expiresAt).toISOString(),
  }
}

/**
 * @param {string} rawToken
 * @param {string} pcAgentClientId
 * @returns {string} ownerUserId (créateur du jeton)
 */
export function consumeInstallToken(rawToken, pcAgentClientId) {
  const t = String(rawToken || '').trim()
  const rec = installTokens.find((x) => x.token === t)
  if (!rec) throw new Error('Jeton d’installation inconnu')
  if (rec.usedAt) throw new Error('Ce jeton a déjà été utilisé')
  if (Date.now() > rec.expiresAt) throw new Error('Jeton expiré')
  rec.usedAt = new Date().toISOString()
  rec.usedByPcAgentId = String(pcAgentClientId)
  return rec.createdByUserId
}

/** Vérifie qu’un jeton peut encore servir (ex. script /install/join.ps1). */
export function assertInstallTokenPending(rawToken) {
  const t = String(rawToken || '').trim()
  const rec = installTokens.find((x) => x.token === t)
  if (!rec) throw new Error('Jeton inconnu')
  if (rec.usedAt) throw new Error('Jeton déjà utilisé')
  if (Date.now() > rec.expiresAt) throw new Error('Jeton expiré')
  return rec
}

/**
 * Enrôlement HTTP (POST /agent/connect) — sans Socket.IO.
 * @param {object} body
 */
export function enrollMachineViaHttp(body) {
  const installToken = String(body?.installToken || '').trim()
  const hostname = String(body?.hostname || 'unknown')
  const os = String(body?.os || '—')
  const osVersion =
    body?.osVersion != null ? String(body.osVersion) : ''
  const loggedInUser =
    body?.loggedInUser != null ? String(body.loggedInUser) : '—'

  if (!installToken) throw new Error('installToken requis')

  let raw = String(body?.agentClientId || '').trim()
  let agentClientId = raw.replace(/[^\w\-]/g, '')
  if (!agentClientId && raw) agentClientId = raw
  if (!agentClientId) agentClientId = randomUUID()

  const id = `ag-${agentClientId}`
  if (machines.some((m) => m.id === id)) {
    throw new Error('Cet agent est déjà enregistré (identifiant déjà utilisé)')
  }

  const ownerUserId = consumeInstallToken(installToken, agentClientId)
  const t = now()
  const row = {
    id,
    hostname,
    displayName: hostname,
    os,
    osVersion,
    loggedInUser,
    status: 'online',
    ownerAgentId: ownerUserId,
    createdByAgentId: agentClientId,
    lastSeen: t,
    lastSeenAt: t,
    lastActivityLabel: 'Inscrit (HTTP)',
    agentPersistent: true,
    remoteControlActive: false,
    reconnectChannel: 'always_on',
  }
  machines = [...machines, row]
  return { machine: row, agentClientId }
}

/** @param {string|undefined} role */
export function normalizeRole(role) {
  if (role === 'admin' || role === 'technician') return role
  const r = String(role || '').toLowerCase()
  if (r === 'admin' || r.includes('administr')) return 'admin'
  return 'technician'
}

/**
 * @typedef {object} JwtUserlike
 * @property {string} sub
 * @property {string} [role]
 */

/** @param {JwtUserlike} jwtUser */
export function listMachinesForUser(jwtUser) {
  const role = normalizeRole(jwtUser.role)
  const uid = jwtUser.sub
  const mapped = machines.map(toApiMachine)
  if (role === 'admin') return mapped
  return mapped.filter((m) => m.ownerAgentId === uid)
}

/** @param {JwtUserlike} jwtUser */
export function getSessionsForUser(jwtUser) {
  const visible = new Set(listMachinesForUser(jwtUser).map((m) => m.id))
  return machines
    .filter(
      (m) =>
        visible.has(m.id) &&
        (m.remoteControlActive || m.status === 'in_session'),
    )
    .map((m) => ({
      id: `sess-${m.id}`,
      endpointId: m.id,
      hostname: m.hostname,
      displayName: m.displayName,
      status: m.status,
      remoteControlActive: m.remoteControlActive,
      updatedAt: m.lastSeen,
      ownerAgentId: m.ownerAgentId,
    }))
}

function toApiMachine(m) {
  const lastSeen = m.lastSeen || m.lastSeenAt || new Date().toISOString()
  return {
    id: m.id,
    hostname: m.hostname,
    displayName: m.displayName ?? m.hostname,
    os: m.os,
    osVersion: m.osVersion ?? '',
    loggedInUser: m.loggedInUser ?? '—',
    status: m.status,
    ownerAgentId: m.ownerAgentId,
    createdByAgentId: m.createdByAgentId,
    lastSeen,
    lastSeenAt: lastSeen,
    lastActivityLabel: m.lastActivityLabel ?? '',
    agentPersistent: m.agentPersistent !== false,
    remoteControlActive: !!m.remoteControlActive,
    reconnectChannel: m.reconnectChannel ?? 'always_on',
  }
}

const now = () => new Date().toISOString()

/** Inventaire initial : démos assignées à admin ou technicien. */
export let machines = [
  {
    id: 'demo-ep-admin',
    hostname: 'SRV-REPORT-01',
    displayName: 'Serveur rapports (démo admin)',
    os: 'Windows Server 2022',
    osVersion: '',
    loggedInUser: 'SYSTEM',
    status: 'offline',
    ownerAgentId: 'usr-admin',
    createdByAgentId: 'seed-demo',
    lastSeen: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    lastSeenAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    lastActivityLabel: 'Hors ligne',
    agentPersistent: true,
    remoteControlActive: false,
    reconnectChannel: 'always_on',
  },
  {
    id: 'demo-ep-tech',
    hostname: 'LAP-SALES-11',
    displayName: 'Portable commercial (démo technicien)',
    os: 'Windows 10 Pro',
    osVersion: '22H2',
    loggedInUser: 'CORP\\mlemoine',
    status: 'online',
    ownerAgentId: 'usr-tech',
    createdByAgentId: 'seed-demo',
    lastSeen: now(),
    lastSeenAt: now(),
    lastActivityLabel: 'Il y a 1 min',
    agentPersistent: true,
    remoteControlActive: false,
    reconnectChannel: 'always_on',
  },
]

let payloadVersion = 0
export function nextPayloadVersion() {
  payloadVersion += 1
  return payloadVersion
}

export function getPayloadVersion() {
  return payloadVersion
}

/** socket.id → machine id (agents PC uniquement) */
const agentSocketToMachineId = new Map()

/**
 * @param {string} socketId
 * @param {object} payload
 */
export function registerOrUpdateAgent(socketId, payload) {
  const rawId = String(payload.agentClientId || '').trim()
  const stripped = rawId.replace(/[^\w\-]/g, '')
  const agentClientId = stripped || rawId
  if (!agentClientId) throw new Error('agentClientId requis')

  const id = `ag-${agentClientId}`
  const existingIdx = machines.findIndex((m) => m.id === id)
  const t = now()

  if (existingIdx !== -1) {
    const prev = machines[existingIdx]
    const next = {
      ...prev,
      hostname: payload.hostname != null ? String(payload.hostname) : prev.hostname,
      displayName:
        payload.displayName != null
          ? String(payload.displayName)
          : prev.displayName,
      os: payload.os != null ? String(payload.os) : prev.os,
      osVersion:
        payload.osVersion != null ? String(payload.osVersion) : prev.osVersion,
      loggedInUser:
        payload.loggedInUser != null
          ? String(payload.loggedInUser)
          : prev.loggedInUser,
      lastSeen: t,
      lastSeenAt: t,
      status: 'online',
      lastActivityLabel: 'Agent actif',
    }
    machines = [
      ...machines.slice(0, existingIdx),
      next,
      ...machines.slice(existingIdx + 1),
    ]
    agentSocketToMachineId.set(socketId, id)
    return machines.find((m) => m.id === id)
  }

  const installToken =
    payload.installToken != null ? String(payload.installToken).trim() : ''
  if (!installToken) {
    throw new Error(
      'installToken requis : générez un jeton depuis la console et configurez CONNECWISE_INSTALL_TOKEN sur le poste.',
    )
  }

  const ownerUserId = consumeInstallToken(installToken, agentClientId)
  const hostname = String(payload.hostname || 'unknown')
  const row = {
    id,
    hostname,
    displayName:
      payload.displayName != null ? String(payload.displayName) : hostname,
    os: payload.os != null ? String(payload.os) : '—',
    osVersion: payload.osVersion != null ? String(payload.osVersion) : '',
    loggedInUser:
      payload.loggedInUser != null ? String(payload.loggedInUser) : '—',
    status: 'online',
    ownerAgentId: ownerUserId,
    createdByAgentId: agentClientId,
    lastSeen: t,
    lastSeenAt: t,
    lastActivityLabel: 'Agent actif',
    agentPersistent: true,
    remoteControlActive: false,
    reconnectChannel: 'always_on',
  }
  machines = [...machines, row]
  agentSocketToMachineId.set(socketId, id)
  return row
}

/**
 * @param {string} socketId
 * @param {object} payload
 */
export function touchAgentHeartbeat(socketId, payload) {
  const mid = agentSocketToMachineId.get(socketId)
  if (!mid) {
    if (payload && payload.agentClientId) {
      return registerOrUpdateAgent(socketId, payload)
    }
    return null
  }
  const t = now()
  const idx = machines.findIndex((m) => m.id === mid)
  if (idx === -1) return registerOrUpdateAgent(socketId, payload)
  const prev = machines[idx]
  machines = [
    ...machines.slice(0, idx),
    {
      ...prev,
      lastSeen: t,
      lastSeenAt: t,
      lastActivityLabel: 'Agent actif',
      status: 'online',
    },
    ...machines.slice(idx + 1),
  ]
  return machines.find((m) => m.id === mid)
}

/** @param {string} socketId */
export function onAgentSocketDisconnect(socketId) {
  const mid = agentSocketToMachineId.get(socketId)
  agentSocketToMachineId.delete(socketId)
  if (!mid) return false
  for (const [, id] of agentSocketToMachineId) {
    if (id === mid) return false
  }
  const idx = machines.findIndex((m) => m.id === mid)
  if (idx === -1) return false
  const prev = machines[idx]
  if (!prev.id.startsWith('ag-')) return false
  const t = now()
  machines = [
    ...machines.slice(0, idx),
    {
      ...prev,
      status: 'offline',
      lastSeen: t,
      lastSeenAt: t,
      lastActivityLabel: 'Agent déconnecté',
    },
    ...machines.slice(idx + 1),
  ]
  return true
}

/**
 * Émission filtrée : une liste de machines par socket (rôle JWT).
 * @param {import('socket.io').Server} ioServer
 * @param {string} [reason]
 */
export function emitMachinesToSockets(ioServer, reason) {
  const v = nextPayloadVersion()
  const ns = ioServer.of('/')
  for (const [, socket] of ns.sockets) {
    const user = socket.data.user
    if (!user) continue
    const data = listMachinesForUser(user)
    socket.emit('machines:update', {
      event: 'machines:update',
      data,
      payloadVersion: v,
      serverTime: Date.now(),
      reason: reason || 'tick',
    })
  }
}
