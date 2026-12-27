import { UtensilsCrossed, Sandwich, GlassWater, Pizza, Utensils } from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { levelOf, formatTime } from '../engine/engine'

const ICONS = { UtensilsCrossed, Sandwich, GlassWater, Pizza }

export function CounterIcon({ name, size = 18 }) {
  const Icon = ICONS[name] || Utensils
  return <Icon size={size} aria-hidden="true" />
}

export function Gauge({ value }) {
  const L = 251.3
  const lv = levelOf(value)
  return (
    <svg
      viewBox="0 0 200 118" width="100%" style={{ maxWidth: 240 }}
      role="img" aria-label={`Crowd ${value} percent, ${lv.label}`}
    >
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--line)" strokeWidth="16" strokeLinecap="round" />
      <path
        d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke={`var(--${lv.tone})`}
        strokeWidth="16" strokeLinecap="round" strokeDasharray={`${(L * value) / 100} ${L}`}
      />
      <text x="100" y="92" textAnchor="middle" style={{ font: '700 34px var(--fh)', fill: 'var(--ink)' }}>{value}%</text>
      <text x="100" y="112" textAnchor="middle" style={{ font: '12px var(--fb)', fill: 'var(--mute)' }}>{lv.label} crowd</text>
    </svg>
  )
}

function TrendTip({ active, payload }) {
  if (!active || !payload || !payload.length) return null
  const p = payload[0].payload
  return (
    <div className="tip">
      <b>{p.label}</b>
      <div>Crowd {p.crowd}%</div>
      <div>Wait about {p.wait} min</div>
    </div>
  )
}

export function TrendChart({ data, markH, height = 210 }) {
  const tick = { fill: 'var(--mute)', fontSize: 11 }
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" vertical={false} />
        <XAxis
          dataKey="h" type="number" domain={[9, 17]} ticks={[9, 11, 13, 15, 17]}
          tickFormatter={(h) => formatTime(h).replace(':00', '')} tick={tick} stroke="var(--line)"
        />
        <YAxis domain={[0, 100]} ticks={[0, 35, 70, 100]} tick={tick} stroke="var(--line)" unit="%" />
        <Tooltip content={<TrendTip />} />
        <ReferenceLine y={70} stroke="var(--bad)" strokeDasharray="4 3" />
        {markH != null && <ReferenceLine x={markH} stroke="var(--ink)" strokeDasharray="3 3" />}
        <Area
          type="monotone" dataKey="crowd" stroke="var(--accent)" strokeWidth={2.5}
          fill="var(--accent-soft)" fillOpacity={0.9} dot={false} activeDot={{ r: 5 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function waitTone(w) {
  if (w == null) return 'bad'
  return w <= 3 ? 'ok' : w <= 7 ? 'warn' : 'bad'
}

export function CounterRow({ c, isFastest }) {
  const shown = Math.min(c.queue, 24)
  return (
    <div className="row">
      <div className="lead">
        <span className="ico"><CounterIcon name={c.icon} /></span>
        <div>
          <b>{c.name}</b> {isFastest && <span className="pill ok">Fastest</span>}
          <small>
            {c.open ? `${c.queue} in queue · ${c.speed} sec per person · ${c.servers} staff` : 'Counter closed'}
          </small>
          {c.open && (
            <div className="dots">
              {Array.from({ length: shown }, (_, i) => <i key={i} />)}
              {c.queue > 24 && <small>+{c.queue - 24}</small>}
            </div>
          )}
        </div>
      </div>
      <span className={`pill ${c.open ? waitTone(c.wait) : 'bad'}`}>
        {c.open ? (c.wait === 0 ? 'No wait' : `${c.wait} min`) : 'Closed'}
      </span>
    </div>
  )
}

export function AlertList({ alerts, onRemove }) {
  if (!alerts.length) return <p className="sub">No alerts right now.</p>
  return (
    <>
      {alerts.map((a) => (
        <div className="al" key={a.id}>
          <i className={a.tone} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{a.title}</b>
            <span>{a.text}</span>
          </div>
          {onRemove && a.id.startsWith('rem-') && (
            <button className="btn" onClick={() => onRemove(a.id.slice(4))}>Remove</button>
          )}
        </div>
      ))}
    </>
  )
}