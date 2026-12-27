import { useMemo, useState } from 'react'
import { useSim } from '../store/SimContext'
import { DAYS, DAY_FACTOR, OPEN_HOUR } from '../data/sampleData'
import {
  crowdAt, levelOf, avgWaitAt, trendSeries, bestTimes, counterStats,
  baseCrowd, breakBoost, eventImpact, surgeEffect, formatTime,
} from '../engine/engine'
import { TrendChart, CounterRow } from '../components/ui'

export default function Predict() {
  const { state, dispatch } = useSim()
  const [day, setDay] = useState(0)
  const [time, setTime] = useState(() => Math.round(state.time * 4) / 4)
  const [maxWait, setMaxWait] = useState(8)

  const crowd = crowdAt(state, time, day)
  const level = levelOf(crowd)
  const wait = avgWaitAt(state, crowd)
  const data = useMemo(() => trendSeries(state, day), [state, day])
  const from = day === 0 ? Math.ceil(state.time * 2) / 2 : OPEN_HOUR
  const slots = bestTimes(state, day, maxWait, 4, from)
  const stats = counterStats(state, crowd)

  const base = Math.round(baseCrowd(time))
  const brk = breakBoost(time)
  const ev = Math.round(eventImpact(time, day, state.events))
  const surge = day === 0 ? Math.round(surgeEffect(time, state.surge)) : 0

  return (
    <>
      <div className="grid">
        <div className="card">
          <h2>Crowd Prediction Studio</h2>
          <p className="sub">Pick a day and time to see the expected crowd</p>
          <div className="chips">
            {DAYS.map((d, i) => (
              <button key={d} className={day === i ? 'on' : ''} onClick={() => setDay(i)}>
                {d}{i === 0 ? ' (today)' : ''}
              </button>
            ))}
          </div>
          <label htmlFor="pt">Time <b>{formatTime(time)}</b></label>
          <input id="pt" type="range" min="9" max="17" step="0.25" value={time}
            onChange={(e) => setTime(Number(e.target.value))} />
          <div className="tiles" style={{ marginTop: 14 }}>
            <div className="tile"><small>Predicted crowd</small><b>{crowd}%</b></div>
            <div className="tile"><small>Predicted wait</small><b>{wait} min</b></div>
          </div>
          <p style={{ margin: '10px 0 0' }}><span className={`pill ${level.tone}`}>{level.label}</span></p>
        </div>

        <div className="card">
          <h2>Why this estimate</h2>
          <p className="sub">The rules behind the number</p>
          <div className="fact"><span>Usual pattern at this hour</span><b>{base}%</b></div>
          {brk > 0 && <div className="fact"><span>College break</span><b>+{brk}</b></div>}
          <div className="fact"><span>{DAYS[day]} weekday factor</span><b>×{DAY_FACTOR[day]}</b></div>
          {ev > 0 && <div className="fact"><span>Event on campus</span><b>+{ev}</b></div>}
          {surge > 0 && <div className="fact"><span>Sudden surge</span><b>+{surge}</b></div>}
          {state.adjust !== 0 && <div className="fact"><span>Admin adjustment</span><b>{state.adjust > 0 ? '+' : ''}{state.adjust}</b></div>}
        </div>
      </div>

      <div className="card">
        <h2>Predicted crowd, {DAYS[day]}</h2>
        <p className="sub">The line marks your chosen time. Dashed red is the busy level.</p>
        <TrendChart data={data} markH={time} />
      </div>

      <div className="grid">
        <div className="card">
          <h2>Smart Visit Planner</h2>
          <p className="sub">Best slots on {DAYS[day]} that fit your patience</p>
          <label htmlFor="mw">Longest wait I accept <b>{maxWait} min</b></label>
          <input id="mw" type="range" min="2" max="20" step="1" value={maxWait}
            onChange={(e) => setMaxWait(Number(e.target.value))} />
          <div style={{ marginTop: 8 }}>
            {slots.length === 0 && <p className="sub">No slot fits. Raise your limit a little.</p>}
            {slots.map((s) => {
              const have = state.reminders.some((r) => r.time === s.time)
              return (
                <div className="row" key={s.time}>
                  <div><b>{formatTime(s.time)}</b><small>About {s.wait} min wait · {s.crowd}% full</small></div>
                  {day === 0 ? (
                    <button className="btn" disabled={have}
                      onClick={() => dispatch({ type: 'ADD_REMINDER', time: s.time })}>
                      {have ? 'Reminder set' : 'Remind me'}
                    </button>
                  ) : <span className="pill">Plan ahead</span>}
                </div>
              )
            })}
          </div>
        </div>

        <div className="card">
          <h2>Counters at {formatTime(time)}</h2>
          <p className="sub">Forecast for each counter</p>
          {stats.map((c) => <CounterRow key={c.id} c={c} />)}
        </div>
      </div>
    </>
  )
}