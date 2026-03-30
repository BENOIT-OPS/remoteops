import { onLiveDataRefreshed, setLoadingComplete } from './liveDataRefresh'
import type { DetailTab, DirtyLevel, HostPanelState, WsMachinesPayload } from './types'

export const initialHostState = (): HostPanelState => ({
  allSessions: [],
  lastPayloadVersion: 0,
  serverTime: null,
  liveRequestVersion: 0,
  groupPath: ['Toutes les machines'],
  filterText: '',
  selectedSessionId: null,
  checkedIds: [],
  activeTab: 'overview',
  dirty: {
    SessionGroupList: false,
    SessionList: false,
    SessionDetails: false,
  },
  lastRefreshStrategy: 'none',
})

export type HostAction =
  | { type: 'liveData'; payload: WsMachinesPayload }
  | { type: 'setGroupPath'; path: string[] }
  | { type: 'setFilter'; text: string }
  | { type: 'selectSession'; id: string | null }
  | { type: 'toggleCheck'; id: string }
  | { type: 'checkAllInView'; ids: string[] }
  | { type: 'clearChecks' }
  | { type: 'setTab'; tab: DetailTab }
  | { type: 'clearDirty'; level: DirtyLevel }
  | { type: 'clearAllDirty' }

export function hostReducer(state: HostPanelState, action: HostAction): HostPanelState {
  switch (action.type) {
    case 'liveData':
      return onLiveDataRefreshed(state, { payload: action.payload })
    case 'setGroupPath':
      return {
        ...state,
        groupPath: action.path,
        dirty: {
          ...state.dirty,
          SessionList: true,
          SessionGroupList: true,
        },
      }
    case 'setFilter':
      return {
        ...state,
        filterText: action.text,
        dirty: { ...state.dirty, SessionList: true },
      }
    case 'selectSession':
      return {
        ...state,
        selectedSessionId: action.id,
        dirty: { ...state.dirty, SessionDetails: true },
      }
    case 'toggleCheck': {
      const set = new Set(state.checkedIds)
      if (set.has(action.id)) set.delete(action.id)
      else set.add(action.id)
      return { ...state, checkedIds: [...set] }
    }
    case 'checkAllInView':
      return { ...state, checkedIds: [...new Set(action.ids)] }
    case 'clearChecks':
      return { ...state, checkedIds: [] }
    case 'setTab':
      return { ...state, activeTab: action.tab, dirty: { ...state.dirty, SessionDetails: true } }
    case 'clearDirty':
      return setLoadingComplete(state, action.level)
    case 'clearAllDirty':
      return {
        ...state,
        dirty: {
          SessionGroupList: false,
          SessionList: false,
          SessionDetails: false,
        },
      }
    default:
      return state
  }
}
