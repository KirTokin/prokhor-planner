import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { defaultState, loadLocal, loadRow, loadShared, saveLocal, saveRow, today } from './storage'
import Day from './tabs/Day'
import Books from './tabs/Books'
import Sport from './tabs/Sport'
import Stats from './tabs/Stats'
import Profile from './tabs/Profile'
import Login from './Login'

const TABS = [
  { id: 'day', label: 'День', emoji: '🕒' },
  { id: 'books', label: 'Книги', emoji: '📚' },
  { id: 'sport', label: 'Спорт', emoji: '💪' },
  { id: 'stats', label: 'Итоги', emoji: '📊' },
  { id: 'profile', label: 'Профиль', emoji: '👤' },
]

export default function App() {
  const [session, setSession] = useState(null)
  const [authReady, setAuthReady] = useState(!supabase)
  const [state, setState] = useState(null)
  const [meta, setMeta] = useState({ display_name: '', viewer_email: '' })
  const [shared, setShared] = useState([]) // чужие планеры, открытые мне
  const [viewing, setViewing] = useState(null) // user_id чужого планера или null (мой)
  const [tab, setTab] = useState('day')
  const [date, setDate] = useState(today())
  const [syncStatus, setSyncStatus] = useState(supabase ? 'idle' : 'local')
  const saveTimer = useRef(null)
  const loaded = useRef(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    loaded.current = false
    if (!supabase) {
      setState(loadLocal())
      loaded.current = true
      return
    }
    if (!session) return
    const uid = session.user.id
    Promise.all([loadRow(uid), loadShared(uid)])
      .then(([row, others]) => {
        setState(row ? { ...defaultState(), ...row.data } : defaultState())
        setMeta({ display_name: row?.display_name ?? '', viewer_email: row?.viewer_email ?? '' })
        setShared(others)
        // Админ без своих записей сразу видит планер брата
        const mine = row?.data?.entries?.length ?? 0
        if (others.length && !mine) setViewing(others[0].user_id)
        loaded.current = true
      })
      .catch(() => {
        setSyncStatus('error')
        setState(loadLocal())
      })
  }, [session])

  // Автосохранение
  useEffect(() => {
    if (!state || !loaded.current) return
    saveLocal(state)
    if (!supabase || !session) return
    setSyncStatus('saving')
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      saveRow(session.user.id, {
        data: state,
        display_name: meta.display_name.trim() || null,
        viewer_email: meta.viewer_email.trim().toLowerCase() || null,
      })
        .then(() => setSyncStatus('saved'))
        .catch(() => setSyncStatus('error'))
    }, 800)
  }, [state, meta, session])

  // Обновлять чужой планер раз в минуту, пока смотрю его
  useEffect(() => {
    if (!viewing || !session) return
    const t = setInterval(() => loadShared(session.user.id).then(setShared).catch(() => {}), 60000)
    return () => clearInterval(t)
  }, [viewing, session])

  if (!authReady) return <div className="center">Загрузка…</div>
  if (supabase && !session) return <Login />
  if (!state) return <div className="center">Загрузка…</div>

  const other = viewing ? shared.find((s) => s.user_id === viewing) : null
  const shown = other ? { ...defaultState(), ...other.data } : state
  const readOnly = !!other
  const update = readOnly ? () => {} : (fn) => setState((s) => fn(structuredClone(s)))
  const props = { state: shown, update, readOnly, date, setDate }

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>{other ? `Планер: ${other.display_name || 'без имени'}` : meta.display_name ? `Планер: ${meta.display_name}` : 'Мой планер'}</h1>
          {other && <div className="muted small">Только просмотр · обновлено {new Date(other.updated_at).toLocaleString('ru-RU')}</div>}
        </div>
        {shared.length > 0 && (
          <select value={viewing ?? ''} onChange={(e) => setViewing(e.target.value || null)}>
            <option value="">Мой планер</option>
            {shared.map((s) => (
              <option key={s.user_id} value={s.user_id}>
                {s.display_name || 'Без имени'}
              </option>
            ))}
          </select>
        )}
      </header>

      <main>
        {tab === 'day' && <Day {...props} />}
        {tab === 'books' && <Books {...props} />}
        {tab === 'sport' && <Sport {...props} />}
        {tab === 'stats' && <Stats {...props} />}
        {tab === 'profile' && (
          <Profile meta={meta} setMeta={setMeta} session={session} readOnly={readOnly} onSignOut={() => supabase.auth.signOut()} />
        )}
      </main>

      <footer className="sync muted">
        {syncStatus === 'local' && 'Данные хранятся только в этом браузере (база не подключена)'}
        {syncStatus === 'saving' && 'Сохраняю…'}
        {syncStatus === 'saved' && 'Сохранено в облаке ✓'}
        {syncStatus === 'error' && 'Не удалось синхронизировать, данные сохранены локально'}
      </footer>

      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <span>{t.emoji}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
