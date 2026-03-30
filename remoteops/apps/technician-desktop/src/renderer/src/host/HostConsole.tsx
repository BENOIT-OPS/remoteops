import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import {
  countForDefinition,
  findDefinitionByPath,
  pathKey,
  SESSION_GROUP_DEFINITIONS,
} from './sessionGroups'
import { hostReducer, initialHostState } from './hostReducer'
import type { DetailTab, MachineRow, WsMachinesPayload } from './types'
import { machineRowFingerprint } from './liveDataRefresh'

type Props = {
  authToken: string
  userLabel: string
  onLogout: () => void
}

function parseHash(): { session: string | null; tab: DetailTab | null } {
  const raw = window.location.hash.replace(/^#/, '')
  const q = new URLSearchParams(raw)
  const session = q.get('session')
  const tab = q.get('tab') as DetailTab | null
  const validTab =
    tab === 'overview' || tab === 'activity' || tab === 'notes' ? tab : null
  return { session, tab: validTab }
}

export function HostConsole({ authToken, userLabel, onLogout }: Props) {
  const ro = window.remoteops
  const [state, dispatch] = useReducer(hostReducer, undefined, initialHostState)
  const wsRef = useRef<WebSocket | null>(null)
  const [wsState, setWsState] = useState<
    'off' | 'connecting' | 'live' | 'error'
  >('off')

  useEffect(() => {
    const { session, tab } = parseHash()
    if (session) dispatch({ type: 'selectSession', id: session })
    if (tab) dispatch({ type: 'setTab', tab })
  }, [])

  useEffect(() => {
    if (!state.selectedSessionId) {
      if (window.location.hash) window.location.hash = ''
      return
    }
    const t = state.activeTab
    window.location.hash = `session=${encodeURIComponent(state.selectedSessionId)}&tab=${t}`
  }, [state.selectedSessionId, state.activeTab])

  useEffect(() => {
    setWsState('connecting')
    const ws = new WebSocket(ro.consoleWsUrl(authToken))
    wsRef.current = ws
    ws.onopen = () => setWsState('live')
    ws.onerror = () => setWsState('error')
    ws.onclose = () => setWsState((s) => (s === 'live' ? 'error' : s))
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as Partial<WsMachinesPayload> & {
          event?: string
          data?: MachineRow[]
        }
        if (msg.event !== 'machines:initial' && msg.event !== 'machines:update')
          return
        if (!Array.isArray(msg.data)) return
        const payload: WsMachinesPayload = {
          event: msg.event,
          data: msg.data,
          payloadVersion: msg.payloadVersion ?? 0,
          serverTime: msg.serverTime,
        }
        dispatch({ type: 'liveData', payload })
      } catch {
        /* ignore */
      }
    }
    return () => {
      ws.close()
      wsRef.current = null
    }
  }, [authToken, ro])

  const groupDef = useMemo(
    () => findDefinitionByPath(state.groupPath),
    [state.groupPath],
  )
  const filterFn = groupDef?.filter ?? (() => true)
  const q = state.filterText.trim().toLowerCase()

  const visibleRows = useMemo(() => {
    return state.allSessions.filter(filterFn).filter((m) => {
      if (!q) return true
      return (
        m.hostname.toLowerCase().includes(q) ||
        (m.osVersion ?? '').toLowerCase().includes(q) ||
        m.accessMode.toLowerCase().includes(q)
      )
    })
  }, [state.allSessions, filterFn, q])

  useEffect(() => {
    if (visibleRows.length === 0) {
      dispatch({ type: 'selectSession', id: null })
      return
    }
    const sel = state.selectedSessionId
    if (!sel || !visibleRows.some((r) => r.id === sel)) {
      dispatch({ type: 'selectSession', id: visibleRows[0].id })
    }
  }, [visibleRows, state.groupPath, state.filterText, state.selectedSessionId])

  useEffect(() => {
    const dirty =
      state.dirty.SessionGroupList ||
      state.dirty.SessionList ||
      state.dirty.SessionDetails
    if (!dirty) return
    const id = window.setTimeout(() => {
      dispatch({ type: 'clearAllDirty' })
    }, 450)
    return () => window.clearTimeout(id)
  }, [
    state.dirty.SessionGroupList,
    state.dirty.SessionList,
    state.dirty.SessionDetails,
  ])

  const selected = useMemo(
    () =>
      state.selectedSessionId
        ? state.allSessions.find((m) => m.id === state.selectedSessionId)
        : undefined,
    [state.allSessions, state.selectedSessionId],
  )

  const onSelectRow = useCallback((id: string) => {
    dispatch({ type: 'selectSession', id })
  }, [])

  const statusLabel = useMemo(() => {
    if (wsState === 'live') return 'Live data · WebSocket'
    if (wsState === 'connecting') return 'Connexion…'
    return 'WebSocket indisponible'
  }, [wsState])

  return (
    <div className="host-shell">
      <header className="host-header">
        <div>
          <h1>Console hôte</h1>
          <p className="muted small">{userLabel}</p>
        </div>
        <div className="host-header-right">
          <span
            className={`strategy-badge strat-${state.lastRefreshStrategy}`}
            title="Stratégie de rafraîchissement (rebuild / patch)"
          >
            Δ {state.lastRefreshStrategy} · v{state.liveRequestVersion}
          </span>
          <span className={`pill ${wsState === 'live' ? 'ok' : 'warn'}`}>
            {statusLabel}
          </span>
          <button type="button" className="secondary" onClick={onLogout}>
            Déconnexion
          </button>
        </div>
      </header>

      <div className="host-main">
        <aside className="master-panel">
          <h2 className="master-title">Groupes de sessions</h2>
          <p className="muted small master-help">
            Chemins de regroupement + comptages (rafraîchis à chaque live
            tick).
          </p>
          <nav className="group-tree" aria-label="Groupes">
            {SESSION_GROUP_DEFINITIONS.map((def) => (
              <button
                key={pathKey(def.path)}
                type="button"
                className={`group-item depth-${def.path.length} ${
                  pathKey(state.groupPath) === pathKey(def.path) ? 'active' : ''
                } ${state.dirty.SessionGroupList ? 'dirty-flash' : ''}`}
                onClick={() => dispatch({ type: 'setGroupPath', path: def.path })}
              >
                <span className="group-label">{def.path.join(' / ')}</span>
                <span className="group-count">
                  {countForDefinition(state.allSessions, def)}
                </span>
              </button>
            ))}
          </nav>
        </aside>

        <section className="detail-stack">
          <div className="detail-header">
            <div className="breadcrumb">{state.groupPath.join(' / ') || '—'}</div>
            <div className="filter-row">
              <input
                className="filter-input"
                placeholder="Filtrer (hôte, OS, mode)…"
                value={state.filterText}
                onChange={(e) =>
                  dispatch({ type: 'setFilter', text: e.target.value })
                }
                aria-label="Filtre liste"
              />
            </div>
            <div className="command-bar">
              <ToolbarButton
                label="Connect"
                disabled={!selected || selected.status === 'offline'}
              />
              <ToolbarButton label="View" disabled={!selected} />
              <ToolbarButton
                label="Fichiers"
                disabled={!selected || selected.status === 'offline'}
              />
              <ToolbarButton
                label="Commande"
                disabled={!selected || selected.status === 'offline'}
              />
              <span className="muted small">
                {visibleRows.length} affichée(s) · {state.allSessions.length}{' '}
                au total
              </span>
            </div>
          </div>

          <div
            className={`table-host ${state.allSessions.length === 0 ? 'empty' : ''} ${
              state.dirty.SessionList ? 'dirty-flash' : ''
            }`}
          >
            {visibleRows.length === 0 ? (
              <div className="empty-panel">
                <p className="empty-title">Aucune session dans ce groupe</p>
                <p className="muted small">
                  Ajustez le filtre ou sélectionnez un autre groupe.
                </p>
              </div>
            ) : (
              <table className="session-table">
                <thead>
                  <tr>
                    <th className="th-check">
                      <input
                        type="checkbox"
                        aria-label="Tout sélectionner"
                        checked={
                          visibleRows.length > 0 &&
                          visibleRows.every((r) =>
                            state.checkedIds.includes(r.id),
                          )
                        }
                        onChange={(e) => {
                          if (e.target.checked)
                            dispatch({
                              type: 'checkAllInView',
                              ids: visibleRows.map((r) => r.id),
                            })
                          else dispatch({ type: 'clearChecks' })
                        }}
                      />
                    </th>
                    <th>Session</th>
                    <th>OS invité</th>
                    <th>Statut</th>
                    <th>Mode</th>
                    <th>Dernière activité</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((m) => (
                    <SessionRow
                      key={m.id}
                      machine={m}
                      selected={state.selectedSessionId === m.id}
                      checked={state.checkedIds.includes(m.id)}
                      onSelectRow={onSelectRow}
                      onToggleCheck={() =>
                        dispatch({ type: 'toggleCheck', id: m.id })
                      }
                    />
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <section
            className={`sub-detail ${
              state.dirty.SessionDetails ? 'dirty-flash' : ''
            }`}
          >
            <div className="tab-list" role="tablist">
              {(
                [
                  ['overview', 'Vue générale'],
                  ['activity', 'Activité'],
                  ['notes', 'Notes'],
                ] as const
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={state.activeTab === tab}
                  className={state.activeTab === tab ? 'tab active' : 'tab'}
                  onClick={() =>
                    dispatch({ type: 'setTab', tab: tab as DetailTab })
                  }
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="tab-panel">
              {!selected ? (
                <p className="muted">Sélectionnez une session.</p>
              ) : state.activeTab === 'overview' ? (
                <OverviewTab
                  m={selected}
                  fingerprint={machineRowFingerprint(selected)}
                />
              ) : state.activeTab === 'activity' ? (
                <p className="muted small">
                  Chronologie : connecter{' '}
                  <code>/activity/logs</code> ou des événements WS dédiés.
                </p>
              ) : (
                <p className="muted small">
                  Notes internes (local — persistance API à ajouter).
                </p>
              )}
            </div>
          </section>
        </section>
      </div>
    </div>
  )
}

function ToolbarButton({
  label,
  disabled,
}: {
  label: string
  disabled?: boolean
}) {
  return (
    <button type="button" className="cmd-btn" disabled={disabled}>
      {label}
    </button>
  )
}

function SessionRow({
  machine: m,
  selected,
  checked,
  onSelectRow,
  onToggleCheck,
}: {
  machine: MachineRow
  selected: boolean
  checked: boolean
  onSelectRow: (id: string) => void
  onToggleCheck: () => void
}) {
  return (
    <tr
      className={`session-row ${selected ? 'selected' : ''}`}
      onClick={() => onSelectRow(m.id)}
    >
      <td className="td-check" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={checked}
          aria-label={`Cocher ${m.hostname}`}
          onChange={(e) => {
            e.stopPropagation()
            onToggleCheck()
          }}
        />
      </td>
      <td className="mono session-name">{m.hostname}</td>
      <td>{m.osVersion ?? '—'}</td>
      <td>
        <span className={`badge ${m.status}`}>{m.status}</span>
      </td>
      <td className="small">{m.accessMode}</td>
      <td className="muted small">
        {m.lastSeenAt
          ? new Date(m.lastSeenAt).toLocaleString('fr-FR')
          : '—'}
      </td>
    </tr>
  )
}

function OverviewTab({ m, fingerprint }: { m: MachineRow; fingerprint: string }) {
  return (
    <div className="overview-grid">
      <div>
        <p className="label">Empreinte ligne</p>
        <p className="mono small wrap">{fingerprint}</p>
      </div>
      <div>
        <p className="label">Identifiant</p>
        <p className="mono small">{m.id}</p>
      </div>
      <div>
        <p className="label">Type d’accès</p>
        <p>
          {m.accessMode === 'on_demand'
            ? 'Assistance ponctuelle'
            : 'Accès non assisté autorisé'}
        </p>
      </div>
    </div>
  )
}
