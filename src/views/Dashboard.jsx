import { useMemo } from 'react'
import { useSim } from '../store/SimContext'
import { trendSeries, peakHour, formatTime } from '../engine/engine'
import { Gauge, TrendChart, AlertList } from '../components/ui'

export default function Dashboard() {
  const { state, dispatch, now } = useSim()
  const data = useMemo(() => trendSeries(state, 0), [state])
  const peak = peakHour(state, 0)
  const f = now.fastest
  const best = now.bestTime
  const bestIsNow = best.time === state.time
  const eventsToday = state.events.filter((e) => e.day === 0).length

  return (
    <>
      <div className="grid">
        <div className="card">
          <h2>Crowd right now</h2>
          <p className="sub">At {formatTime(state.time)} today</p>
          <div style={{ textAlign: 'center' }}><Gauge value={now.crowd} /></div>
          <div className="tiles" style={{ marginTop: 10 }}>
            <div className="tile"><small>Average wait</small><b>{now.avgWait} min</b></div>
            <div className="tile"><small>Counters open</small><b>{now.openCount} of {state.counters.length}</b></div>
            <div className="tile"><small>Peak hour</small><b>{formatTime(peak.time)}</b></div>
            <div className="tile"><small>Events today</small><b>{eventsToday}</b></div>
          </div>
        </div>

        <div className="card">
          <h2>Today's crowd trend</h2>
          <p className="sub">Estimated from time of day, breaks, events and counter status</p>
          <TrendChart data={data} markH={state.time} />
        </div>
      </div>

      <div className="grid">
        <div className="card best">
          <h2>Best time to visit</h2>
          <p className="sub" style={{ color: 'var(--ok)' }}>Quietest moment from now onward</p>
          <div className="big" style={{ color: 'var(--ok)' }}>{bestIsNow ? 'Now' : formatTime(best.time)}</div>
          <p style={{ margin: '8px 0 12px' }}>About {best.crowd}% full, {best.wait} min wait.</p>
          {!bestIsNow && (
            <button className="btn pri" onClick={() => dispatch({ type: 'ADD_REMINDER', time: best.time })}>
              Remind me
            </button>
          )}
        </div>

        <div className="card">
          <h2>Fastest counter</h2>
          <p className="sub">Smart counter pick</p>
          {f ? (
            <>
              <div className="big">{f.name}</div>
              <p style={{ margin: '8px 0 12px' }}>Fastest option right now. See all counters for the full comparison.</p>
            </>
          ) : (
            <p>All counters are closed.</p>
          )}
          <button className="btn" onClick={() => dispatch({ type: 'SET_VIEW', view: 'counters' })}>
            Compare counters
          </button>
        </div>
      </div>

      <div className="card">
        <h2>Latest alerts</h2>
        <p className="sub">Updates as the canteen changes</p>
        <AlertList alerts={now.alerts.slice(0, 4)} />
        <button className="btn" style={{ marginTop: 8 }} onClick={() => dispatch({ type: 'SET_VIEW', view: 'alerts' })}>
          See all alerts
        </button>
      </div>
    </>
  )
}