export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const DAY_FACTOR = [1, 0.95, 1, 0.9, 0.75, 0.3]

export const OPEN_HOUR = 9
export const CLOSE_HOUR = 17

// Typical crowd % at 9:00, 10:00 ... 17:00 (simulated historical pattern)
export const HOURLY_BASE = [20, 30, 45, 80, 70, 40, 28, 18, 12]

// College break schedule: extra crowd while a break is on
export const BREAKS = [
  { name: 'Short break', start: 10.75, end: 11.25, boost: 10 },
  { name: 'Lunch break', start: 12.5, end: 13.5, boost: 10 },
  { name: 'Tea break', start: 15.25, end: 15.5, boost: 6 },
]

// People in all queues together when the canteen is 100% crowded
export const TOTAL_QUEUE_AT_FULL = 90

export const INITIAL_COUNTERS = [
  { id: 'main', name: 'Main meals', icon: 'UtensilsCrossed', share: 0.34, speed: 50, servers: 2, open: true },
  { id: 'snacks', name: 'Snacks', icon: 'Sandwich', share: 0.24, speed: 25, servers: 1, open: true },
  { id: 'juice', name: 'Juice', icon: 'GlassWater', share: 0.14, speed: 20, servers: 1, open: true },
  { id: 'fast', name: 'Fast food', icon: 'Pizza', share: 0.28, speed: 55, servers: 2, open: true },
]

export const INITIAL_EVENTS = [
  { id: 'e1', name: 'Tech fest talk', day: 0, start: 13, end: 14, attendees: 240 },
]

export const INITIAL_STATE = {
  role: 'student',
  view: 'dashboard',
  time: 11.5, // simulated clock, in hours (11.5 = 11:30 am)
  adjust: 0, // admin crowd adjustment, -40 to +40
  surge: null, // { amount, startedAt }
  counters: INITIAL_COUNTERS,
  events: INITIAL_EVENTS,
  reminders: [], // [{ id, time }] for today
}