import { useState } from 'react'
import { supabase } from './supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('in')
  const [msg, setMsg] = useState('')

  async function submit(e) {
    e.preventDefault()
    setMsg('')
    const fn = mode === 'in' ? supabase.auth.signInWithPassword : supabase.auth.signUp
    const { error } = await fn.call(supabase.auth, { email, password })
    if (error) setMsg(translate(error.message))
    else if (mode === 'up') setMsg('Готово! Если пришло письмо, подтверди почту и войди.')
  }

  return (
    <div className="center">
      <form className="card login" onSubmit={submit}>
        <h1>Планер Прохора</h1>
        <input type="email" placeholder="Почта" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input
          type="password"
          placeholder="Пароль"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />
        <button className="primary">{mode === 'in' ? 'Войти' : 'Создать аккаунт'}</button>
        <button type="button" className="link" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти'}
        </button>
        {msg && <p className="muted">{msg}</p>}
      </form>
    </div>
  )
}

function translate(m) {
  const t = m.toLowerCase()
  if (t.includes('invalid login')) return 'Неверная почта или пароль.'
  if (t.includes('email not confirmed')) return 'Почта не подтверждена. Открой письмо от Supabase и перейди по ссылке.'
  if (t.includes('rate limit')) return 'Слишком много попыток. Подожди немного или попроси выключить подтверждение почты в Supabase.'
  if (t.includes('sending confirmation')) return 'База не смогла отправить письмо с подтверждением. Нужно выключить «Confirm email» в Supabase.'
  if (t.includes('already registered')) return 'Такая почта уже зарегистрирована, нажми «Войти».'
  if (t.includes('failed to fetch')) return 'Нет связи с базой. Проверь интернет.'
  return m
}
