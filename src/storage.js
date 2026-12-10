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

export async function loadRow(userId) {
  const { data, error } = await supabase
    .from('planner_state')
    .select('user_id, display_name, viewer_email, data')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function saveRow(userId, patch) {
  const { error } = await supabase
    .from('planner_state')
    .upsert({ user_id: userId, ...patch, updated_at: new Date().toISOString() })
  if (error) throw error
}

// Планеры, которые другие люди открыли мне для просмотра
export async function loadShared(userId) {
  const { data, error } = await supabase
    .from('planner_state')
    .select('user_id, display_name, data, updated_at')
    .neq('user_id', userId)
  if (error) throw error
  return data ?? []
}
