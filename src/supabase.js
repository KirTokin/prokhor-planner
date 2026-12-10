import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Без ключей сайт работает локально (данные в браузере).
export const supabase = url && key ? createClient(url, key) : null
