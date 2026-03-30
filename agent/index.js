'use strict'

const os = require('os')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { io } = require('socket.io-client')

/**
 * Variables d’environnement :
 *   CONNECWISE_SERVER  URL du backend (ex. http://127.0.0.1:8040), sans /agent
 *   AGENT_SHARED_SECRET  Même valeur que AGENT_SHARED_SECRET côté serveur
 *   CONNECWISE_INSTALL_TOKEN  Jeton (usage unique) généré depuis la console — requis au premier enrôlement
 *   DEBUG=1              logs minimal
 *
 * Exemple .exe (PowerShell) :
 *   $env:CONNECWISE_SERVER='http://192.168.1.10:8040'
 *   $env:AGENT_SHARED_SECRET='votre-cle'
 *   .\connecwise-agent.exe
 */

const SERVER_RAW = process.env.CONNECWISE_SERVER || 'http://127.0.0.1:8040'
const AGENT_KEY = process.env.AGENT_SHARED_SECRET || 'change-me-agent-secret'
const DEBUG = process.env.DEBUG === '1' || process.env.DEBUG === 'true'
const HEARTBEAT_MS = Math.max(
  15000,
  Number(process.env.AGENT_HEARTBEAT_MS) || 45000,
)

const NS = '/agent'

function dlog() {
  if (DEBUG) console.log('[agent]', ...arguments)
}

function dataPath() {
  if (process.env.CONNECWISE_AGENT_ID_FILE) {
    return process.env.CONNECWISE_AGENT_ID_FILE
  }
  if (process.pkg) {
    return path.join(path.dirname(process.execPath), '.connecwise-agent-id')
  }
  return path.join(os.homedir(), '.connecwise-agent-id')
}

function getOrCreateClientId() {
  const p = dataPath()
  try {
    const id = fs.readFileSync(p, 'utf8').trim()
    if (id) return id
  } catch (_) {}
  const id = crypto.randomUUID()
  try {
    fs.writeFileSync(p, id, { encoding: 'utf8' })
  } catch (_) {}
  return id
}

function windowsLoggedOnUser() {
  const domain = process.env.USERDOMAIN || ''
  const name = process.env.USERNAME || ''
  if (domain && name) return `${domain}\\${name}`
  if (name) return name
  try {
    return os.userInfo().username
  } catch (_) {
    return '—'
  }
}

function collectPayload() {
  const platform = os.platform()
  const hostname = os.hostname()
  let loggedInUser = '—'
  try {
    loggedInUser =
      platform === 'win32' ? windowsLoggedOnUser() : os.userInfo().username
  } catch (_) {}

  const osLabel =
    platform === 'win32'
      ? 'Windows'
      : platform === 'darwin'
        ? 'macOS'
        : platform === 'linux'
          ? 'Linux'
          : platform

  return {
    agentClientId: getOrCreateClientId(),
    hostname,
    displayName: hostname,
    os: osLabel,
    osVersion: os.release(),
    loggedInUser: loggedInUser || '—',
  }
}

function serverUrl() {
  const u = SERVER_RAW.replace(/\/$/, '')
  return `${u}${NS}`
}

let heartbeatTimer = null

function connectLoop() {
  const url = serverUrl()
  dlog('connect', url)

  const socket = io(url, {
    auth: { agentKey: AGENT_KEY },
    reconnection: true,
    reconnectionDelay: 2000,
    reconnectionDelayMax: 60000,
    transports: ['websocket', 'polling'],
  })

  const sendRegister = () => {
    const payload = collectPayload()
    const tok = process.env.CONNECWISE_INSTALL_TOKEN
    if (tok && String(tok).trim()) {
      payload.installToken = String(tok).trim()
    }
    socket.emit('agent:register', payload, (res) => {
      if (res && res.ok) dlog('registered', res.machineId)
      else if (res && res.error) console.error('[agent] register:', res.error)
    })
  }

  const sendHeartbeat = () => {
    if (!socket.connected) return
    const payload = collectPayload()
    socket.emit('agent:heartbeat', payload, (res) => {
      if (res && !res.ok && res.error) dlog('heartbeat err', res.error)
    })
  }

  socket.on('connect', () => {
    dlog('socket connected')
    sendRegister()
    if (heartbeatTimer) clearInterval(heartbeatTimer)
    heartbeatTimer = setInterval(sendHeartbeat, HEARTBEAT_MS)
  })

  socket.on('disconnect', (reason) => {
    dlog('disconnect', reason)
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer)
      heartbeatTimer = null
    }
  })

  socket.on('connect_error', (err) => {
    console.error('[agent] connect_error', err.message || err)
  })
}

connectLoop()
