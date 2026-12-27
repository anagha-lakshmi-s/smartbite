import { useState } from 'react'
import { useSim } from '../store/SimContext'
import { AlertList } from '../components/ui'

const FILTERS = [
  ['all', 'All'],
  ['attention', 'Needs attention'],
  ['good', 'Good news'],
  ['info', 'Info and reminders'],
]
const GROUP = { bad: 'attention', warn: 'attention', ok: 'good', info: 'info' }

export default function Alerts() {
  const { dispatch, now } = useSim()
  const [filter, setFilter] = useState('all')
  const list = now.alerts.filter((a) => filter === 'all' || GROUP[a.tone] === filter)

  return (
    <div className="card">
      <h2>Alerts and notifications</h2>
      <p className="sub">Generated from the simulated canteen. They change when the crowd, counters or events change.</p>
      <div className="chips" style={{ marginBottom: 6 }}>
        {FILTERS.map(([id, label]) => (
          <button key={id} className={filter === id ? 'on' : ''} onClick={() => setFilter(id)}>{label}</button>
        ))}
      </div>
      <AlertList alerts={list} onRemove={(id) => dispatch({ type: 'REMOVE_REMINDER', id })} />
    </div>
  )
}