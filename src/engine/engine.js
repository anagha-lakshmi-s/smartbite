import {
  DAYS, DAY_FACTOR, HOURLY_BASE, BREAKS,
  OPEN_HOUR, CLOSE_HOUR, TOTAL_QUEUE_AT_FULL,
} from '../data/sampleData'

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export function formatTime(h) {
  const total = Math.round(h * 60)
  const hh = Math.floor(total / 60)
  const mm = total % 60
  const ap = hh >= 12 ? 'pm' : 'am'
  const h12 = hh % 12 === 0 ? 12 : hh % 12
  return `${h12}:${String(mm).padStart(2, '0')} ${ap}`
}

export function baseCrowd(h) {
  const x = clamp(h, OPEN_HOUR, CLOSE_HOUR) - OPEN_HOUR
  const i = Math.min(HOURLY_BASE.length - 2, Math.floor(x))
  const f = x - i
  return HOURLY_BASE[i] + (HOURLY_BASE[i + 1] - HOURLY_BASE[i]) * f
}

export function breakBoost(h) {
  return BREAKS.reduce((s, b) => (h >= b.start && h < b.end ? s + b.boost : s), 0)
}

export function eventImpact(h, day, events) {
  return events.reduce((s, e) => {
    if (e.day !== day) return s
    const peak = Math.min(35, e.attendees / 12)
    if (h >= e.start && h <= e.end) return s + peak
    if (h >= e.start - 0.5 && h < e.start) return s + peak * 0.6
    return s
  }, 0)
}

export function surgeEffect(h, surge) {
  if (!surge || h < surge.startedAt) return 0
  return surge.amount * Math.max(0, 1 - (h - surge.startedAt) / 1)
}

// Estimated crowd % at hour h on day index `day` (0 = today)
export function crowdAt(state, h, day = 0) {
  const pattern = (baseCrowd(h) + breakBoost(h)) * DAY_FACTOR[day]
  const extra =
    eventImpact(h, day, state.events) + (day === 0 ? surgeEffect(h, state.surge) : 0)
  return clamp(Math.round(pattern + extra + state.adjust), 0, 100)
}

export function levelOf(pct) {
  if (pct < 35) return { label: 'Low', tone: 'ok' }
  if (pct < 70) return { label: 'Moderate', tone: 'warn' }
  return { label: 'Busy', tone: 'bad' }
}

export const openCounters = (state) => state.counters.filter((c) => c.open)

// People in this counter's queue. Closed counters push their share onto the open ones.
export function queueFor(state, c, pct) {
  if (!c.open) return 0
  const shareSum = openCounters(state).reduce((s, x) => s + x.share, 0)
  if (!shareSum) return 0
  return Math.round(((pct / 100) * TOTAL_QUEUE_AT_FULL * c.share) / shareSum)
}

// Estimated wait in minutes (null = closed)
export function waitFor(state, c, pct) {
  if (!c.open) return null
  const q = queueFor(state, c, pct)
  if (q === 0) return 0
  return Math.max(1, Math.round((q * c.speed) / c.servers / 60))
}

export function avgWaitAt(state, pct) {
  const open = openCounters(state)
  if (!open.length) return 0
  const total = open.reduce((s, c) => s + waitFor(state, c, pct), 0)
  return Math.round(total / open.length)
}

export function fastestCounter(state, pct) {
  const open = openCounters(state)
  if (!open.length) return null
  return [...open].sort(
    (a, b) =>
      waitFor(state, a, pct) - waitFor(state, b, pct) ||
      queueFor(state, a, pct) - queueFor(state, b, pct)
  )[0]
}

// Best slots on a day for a wait you can accept
export function bestTimes(state, day, maxWait, limit = 4, from = OPEN_HOUR) {
  const out = []
  for (let t = from; t <= CLOSE_HOUR - 0.5 + 1e-9; t += 0.5) {
    const crowd = crowdAt(state, t, day)
    const wait = avgWaitAt(state, crowd)
    if (wait <= maxWait) out.push({ time: t, crowd, wait })
  }
  return out
    .sort((a, b) => a.wait - b.wait || a.crowd - b.crowd || a.time - b.time)
    .slice(0, limit)
}

// Quietest moment from the current simulated time onward
export function bestTimeFromNow(state) {
  let best = { time: state.time, crowd: crowdAt(state, state.time) }
  for (let t = state.time; t <= CLOSE_HOUR - 0.5 + 1e-9; t += 0.25) {
    const crowd = crowdAt(state, t)
    if (crowd < best.crowd) best = { time: t, crowd }
  }
  return { ...best, wait: avgWaitAt(state, best.crowd) }
}

export function peakHour(state, day = 0) {
  let peak = { time: OPEN_HOUR, crowd: -1 }
  for (let t = OPEN_HOUR; t < CLOSE_HOUR; t += 0.25) {
    const crowd = crowdAt(state, t, day)
    if (crowd > peak.crowd) peak = { time: t, crowd }
  }
  return peak
}

// Chart data
export function trendSeries(state, day = 0, step = 0.25) {
  const out = []
  for (let h = OPEN_HOUR; h <= CLOSE_HOUR + 1e-9; h += step) {
    const crowd = crowdAt(state, h, day)
    out.push({ h, label: formatTime(h), crowd, wait: avgWaitAt(state, crowd) })
  }
  return out
}

export function hourlySeries(state, day = 0) {
  const out = []
  for (let h = OPEN_HOUR; h < CLOSE_HOUR; h++) {
    out.push({ h, label: formatTime(h).replace(':00', ''), crowd: crowdAt(state, h, day) })
  }
  return out
}

export function weeklySeries(state) {
  return DAYS.map((d, i) => {
    let sum = 0
    let n = 0
    for (let h = OPEN_HOUR; h < CLOSE_HOUR; h++) { sum += crowdAt(state, h, i); n++ }
    return { day: d, crowd: Math.round(sum / n) }
  })
}

export function counterStats(state, pct) {
  return state.counters.map((c) => ({
    ...c,
    queue: queueFor(state, c, pct),
    wait: waitFor(state, c, pct),
  }))
}

export function buildAlerts(state) {
  const alerts = []
  const cr = crowdAt(state, state.time)
  const f = fastestCounter(state, cr)

  if (cr >= 70) {
    alerts.push({ id: 'high', tone: 'bad', title: 'Crowd is building',
      text: `Crowd is at ${cr}%. Expect about ${avgWaitAt(state, cr)} min at most counters.` })
  } else if (cr < 35) {
    alerts.push({ id: 'low', tone: 'ok', title: 'Quiet period',
      text: `Only ${cr}% full. A good time to go now.` })
  }

  if (cr > 40) {
    for (let t = state.time + 0.25; t <= CLOSE_HOUR; t += 0.25) {
      if (crowdAt(state, t) <= 40) {
        alerts.push({ id: 'easing', tone: 'ok', title: 'Crowd easing',
          text: `Expected to drop to about ${crowdAt(state, t)}% by ${formatTime(t)}.` })
        break
      }
    }
  }

  state.events.forEach((e) => {
    if (e.day === 0 && e.start - state.time <= 1.5 && e.end > state.time) {
      alerts.push({ id: `ev-${e.id}`, tone: 'warn', title: `Event: ${e.name}`,
        text: `Runs ${formatTime(e.start)} to ${formatTime(e.end)} with about ${e.attendees} attendees. Expect extra crowding.` })
    }
  })

  state.counters.forEach((c) => {
    if (!c.open) {
      alerts.push({ id: `closed-${c.id}`, tone: 'bad', title: `${c.name} is closed`,
        text: 'Queues at the other counters will run longer.' })
    } else if (c.speed >= 70) {
      alerts.push({ id: `slow-${c.id}`, tone: 'warn', title: `${c.name} is slow`,
        text: `Service is taking about ${c.speed} sec per person.` })
    }
  })

  if (f) {
    alerts.push({ id: 'fastest', tone: 'info', title: 'Fastest counter',
      text: `${f.name} is about ${waitFor(state, f, cr)} min right now.` })
  }

  state.reminders.forEach((r) => {
    alerts.push({ id: `rem-${r.id}`, tone: 'info', title: 'Visit reminder',
      text: `Planned visit at ${formatTime(r.time)}. Expected wait ${avgWaitAt(state, crowdAt(state, r.time))} min.` })
  })

  return alerts
}