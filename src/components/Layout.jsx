import { useEffect, useState } from 'react'
import { Zap, Sun, Moon, Monitor, Play, Pause } from 'lucide-react'
import { useSim } from '../store/SimContext'
import { formatTime } from '../engine/engine'

const THEME_KEY = 'smartbite-theme'
const NEXT = { system: 'light', light: 'dark', dark: 'system' }
const ICONS = { system: Monitor, light: Sun, dark: Moon }

function readTheme() {
  try { return localStorage.getItem(THEME_KEY) || 'system' } catch { return 'system' }
}

export default function Layout({ children }) {
  const { state, dispatch, now } = useSim()
  const [theme, setTheme] = useState(readTheme)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'system') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', theme)
    try { localStorage.setItem(THEME_KEY, theme) } catch { /* ignore */ }
  }, [theme])

  // Live simulation: move the simulated clock forward by itself
  useEffect(() => {
    if (!playing) return undefined
    const id = setInterval(() => dispatch({ type: 'ADVANCE_TIME', delta: 0.25 }), 1500)
    return () => clearInterval(id)
  }, [playing, dispatch])

  // Stop at closing time
  useEffect(() => {
    if (playing && state.time >= 17) setPlaying(false)
  }, [playing, state.time])

  function togglePlay() {
    if (!playing && state.time >= 17) dispatch({ type: 'RESET_TIME' })
    setPlaying(!playing)
  }

  const tabs = [
    ['dashboard', 'Dashboard'],
    ['counters', 'Counters'],
    ['predict', 'Predict'],
    ['alerts', 'Alerts'],
    ['analytics', 'Analytics'],
  ]
  if (state.role === 'admin') tabs.push(['admin', 'Admin'])

  const ThemeIcon = ICONS[theme]

  return (
    <div className="wrap">
      <header>
        <div className="top">
          <div className="brand">
            <div className="logo"><Zap size={20} aria-hidden="true" /></div>
            <div>
              <h1>SmartBite</h1>
              <small>Beat the Queue. Own Your Break.</small>
            </div>
          </div>

          <span className="pill">Simulated time {formatTime(state.time)}</span>
          <span className={`pill ${now.level.tone}`}>{now.level.label} · {now.crowd}%</span>

          <button
            className="icon-btn"
            onClick={togglePlay}
            aria-label={playing ? 'Pause the simulated clock' : 'Play the simulated clock'}
          >
            {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            {playing ? 'Pause' : 'Play'}
          </button>

          <button
            className="icon-btn"
            onClick={() => setTheme(NEXT[theme])}
            aria-label={`Theme: ${theme}. Click to change.`}
          >
            <ThemeIcon size={16} aria-hidden="true" /> {theme}
          </button>

          <div className="seg" role="group" aria-label="View as">
            {['student', 'admin'].map((r) => (
              <button
                key={r}
                className={state.role === r ? 'on' : ''}
                onClick={() => dispatch({ type: 'SET_ROLE', role: r })}
              >
                {r === 'student' ? 'Student' : 'Admin'}
              </button>
            ))}
          </div>
        </div>

        <nav className="tabs">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              className={state.view === id ? 'on' : ''}
              onClick={() => dispatch({ type: 'SET_VIEW', view: id })}
            >
              {label}
              {id === 'alerts' && <span className="badge">{now.alerts.length}</span>}
            </button>
          ))}
        </nav>
      </header>

      <p className="sim">
        Simulated canteen. Every figure is a rule-based estimate, not a sensor or camera reading.
      </p>
      <main>{children}</main>
    </div>
  )
}