export const CATS = {
  study: { label: 'Учёба', emoji: '🎓', color: '#60a5fa', useful: true },
  homework: { label: 'Уроки', emoji: '✏️', color: '#3b82f6', useful: true },
  work: { label: 'Работа', emoji: '💼', color: '#0ea5e9', useful: true },
  reading: { label: 'Чтение', emoji: '📚', color: '#a78bfa', useful: true },
  sport: { label: 'Спорт', emoji: '💪', color: '#34d399', useful: true },
  self: { label: 'Развитие', emoji: '🧠', color: '#22d3ee', useful: true },
  road: { label: 'Дорога', emoji: '🚌', color: '#94a3b8' },
  cooking: { label: 'Готовка', emoji: '🍳', color: '#fbbf24', useful: true },
  cleaning: { label: 'Уборка', emoji: '🧹', color: '#f59e0b', useful: true },
  food: { label: 'Еда', emoji: '🍽️', color: '#fcd34d' },
  hygiene: { label: 'Душ / сборы', emoji: '🚿', color: '#cbd5e1' },
  friends: { label: 'С друзьями', emoji: '🧑‍🤝‍🧑', color: '#f472b6' },
  family: { label: 'С семьёй', emoji: '🏠', color: '#fb7185' },
  videos: { label: 'Видосики', emoji: '📱', color: '#ef4444', screen: true },
  games: { label: 'Игры', emoji: '🎮', color: '#dc2626', screen: true },
  social: { label: 'Соцсети', emoji: '💬', color: '#b91c1c', screen: true },
  rest: { label: 'Отдых', emoji: '🛋️', color: '#818cf8' },
  other: { label: 'Другое', emoji: '📌', color: '#64748b' },
}
export const SLEEP_COLOR = '#312e81'
export const LOST_COLOR = '#3f3f46'

export const toMin = (hhmm) => {
  if (!hhmm) return null
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
export const nowHHMM = () => new Date().toTimeString().slice(0, 5)

// Длительность в минутах, с учётом перехода через полночь
export const span = (start, end) => {
  const a = toMin(start)
  const b = toMin(end)
  if (a == null || b == null) return 0
  return b >= a ? b - a : b + 1440 - a
}

export const fmt = (min) => {
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  if (!h) return `${m} мин`
  return m ? `${h} ч ${m} мин` : `${h} ч`
}

export function sleepOf(state, date) {
  const s = state.sleep[date]
  if (!s) return null
  return {
    ...s,
    total: span(s.asleep || s.bed, s.wake),
    inBed: span(s.bed || s.asleep, s.wake), // для учёта времени: от «лёг» до «проснулся»
    fallAsleep: s.bed && s.asleep ? span(s.bed, s.asleep) : 0,
  }
}

// Итоги дня: минуты по категориям, сон, «потерянное» (неучтённое) время
export function daySummary(state, date, isToday) {
  const byCat = {}
  let tracked = 0
  for (const e of state.entries) {
    if (e.date !== date) continue
    const m = span(e.start, e.end)
    byCat[e.cat] = (byCat[e.cat] || 0) + m
    tracked += m
  }
  const sl = sleepOf(state, date)
  // Сон, отмеченный утром этого дня, считается только после полуночи
  let sleepToday = sl ? Math.min(sl.inBed, toMin(sl.wake) ?? 0) : 0
  // ...а то, что до полуночи, засчитывается в предыдущий день
  const next = new Date(date + 'T00:00')
  next.setDate(next.getDate() + 1)
  const nsl = sleepOf(state, next.toLocaleDateString('sv-SE'))
  if (nsl) sleepToday += nsl.inBed - Math.min(nsl.inBed, toMin(nsl.wake) ?? 0)
  const dayLen = isToday ? toMin(nowHHMM()) : 1440
  const lost = Math.max(0, dayLen - tracked - sleepToday)
  const useful = Object.entries(byCat).reduce((s, [c, m]) => s + (CATS[c]?.useful ? m : 0), 0)
  const screen = Object.entries(byCat).reduce((s, [c, m]) => s + (CATS[c]?.screen ? m : 0), 0)
  return { byCat, tracked, sleep: sleepToday, sleepInfo: sl, lost, useful, screen, dayLen }
}

export const uid = () => Math.random().toString(36).slice(2, 10)

export function lastDays(n) {
  const out = []
  const d = new Date()
  d.setDate(d.getDate() - (n - 1))
  for (let i = 0; i < n; i++) {
    out.push(d.toLocaleDateString('sv-SE'))
    d.setDate(d.getDate() + 1)
  }
  return out
}

export const shortDay = (date) => new Date(date + 'T00:00').toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric' })
