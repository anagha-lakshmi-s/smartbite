import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import { INITIAL_STATE, OPEN_HOUR, CLOSE_HOUR } from '../data/sampleData'
import {
  clamp, crowdAt, levelOf, avgWaitAt, fastestCounter,
  openCounters, buildAlerts, bestTimeFromNow,
} from '../engine/engine'

const KEY = 'smartbite-state-v1'

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return INITIAL_STATE
    const saved = JSON.parse(raw)
    if (!saved || !Array.isArray(saved.counters)) return INITIAL_STATE
    return { ...INITIAL_STATE, ...saved }
  } catch {
    return INITIAL_STATE
  }
}

function reducer(state, a) {
  switch (a.type) {
    case 'SET_ROLE':
      return {
        ...state,
        role: a.role,
        view: a.role === 'student' && state.view === 'admin' ? 'dashboard' : state.view,
      }
    case 'SET_VIEW': return { ...state, view: a.view }
    case 'SET_ADJUST': return { ...state, adjust: clamp(Number(a.value), -40, 40) }
    case 'TRIGGER_SURGE': return { ...state, surge: { amount: 30, startedAt: state.time } }
    case 'CLEAR_SURGE': return { ...state, surge: null }
    case 'SET_TIME': return { ...state, time: clamp(Number(a.value), OPEN_HOUR, CLOSE_HOUR) }
    case 'ADVANCE_TIME': return { ...state, time: clamp(state.time + a.delta, OPEN_HOUR, CLOSE_HOUR) }
    case 'RESET_TIME': return { ...state, time: INITIAL_STATE.time }
    case 'TOGGLE_COUNTER':
      return { ...state, counters: state.counters.map((c) => c.id === a.id ? { ...c, open: !c.open } : c) }
    case 'SET_SPEED':
      return { ...state, counters: state.counters.map((c) => c.id === a.id ? { ...c, speed: Number(a.value) } : c) }
    case 'SET_SERVERS':
      return { ...state, counters: state.counters.map((c) => c.id === a.id ? { ...c, servers: Number(a.value) } : c) }
    case 'ADD_EVENT':
      return { ...state, events: [...state.events, { id: `e${Date.now()}`, ...a.event }] }
    case 'REMOVE_EVENT':
      return { ...state, events: state.events.filter((e) => e.id !== a.id) }
    case 'ADD_REMINDER':
      if (state.reminders.some((r) => r.time === a.time)) return state
      return { ...state, reminders: [...state.reminders, { id: `r${Date.now()}`, time: a.time }] }
    case 'REMOVE_REMINDER':
      return { ...state, reminders: state.reminders.filter((r) => r.id !== a.id) }
    case 'RESET_ALL': return INITIAL_STATE
    default: return state
  }
}

const SimContext = createContext(null)

export function SimProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, load)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
  }, [state])

  // Everything the screens need about "right now", worked out once
  const now = useMemo(() => {
    const crowd = crowdAt(state, state.time)
    return {
      crowd,
      level: levelOf(crowd),
      avgWait: avgWaitAt(state, crowd),
      openCount: openCounters(state).length,
      fastest: fastestCounter(state, crowd),
      bestTime: bestTimeFromNow(state),
      alerts: buildAlerts(state),
    }
  }, [state])

  const value = useMemo(() => ({ state, dispatch, now }), [state, now])
  return <SimContext.Provider value={value}>{children}</SimContext.Provider>
}

export function useSim() {
  const ctx = useContext(SimContext)
  if (!ctx) throw new Error('useSim must be used inside SimProvider')
  return ctx
}