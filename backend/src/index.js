import 'dotenv/config'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import express from 'express'
import jwt from 'jsonwebtoken'
import { Server } from 'socket.io'
import bcrypt from 'bcryptjs'
import {
  assertInstallTokenPending,
  createInstallTokenRecord,
  enrollMachineViaHttp,
  emitMachinesToSockets,
  findUserByEmail,
  getPayloadVersion,
  getSessionsForUser,
  listMachinesForUser,
  onAgentSocketDisconnect,
  registerOrUpdateAgent,
  touchAgentHeartbeat,
} from './data.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const PORT = Number(process.env.PORT || 8040)
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-in-production'
const AGENT_SHARED_SECRET =
  process.env.AGENT_SHARED_SECRET || 'change-me-agent-secret'
const corsOriginRaw = process.env.CORS_ORIGIN?.split(',')
  .map((s) => s.trim())
  .filter(Boolean)
const corsOrigin =
  corsOriginRaw?.length ? corsOriginRaw : [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]

const app = express()
app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  }),
)
app.use(express.json())

function publicBase(req) {
  const xfProto = req.get('x-forwarded-proto')
  const proto = xfProto ? xfProto.split(',')[0].trim() : req.protocol
  const host = req.get('x-forwarded-host') || req.get('host')
  return `${proto}://${host}`
}

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' })
}

function authMiddleware(req, res, next) {
  const h = req.headers.authorization || ''
  const m = h.match(/^Bearer\s+(.+)$/i)
  if (!m) return res.status(401).json({ error: 'Token manquant' })
  try {
    req.user = jwt.verify(m[1], JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ error: 'Token invalide' })
  }
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, port: PORT })
})

app.post('/auth/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')
  if (!email || !password) {
    return res.status(400).json({ error: 'email et mot de passe requis' })
  }
  const user = findUserByEmail(email)
  if (!user) {
    return res.status(401).json({ error: 'Identifiants invalides' })
  }
  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) {
    return res.status(401).json({ error: 'Identifiants invalides' })
  }
  const access_token = signToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  })
  return res.status(200).json({
    access_token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  })
})

/** Génère un jeton d’installation (admin ou technicien → machine assignée au créateur). */
app.post('/install-tokens', authMiddleware, (req, res) => {
  const role = req.user.role
  if (role !== 'admin' && role !== 'technician') {
    return res.status(403).json({ error: 'Rôle non autorisé' })
  }
  const created = createInstallTokenRecord(req.user.sub)
  const base = publicBase(req)
  const downloadUrl = `${base}/install/join.ps1?token=${encodeURIComponent(created.token)}`
  return res.json({
    token: created.token,
    expiresAt: created.expiresAt,
    createdByAgentId: req.user.sub,
    downloadUrl,
  })
})

/**
 * Script PowerShell téléchargeable : enregistre le poste via POST /agent/connect.
 * Pas d’auth — le secret est le jeton (usage unique, court TTL).
 */
app.get('/install/join.ps1', (req, res) => {
  const token = String(req.query.token || '').trim()
  if (!/^[a-fA-F0-9]+$/.test(token)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    return res.status(404).send('# Jeton invalide.')
  }
  try {
    assertInstallTokenPending(token)
  } catch {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    return res.status(404).send('# Jeton invalide, expiré ou déjà utilisé.')
  }
  const base = publicBase(req)
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="Connecwise-Join.ps1"',
  )
  const script = `# Connecwise — inscription du poste (automatique)
$ErrorActionPreference = 'Stop'
$api = "${base.replace(/"/g, '`"')}"
$installToken = "${token}"
$agentIdPath = Join-Path $env:USERPROFILE '.connecwise-agent-id'
$agentClientId = $null
if (Test-Path $agentIdPath) {
  $agentClientId = (Get-Content $agentIdPath -Raw).Trim()
}
if (-not $agentClientId) {
  $agentClientId = [guid]::NewGuid().ToString()
  Set-Content -Path $agentIdPath -Value $agentClientId -NoNewline
}
$body = @{
  installToken = $installToken
  hostname     = $env:COMPUTERNAME
  os           = 'Windows'
  agentClientId = $agentClientId
} | ConvertTo-Json
Invoke-RestMethod -Uri ($api + '/agent/connect') -Method Post -Body $body -ContentType 'application/json; charset=utf-8'
Write-Host 'Poste enregistré avec succès. Vous pouvez lancer l’agent (Socket.IO) avec les mêmes variables d’environnement.'
`
  return res.send(script)
})

/** Téléchargement de l’agent PC (exécutable packagé). */
app.get('/downloads/pc-agent', authMiddleware, (req, res) => {
  const p = path.join(__dirname, '..', '..', 'agent', 'dist', 'connecwise-agent.exe')
  if (!fs.existsSync(p)) {
    return res.status(404).json({
      error:
        'Fichier absent. Construisez-le avec : cd agent && npm run pkg:win',
    })
  }
  return res.download(p, 'connecwise-agent.exe')
})

app.get('/machines', authMiddleware, (req, res) => {
  res.json(listMachinesForUser(req.user))
})

app.get('/sessions', authMiddleware, (req, res) => {
  res.json(getSessionsForUser(req.user))
})

const httpServer = http.createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: corsOrigin,
    credentials: true,
  },
})

io.use((socket, next) => {
  const token =
    socket.handshake.auth?.token ||
    socket.handshake.query?.token ||
    null
  if (!token || typeof token !== 'string') {
    return next(new Error('UNAUTHORIZED'))
  }
  try {
    socket.data.user = jwt.verify(token, JWT_SECRET)
    return next()
  } catch {
    return next(new Error('UNAUTHORIZED'))
  }
})

io.on('connection', (socket) => {
  const v = getPayloadVersion()
  const user = socket.data.user
  socket.emit('machines:initial', {
    event: 'machines:initial',
    data: listMachinesForUser(user),
    payloadVersion: v,
    serverTime: Date.now(),
  })

  socket.on('ping', (cb) => {
    if (typeof cb === 'function') cb({ ok: true, t: Date.now() })
  })
})

/** Enrôlement HTTP (Invoke-RestMethod, curl, etc.) — sans JWT. */
app.post('/agent/connect', (req, res) => {
  try {
    const result = enrollMachineViaHttp(req.body || {})
    emitMachinesToSockets(io, 'agent-http-connect')
    return res.json({
      ok: true,
      machineId: result.machine.id,
      agentClientId: result.agentClientId,
    })
  } catch (err) {
    return res.status(400).json({ error: err.message || String(err) })
  }
})

const agentNs = io.of('/agent')

agentNs.use((socket, next) => {
  const key =
    socket.handshake.auth?.agentKey ??
    socket.handshake.query?.agentKey ??
    ''
  if (String(key) !== String(AGENT_SHARED_SECRET)) {
    return next(new Error('FORBIDDEN'))
  }
  return next()
})

agentNs.on('connection', (socket) => {
  socket.on('agent:register', (payload, ack) => {
    try {
      if (!payload || typeof payload !== 'object') {
        throw new Error('payload invalide')
      }
      const m = registerOrUpdateAgent(socket.id, payload)
      emitMachinesToSockets(io, 'agent-register')
      if (typeof ack === 'function') {
        ack({ ok: true, machineId: m.id })
      }
    } catch (err) {
      if (typeof ack === 'function') {
        ack({ ok: false, error: err.message || String(err) })
      }
    }
  })

  socket.on('agent:heartbeat', (payload, ack) => {
    try {
      const m = touchAgentHeartbeat(socket.id, payload || {})
      if (m) emitMachinesToSockets(io, 'agent-heartbeat')
      if (typeof ack === 'function') ack({ ok: true })
    } catch (err) {
      if (typeof ack === 'function') {
        ack({ ok: false, error: err.message || String(err) })
      }
    }
  })

  socket.on('disconnect', () => {
    if (onAgentSocketDisconnect(socket.id)) {
      emitMachinesToSockets(io, 'agent-disconnect')
    }
  })
})

const tickMs = 20000
setInterval(() => {
  emitMachinesToSockets(io, 'interval')
}, tickMs)

httpServer.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`API + Socket.IO → http://localhost:${PORT}`)
  console.log(`CORS origines : ${JSON.stringify(corsOrigin)}`)
})
