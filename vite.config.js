import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Берём адрес и публичный ключ Supabase из любых привычных имён переменных:
// свои VITE_*, а также те, что сама добавляет интеграция Supabase в Vercel.
// Секретный service_role ключ сюда намеренно НЕ попадает.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  const pick = (...names) => names.map((n) => env[n]).find(Boolean) ?? ''
  const url = pick('VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL')
  const key = pick(
    'VITE_SUPABASE_ANON_KEY',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_ANON_KEY',
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    'SUPABASE_PUBLISHABLE_KEY'
  )
  return {
    plugins: [react()],
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(url),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(key),
    },
  }
})
