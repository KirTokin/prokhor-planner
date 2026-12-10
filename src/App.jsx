import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { Conflict, defaultState, isAdmin, loadAll, loadLocal, saveLocal, saveRow, today } from './storage'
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

const clone = (x) => structuredClone(x)
const replay = (data, fns) => fns.reduce((s, fn) => fn(clone(s)), { ...defaultState(), ...(data ?? {}) })

export default function App() {
  const [session, setSession] = useState(null)
  const [authReady, setAuthReady] = useState(!supabase)
  const [admin, setAdmin] = useState(false)
  const [rows, setRows] = useState(null) // { userId: row из базы }
  const [drafts, setDrafts] = useState({}) // { userId: данные с ещё не сохранёнными правками }
  const [activeId, setActiveId] = useState(null)
  const [localState, setLocalState] = useState(null) // режим без базы
  const [tab, setTab] = useState('day')
  const [date, setDate] = useState(today())
  const [syncStatus, setSyncStatus] = useState(supabase ? 'idle' : 'local')
  const [notice, setNotice] = useState('')

  const rowsRef = useRef({})
  const pending = useRef({}) // { userId: [fn, ...] } — правки, ещё не записанные в базу
  const nameRef = useRef({}) // { userId: новое имя }
  const timers = useRef({})
  const saving = useRef({})

  const me = session?.user.id

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const applyRows = useCallback((list) => {
    const map = Object.fromEntries(list.map((r) => [r.user_id, r]))
    rowsRef.current = map
    setRows(map)
    setDrafts((d) => {
      const out = {}
      for (const id of Object.keys(d)) if (pending.current[id]?.length) out[id] = replay(map[id]?.data, pending.current[id])
      return out
    })
  }, [])

  const refresh = useCallback(() => loadAll().then(applyRows), [applyRows])

  // Первая загрузка
  useEffect(() => {
    if (!supabase) {
      setLocalState(loadLocal())
      return
    }
    if (!me) return
    Promise.all([loadAll(), isAdmin()])
      .then(([list, adm]) => {
        applyRows(list)
        setAdmin(adm)
        const mine = list.find((r) => r.user_id === me)
        const others = list.filter((r) => r.user_id !== me)
        // Админ без своих записей сразу видит планер брата
        setActiveId(adm && others.length && !mine?.data?.entries?.length ? others[0].user_id : me)
      })
      .catch(() => setSyncStatus('error'))
  }, [me, applyRows])

  // Подтягивать свежие данные при возвращении на вкладку и раз в минуту
  useEffect(() => {
    if (!me) return
    const tick = () => {
      if (document.visibilityState !== 'visible') return
      if (Object.values(pending.current).some((p) => p.length)) return
      refresh().catch(() => {})
    }
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('focus', tick)
    const t = setInterval(tick, 60000)
    return () => {
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('focus', tick)
      clearInterval(t)
    }
  }, [me, refresh])

  const save = useCallback(
    async (id, retry = true) => {
      if (saving.current[id]) {
        timers.current[id] = setTimeout(() => save(id), 500)
        return
      }
      const fns = pending.current[id] ?? []
      const n = fns.length
      const row = rowsRef.current[id]
      const patch = { data: replay(row?.data, fns) }
      if (id === me && nameRef.current[id] !== undefined) patch.display_name = nameRef.current[id].trim() || null
      saving.current[id] = true
      setSyncStatus('saving')
      try {
        const saved = await saveRow(id, row?.version ?? null, patch)
        rowsRef.current = { ...rowsRef.current, [id]: saved }
        setRows(rowsRef.current)
        pending.current[id] = (pending.current[id] ?? []).slice(n)
        if (patch.display_name !== undefined && nameRef.current[id]?.trim() === (saved.display_name ?? '')) delete nameRef.current[id]
        setDrafts((d) => {
          const out = { ...d }
          if (pending.current[id].length) out[id] = replay(saved.data, pending.current[id])
          else delete out[id]
          return out
        })
        setSyncStatus('saved')
        saving.current[id] = false
      } catch (e) {
        saving.current[id] = false
        if (e instanceof Conflict && retry) {
          // Кто-то успел сохранить раньше: берём свежие данные и накладываем свои правки поверх
          await refresh()
          setNotice('Данные только что обновились на другом устройстве. Твои правки добавлены поверх.')
          return save(id, false)
        }
        setSyncStatus('error')
      }
    },
    [me, refresh]
  )

  const schedule = (id) => {
    setSyncStatus('saving')
    clearTimeout(timers.current[id])
    timers.current[id] = setTimeout(() => save(id), 800)
  }

  // Режим без базы
  useEffect(() => {
    if (localState) saveLocal(localState)
  }, [localState])

  if (!authReady) return <div className="center">Загрузка…</div>
  if (supabase && !session) return <Login />
  if (supabase && (!rows || !activeId))
    return <div className="center">{syncStatus === 'error' ? 'Не удалось загрузить данные. Обнови страницу.' : 'Загрузка…'}</div>
  if (!supabase && !localState) return <div className="center">Загрузка…</div>

  let shown, update, readOnly, title, others
  if (!supabase) {
    shown = localState
    update = (fn) => setLocalState((s) => fn(clone(s)))
    readOnly = false
    title = 'Мой планер'
    others = []
  } else {
    const row = rows[activeId]
    shown = drafts[activeId] ?? replay(row?.data, [])
    readOnly = activeId !== me && !admin
    update = readOnly
      ? () => {}
      : (fn) => {
          const id = activeId
          pending.current[id] = [...(pending.current[id] ?? []), fn]
          setDrafts((d) => ({ ...d, [id]: fn(clone(d[id] ?? replay(rowsRef.current[id]?.data, []))) }))
          schedule(id)
        }
    const name = activeId === me ? (nameRef.current[me] ?? row?.display_name) : row?.display_name
    title = name ? `Планер: ${name}` : activeId === me ? 'Мой планер' : 'Планер: без имени'
    others = Object.values(rows).filter((r) => r.user_id !== me)
  }

  const viewingOther = supabase && activeId !== me
  const props = { state: shown, update, readOnly, date, setDate, name: rows?.[activeId]?.display_name ?? '' }
  const myName = nameRef.current[me] ?? rows?.[me]?.display_name ?? ''

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>{title}</h1>
          {viewingOther && rows[activeId] && (
            <div className="muted small">
              {admin ? 'Ты админ: можешь смотреть и править' : 'Только просмотр'} · обновлено{' '}
              {new Date(rows[activeId].updated_at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
            </div>
          )}
        </div>
        {others.length > 0 && (
          <select value={activeId} onChange={(e) => setActiveId(e.target.value)}>
            <option value={me}>Мой планер</option>
            {others.map((s) => (
              <option key={s.user_id} value={s.user_id}>
                {s.display_name || 'Без имени'}
              </option>
            ))}
          </select>
        )}
      </header>

      {notice && (
        <div className="card notice" onClick={() => setNotice('')}>
          {notice} <span className="muted small">(скрыть)</span>
        </div>
      )}

      <main>
        {tab === 'day' && <Day {...props} />}
        {tab === 'books' && <Books {...props} />}
        {tab === 'sport' && <Sport {...props} />}
        {tab === 'stats' && <Stats {...props} />}
        {tab === 'profile' && (
          <Profile
            name={myName}
            setName={(v) => {
              nameRef.current[me] = v
              setRows({ ...rowsRef.current })
              schedule(me)
            }}
            session={session}
            onSignOut={() => supabase.auth.signOut()}
          />
        )}
      </main>

      <footer className="sync muted">
        {syncStatus === 'local' && 'Данные хранятся только в этом браузере (база не подключена)'}
        {syncStatus === 'saving' && 'Сохраняю…'}
        {syncStatus === 'saved' && 'Сохранено в облаке ✓'}
        {syncStatus === 'error' && 'Не удалось сохранить. Проверь интернет и обнови страницу.'}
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
