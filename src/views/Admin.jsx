import { useMemo, useState } from 'react'
import { useSim } from '../store/SimContext'
import { DAYS, OPEN_HOUR, CLOSE_HOUR } from '../data/sampleData'
import { crowdAt, avgWaitAt, formatTime, trendSeries, levelOf } from '../engine/engine'
import { TrendChart, CounterIcon } from '../components/ui'

function toHours(v) {
  const [h, m] = v.split(':').map(Number)
  return h + m / 60
}

export default function Admin() {
  const { state, dispatch, now } = useSim()

  const [form, setForm] = useState({
    name: '', attendees: '300', day: 0, start: '12:30', end: '13:30',
  })
  const [error, setError] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)

  const set = (patch) => { setForm({ ...form, ...patch }); setError('') }

  // Check the form. Used for the live preview and again when adding.
  function check() {
    const name = form.name.trim()
    const attendees = Number(form.attendees)
    if (!name) return { error: 'Enter an event name.' }
    if (!(attendees >= 10)) return { error: 'Enter at least 10 attendees.' }
    if (!form.start || !form.end) return { error: 'Choose a start and end time.' }
    const start = toHours(form.start)
    const end = toHours(form.end)
    if (end <= start) return { error: 'End time must be after the start time.' }
    if (start < OPEN_HOUR || end > CLOSE_HOUR) return { error: 'Events must fall between 9:00 am and 5:00 pm.' }
    return { draft: { name, attendees, day: form.day, start, end } }
  }

  const result = check()
  const draft = result.draft || null

  const hypothetical = useMemo(
    () => (draft ? { ...state, events: [...state.events, { id: 'draft', ...draft }] } : state),
    [state, draft]
  )
  const chartData = useMemo(() => trendSeries(hypothetical, form.day), [hypothetical, form.day])

  function addEvent() {
    const r = check()
    if (r.error) { setError(r.error); return }
    dispatch({ type: 'ADD_EVENT', event: r.draft })
    setForm({ ...form, name: '' })
    setError('')
  }

  const before = draft ? crowdAt(state, draft.start, draft.day) : null
  const after = draft ? crowdAt(hypothetical, draft.start, draft.day) : null
  const waitBefore = draft ? avgWaitAt(state, before) : null
  const waitAfter = draft ? avgWaitAt(hypothetical, after) : null

  return (
    <>
      <div className="grid">
        <div className="card">
          <h2>Simulation control room</h2>
          <p className="sub">Every change here updates all other screens at once</p>

          <div className="tiles">
            <div className="tile"><small>Crowd now</small><b>{now.crowd}%</b></div>
            <div className="tile"><small>Average wait</small><b>{now.avgWait} min</b></div>
          </div>
          <p style={{ margin: '10px 0 0' }}><span className={`pill ${now.level.tone}`}>{now.level.label}</span></p>

          <label htmlFor="adj">Crowd level adjustment <b>{state.adjust > 0 ? '+' : ''}{state.adjust}</b></label>
          <input
            id="adj" type="range" min="-40" max="40" step="1" value={state.adjust}
            onChange={(e) => dispatch({ type: 'SET_ADJUST', value: e.target.value })}
          />

          <div className="chips" style={{ marginTop: 12 }}>
            <button className="btn pri" style={{ borderRadius: 9 }} onClick={() => dispatch({ type: 'TRIGGER_SURGE' })}>
              Sudden surge
            </button>
            {state.surge && (
              <button className="btn" style={{ borderRadius: 9 }} onClick={() => dispatch({ type: 'CLEAR_SURGE' })}>
                Clear surge
              </button>
            )}
          </div>
          {state.surge && (
            <p className="sub" style={{ margin: '8px 0 0' }}>
              Surge started at {formatTime(state.surge.startedAt)} and fades over about an hour.
            </p>
          )}

          <label htmlFor="tm">Simulated time <b>{formatTime(state.time)}</b></label>
          <input
            id="tm" type="range" min="9" max="17" step="0.25" value={state.time}
            onChange={(e) => dispatch({ type: 'SET_TIME', value: e.target.value })}
          />
          <div className="chips" style={{ marginTop: 10 }}>
            <button onClick={() => dispatch({ type: 'ADVANCE_TIME', delta: 0.25 })}>+15 min</button>
            <button onClick={() => dispatch({ type: 'ADVANCE_TIME', delta: 0.5 })}>+30 min</button>
            <button onClick={() => dispatch({ type: 'ADVANCE_TIME', delta: 1 })}>+1 hour</button>
            <button onClick={() => dispatch({ type: 'RESET_TIME' })}>Reset time</button>
          </div>
        </div>

        <div className="card">
          <h2>Counters</h2>
          <p className="sub">Open, close and tune each counter</p>
          {state.counters.map((c) => (
            <div key={c.id} style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}>
              <div className="row" style={{ border: 0, padding: 0 }}>
                <div className="lead">
                  <span className="ico"><CounterIcon name={c.icon} /></span>
                  <b>{c.name}</b>
                </div>
                <button
                  className={`btn ${c.open ? '' : 'dng'}`}
                  onClick={() => dispatch({ type: 'TOGGLE_COUNTER', id: c.id })}
                >
                  {c.open ? 'Close counter' : 'Open counter'}
                </button>
              </div>

              <label htmlFor={`spd-${c.id}`}>Service time <b>{c.speed} sec per person</b></label>
              <input
                id={`spd-${c.id}`} type="range" min="15" max="90" step="1" value={c.speed}
                onChange={(e) => dispatch({ type: 'SET_SPEED', id: c.id, value: e.target.value })}
              />

              <div className="chips" style={{ marginTop: 8, alignItems: 'center' }}>
                <span style={{ color: 'var(--mute)', fontSize: 12 }}>Staff at counter</span>
                <button onClick={() => c.servers > 1 && dispatch({ type: 'SET_SERVERS', id: c.id, value: c.servers - 1 })} aria-label={`Fewer staff at ${c.name}`}>−</button>
                <b>{c.servers}</b>
                <button onClick={() => c.servers < 4 && dispatch({ type: 'SET_SERVERS', id: c.id, value: c.servers + 1 })} aria-label={`More staff at ${c.name}`}>+</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid">
        <div className="card">
          <h2>Event Impact Simulator</h2>
          <p className="sub">Add a college event and preview its effect before saving</p>

          <label htmlFor="en" style={{ marginTop: 0 }}>Event name</label>
          <input id="en" type="text" placeholder="Annual day rehearsal" value={form.name}
            onChange={(e) => set({ name: e.target.value })} />

          <label htmlFor="ea">Expected attendees</label>
          <input id="ea" type="number" min="10" max="2000" value={form.attendees}
            onChange={(e) => set({ attendees: e.target.value })} />

          <label>Day</label>
          <div className="chips">
            {DAYS.map((d, i) => (
              <button key={d} className={form.day === i ? 'on' : ''} onClick={() => set({ day: i })}>{d}</button>
            ))}
          </div>

          <div className="grid" style={{ gap: 10 }}>
            <div>
              <label htmlFor="es">Start</label>
              <input id="es" type="time" value={form.start} onChange={(e) => set({ start: e.target.value })} />
            </div>
            <div>
              <label htmlFor="ee">End</label>
              <input id="ee" type="time" value={form.end} onChange={(e) => set({ end: e.target.value })} />
            </div>
          </div>

          {error && <p style={{ color: 'var(--bad)', margin: '10px 0 0' }}>{error}</p>}
          <div className="chips" style={{ marginTop: 12 }}>
            <button className="btn pri" style={{ borderRadius: 9 }} onClick={addEvent}>Add event</button>
          </div>
        </div>

        <div className="card">
          <h2>Impact preview</h2>
          <p className="sub">
            {draft
              ? `${DAYS[form.day]} at the event start, ${formatTime(draft.start)}`
              : 'Fill in the form to see the expected effect.'}
          </p>
          {draft && (
            <div className="tiles" style={{ marginBottom: 12 }}>
              <div className="tile"><small>Crowd</small><b>{before}% → {after}%</b></div>
              <div className="tile"><small>Average wait</small><b>{waitBefore} → {waitAfter} min</b></div>
            </div>
          )}
          {draft && (
            <p style={{ margin: '0 0 8px' }}>
              <span className={`pill ${levelOf(after).tone}`}>{levelOf(after).label} at the start</span>
            </p>
          )}
          <TrendChart data={chartData} markH={draft ? draft.start : null} />
        </div>
      </div>

      <div className="card">
        <h2>Scheduled events</h2>
        <p className="sub">These feed the predictions, alerts and analytics</p>
        {state.events.length === 0 && <p className="sub">No events yet. Add one above.</p>}
        {state.events.map((e) => (
          <div className="row" key={e.id}>
            <div>
              <b>{e.name}</b>
              <small>
                {DAYS[e.day]} · {formatTime(e.start)} to {formatTime(e.end)} · {e.attendees} attendees ·
                adds about {Math.round(Math.min(35, e.attendees / 12))} points
              </small>
            </div>
            <button className="btn dng" onClick={() => dispatch({ type: 'REMOVE_EVENT', id: e.id })}>Remove</button>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Start over</h2>
        <p className="sub">Puts the time, counters, events and reminders back to the sample data.</p>
        {!confirmReset ? (
          <button className="btn dng" onClick={() => setConfirmReset(true)}>Reset everything</button>
        ) : (
          <div className="chips">
            <button className="btn dng" onClick={() => { dispatch({ type: 'RESET_ALL' }); setConfirmReset(false) }}>
              Confirm reset
            </button>
            <button className="btn" onClick={() => setConfirmReset(false)}>Cancel</button>
          </div>
        )}
      </div>
    </>
  )
}