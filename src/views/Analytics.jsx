import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { useSim } from '../store/SimContext'
import { DAYS, OPEN_HOUR, CLOSE_HOUR } from '../data/sampleData'
import {
  hourlySeries, weeklySeries, counterStats, crowdAt, peakHour, levelOf, formatTime,
} from '../engine/engine'
import { waitTone } from '../components/ui'

// Simulated average crowd for the past six weeks
const HISTORY = [58, 61, 57, 64, 60, 66]

const tick = { fill: 'var(--mute)', fontSize: 11 }

function Tip({ active, payload, label, unit = '', name = 'Value' }) {
  if (!active || !payload || !payload.length) return null
  return (
    <div className="tip">
      <b>{label}</b>
      <div>{name} {payload[0].value}{unit}</div>
    </div>
  )
}

function BarBox({ data, xKey, yKey, colorOf, unit, name, yMax }) {
  return (
    <ResponsiveContainer width="100%" height={210}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" vertical={false} />
        <XAxis dataKey={xKey} tick={tick} stroke="var(--line)" interval={0} />
        <YAxis tick={tick} stroke="var(--line)" unit={unit} domain={yMax ? [0, yMax] : [0, 'auto']} />
        <Tooltip cursor={{ fill: 'var(--accent-soft)' }} content={<Tip unit={unit} name={name} />} />
        <Bar dataKey={yKey} radius={[4, 4, 0, 0]}>
          {data.map((d, i) => <Cell key={i} fill={colorOf(d)} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export default function Analytics() {
  const { state, now } = useSim()

  const hourly = hourlySeries(state, 0)
  const weekly = weeklySeries(state)
  const counters = counterStats(state, now.crowd).map((c) => ({
    ...c, short: c.name.split(' ')[0], waitShown: c.open ? c.wait : 0,
  }))

  const thisWeek = Math.round(weekly.reduce((s, d) => s + d.crowd, 0) / weekly.length)
  const history = [...HISTORY, thisWeek].map((v, i, arr) => ({
    label: i === arr.length - 1 ? 'Now' : `W${i + 1}`, crowd: v,
  }))

  const busiestHour = hourly.reduce((a, b) => (b.crowd > a.crowd ? b : a))
  const quietHour = hourly.reduce((a, b) => (b.crowd < a.crowd ? b : a))
  const busiestDay = weekly.reduce((a, b) => (b.crowd > a.crowd ? b : a))
  const quietDay = weekly.reduce((a, b) => (b.crowd < a.crowd ? b : a))
  const openStats = counters.filter((c) => c.open)
  const slowest = openStats.length
    ? openStats.reduce((a, b) => (b.wait > a.wait ? b : a))
    : null
  const hours = []
  for (let h = OPEN_HOUR; h < CLOSE_HOUR; h++) hours.push(h)

  return (
    <>
      <div className="grid">
        <div className="card">
          <h2>Hourly crowd, today</h2>
          <p className="sub">Colour shows the level: low, moderate or busy</p>
          <BarBox
            data={hourly} xKey="label" yKey="crowd" unit="%" name="Crowd" yMax={100}
            colorOf={(d) => `var(--${levelOf(d.crowd).tone})`}
          />
        </div>
        <div className="card">
          <h2>Weekly pattern</h2>
          <p className="sub">Average crowd by day</p>
          <BarBox
            data={weekly} xKey="day" yKey="crowd" unit="%" name="Average crowd" yMax={100}
            colorOf={() => 'var(--accent)'}
          />
        </div>
      </div>

      <div className="grid">
        <div className="card">
          <h2>Counter performance</h2>
          <p className="sub">Current estimated wait in minutes. Closed counters show 0.</p>
          <BarBox
            data={counters} xKey="short" yKey="waitShown" unit=" min" name="Wait"
            colorOf={(d) => `var(--${d.open ? waitTone(d.wait) : 'bad'})`}
          />
        </div>
        <div className="card">
          <h2>Historical trend</h2>
          <p className="sub">Average crowd per week (simulated history)</p>
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={history} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="label" tick={tick} stroke="var(--line)" />
              <YAxis tick={tick} stroke="var(--line)" unit="%" domain={[0, 100]} />
              <Tooltip content={<Tip unit="%" name="Average crowd" />} />
              <Line
                type="monotone" dataKey="crowd" stroke="var(--accent)" strokeWidth={2.5}
                dot={{ r: 4, fill: 'var(--accent)', stroke: 'var(--surface)', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h2>Peak-hour heatmap</h2>
        <p className="sub">Expected crowd for every day and hour. Darker means busier.</p>
        <div className="scroll-x">
          <div className="heat">
            <span />
            {hours.map((h) => (
              <span className="hh" key={h}>{formatTime(h).replace(':00', '').replace(' ', '')}</span>
            ))}
            {DAYS.map((d, di) => (
              <Row key={d} day={d} di={di} hours={hours} state={state} />
            ))}
          </div>
        </div>
        <div className="legend"><span>Quiet</span><i /><span>Busy</span></div>
      </div>

      <div className="grid">
        <div className="card">
          <h2>Peak hour by day</h2>
          <p className="sub">When each day is at its busiest</p>
          {DAYS.map((d, i) => {
            const p = peakHour(state, i)
            return (
              <div className="row" key={d}>
                <b>{d}{i === 0 ? ' (today)' : ''}</b>
                <span className={`pill ${levelOf(p.crowd).tone}`}>{formatTime(p.time)} · {p.crowd}%</span>
              </div>
            )
          })}
        </div>

        <div className="card">
          <h2>Insights</h2>
          <p className="sub">Plain-language findings from the simulated data</p>
          <div className="fact"><span>Busiest hour today</span><b>{busiestHour.label} ({busiestHour.crowd}%)</b></div>
          <div className="fact"><span>Quietest hour today</span><b>{quietHour.label} ({quietHour.crowd}%)</b></div>
          <div className="fact"><span>Busiest day</span><b>{busiestDay.day} ({busiestDay.crowd}%)</b></div>
          <div className="fact"><span>Quietest day</span><b>{quietDay.day} ({quietDay.crowd}%)</b></div>
          <div className="fact">
            <span>Slowest counter now</span>
            <b>{slowest ? `${slowest.name} (${slowest.wait} min)` : 'None open'}</b>
          </div>
          <div className="fact"><span>This week vs last six</span><b>{thisWeek}% vs {Math.round(HISTORY.reduce((a, b) => a + b, 0) / HISTORY.length)}%</b></div>
        </div>
      </div>
    </>
  )
}

function Row({ day, di, hours, state }) {
  return (
    <>
      <span className="hd">{day}</span>
      {hours.map((h) => {
        const v = crowdAt(state, h + 0.5, di)
        return (
          <span
            className="hc" key={h} title={`${day} ${formatTime(h)}: ${v}%`}
            style={{ background: `color-mix(in srgb, var(--bad) ${v}%, var(--surface))` }}
          >
            {v}
          </span>
        )
      })}
    </>
  )
}