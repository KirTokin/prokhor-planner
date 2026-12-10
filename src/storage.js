import { supabase } from './supabase'

const LOCAL_KEY = 'prokhor-planner-v2'

export const ymd = (d) => d.toLocaleDateString('sv-SE') // YYYY-MM-DD
export const today = () => ymd(new Date())

export const defaultState = () => ({
  entries: [], // { id, date, start:'HH:MM', end:'HH:MM', cat, note, bookId?, pages?, exercises?:[{name,sets,reps,weight}] }
  sleep: {}, // { 'YYYY-MM-DD' (утро пробуждения): { bed:'HH:MM', asleep:'HH:MM', wake:'HH:MM' } }
  books: [], // { id, title, author, pages, status: 'reading'|'done'|'want', rating, notes }
})

export function loadLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    return raw ? { ...defaultState(), ...JSON.parse(raw) } : defaultState()
  } catch {
    return defaultState()
  }
}

export function saveLocal(state) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(state))
}

const COLS = 'user_id, display_name, data, version, updated_at'

// Все планеры, которые мне видны: мой и (для админа) всех остальных
export async function loadAll() {
  const { data, error } = await supabase.from('planner_state').select(COLS)
  if (error) throw error
  return data ?? []
}

export async function isAdmin() {
  const { data, error } = await supabase.rpc('is_admin')
  return !error && data === true
}

export class Conflict extends Error {}

// Сохранение с защитой от затирания: пишем, только если версия в базе та же,
// что мы загрузили. Иначе кто-то (брат с другого устройства) уже поменял данные.
export async function saveRow(userId, version, patch) {
  const now = new Date().toISOString()
  if (version == null) {
    const { data, error } = await supabase
      .from('planner_state')
      .insert({ user_id: userId, ...patch, version: 1, updated_at: now })
      .select(COLS)
      .single()
    if (error) throw error.code === '23505' ? new Conflict() : error
    return data
  }
  const { data, error } = await supabase
    .from('planner_state')
    .update({ ...patch, version: version + 1, updated_at: now })
    .eq('user_id', userId)
    .eq('version', version)
    .select(COLS)
  if (error) throw error
  if (!data.length) throw new Conflict()
  return data[0]
}
