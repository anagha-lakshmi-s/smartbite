import { useState } from 'react'
import { useSim } from '../store/SimContext'
import { counterStats, formatTime } from '../engine/engine'
import { CounterRow } from '../components/ui'

export default function Counters() {
  const { state, now } = useSim()
  const [sort, setSort] = useState('default')

  let list = counterStats(state, now.crowd)
  if (sort === 'fastest') {
    list = [...list].sort((a, b) => {
      if (a.open !== b.open) return a.open ? -1 : 1
      return (a.wait ?? 999) - (b.wait ?? 999)
    })
  }

  return (
    <>
      {now.fastest && (
        <div className="card best">
          <h2>Recommended: {now.fastest.name}</h2>
          <p className="sub" style={{ color: 'var(--ok)', margin: 0 }}>
            Shortest estimated wait at {formatTime(state.time)}.
          </p>
        </div>
      )}
      <div className="card">
        <h2>Counter queues</h2>
        <p className="sub">Each dot is a person in line. Estimates only.</p>
        <div className="chips" style={{ marginBottom: 6 }}>
          <button className={sort === 'default' ? 'on' : ''} onClick={() => setSort('default')}>Default order</button>
          <button className={sort === 'fastest' ? 'on' : ''} onClick={() => setSort('fastest')}>Fastest first</button>
        </div>
        {list.map((c) => (
          <CounterRow key={c.id} c={c} isFastest={now.fastest && now.fastest.id === c.id} />
        ))}
      </div>
    </>
  )
}