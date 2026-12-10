import { useState } from 'react'
import { CATS, LOST_COLOR, SLEEP_COLOR, daySummary, fmt, nowHHMM, span, toMin, uid } from '../time'
import { today, ymd } from '../storage'
import ExerciseEditor from '../ExerciseEditor'

export default function Day({ state, update, readOnly, date, setDate }) {
  const isToday = date === today()
  const sum = daySummary(state, date, isToday)
  const entries = state.entries.filter((e) => e.date === date).sort((a, b) => toMin(a.start) - toMin(b.start))

  const shift = (n) => {
    const d = new Date(date + 'T00:00')
    d.setDate(d.getDate() + n)
    setDate(ymd(d))
  }

  return (
    <section>
      <div className="row between card tight">
        <button onClick={() => shift(-1)}>‹</button>
        <strong>
          {isToday ? 'Сегодня, ' : ''}
          {new Date(date + 'T00:00').toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}
        </strong>
        <button onClick={() => shift(1)} disabled={isToday}>
          ›
        </button>
      </div>

      <Summary sum={sum} />
      <Sleep state={state} update={update} readOnly={readOnly} date={date} />
      {!readOnly && <AddEntry state={state} update={update} date={date} entries={entries} isToday={isToday} />}

      <div className="card">
        <h2>Как прошёл день</h2>
        {entries.length === 0 && <p className="muted">Пока ничего не записано.</p>}
        <ul className="list">
          {entries.map((e) => (
            <EntryRow key={e.id} e={e} state={state} update={update} readOnly={readOnly} />
          ))}
        </ul>
      </div>
    </section>
  )
}

function Summary({ sum }) {
  const parts = [
    ...Object.entries(sum.byCat).map(([c, m]) => ({ key: c, m, color: CATS[c]?.color, label: `${CATS[c]?.emoji} ${CATS[c]?.label}` })),
    { key: 'sleep', m: sum.sleep, color: SLEEP_COLOR, label: '😴 Сон' },
    { key: 'lost', m: sum.lost, color: LOST_COLOR, label: '🕳️ Не отмечено' },
  ].filter((p) => p.m > 0)
  const total = parts.reduce((s, p) => s + p.m, 0) || 1
  const lostPct = Math.round((sum.lost / (sum.dayLen || 1)) * 100)

  return (
    <div className="card">
      <div className="kpis">
        <div>
          <div className="big ok">{fmt(sum.useful)}</div>
          <div className="muted small">с пользой</div>
        </div>
        <div>
          <div className="big warn">{fmt(sum.screen)}</div>
          <div className="muted small">экран (видео, игры)</div>
        </div>
        <div>
          <div className={`big ${lostPct > 25 ? 'bad' : ''}`}>{fmt(sum.lost)}</div>
          <div className="muted small">потеряно (не отмечено)</div>
        </div>
      </div>
      <div className="stackbar">
        {parts.map((p) => (
          <div key={p.key} style={{ width: `${(p.m / total) * 100}%`, background: p.color }} title={`${p.label}: ${fmt(p.m)}`} />
        ))}
      </div>
      <div className="legend">
        {parts.map((p) => (
          <span key={p.key}>
            <i style={{ background: p.color }} /> {p.label} {fmt(p.m)}
          </span>
        ))}
      </div>
    </div>
  )
}

function Sleep({ state, update, readOnly, date }) {
  const s = state.sleep[date] ?? {}
  const set = (k, v) =>
    update((st) => {
      st.sleep[date] = { ...(st.sleep[date] ?? {}), [k]: v }
      return st
    })
  const total = s.wake && (s.asleep || s.bed) ? span(s.asleep || s.bed, s.wake) : 0
  return (
    <div className="card">
      <div className="row between">
        <h2>😴 Сон (ночь перед этим днём)</h2>
        {total > 0 && <span className={total < 480 ? 'bad' : 'ok'}>{fmt(total)}</span>}
      </div>
      <div className="row three">
        <label>
          Лёг в кровать
          <input type="time" value={s.bed ?? ''} disabled={readOnly} onChange={(e) => set('bed', e.target.value)} />
        </label>
        <label>
          Уснул
          <input type="time" value={s.asleep ?? ''} disabled={readOnly} onChange={(e) => set('asleep', e.target.value)} />
        </label>
        <label>
          Проснулся
          <input type="time" value={s.wake ?? ''} disabled={readOnly} onChange={(e) => set('wake', e.target.value)} />
        </label>
      </div>
      {s.bed && s.asleep && <p className="muted small">Засыпал {fmt(span(s.bed, s.asleep))}</p>}
    </div>
  )
}

function AddEntry({ state, update, date, entries, isToday }) {
  const lastEnd = entries.length ? entries[entries.length - 1].end : state.sleep[date]?.wake || ''
  const blank = () => ({ cat: '', start: lastEnd, end: isToday ? nowHHMM() : '', note: '', bookId: '', pages: '', exercises: [] })
  const [f, setF] = useState(blank)
  const [open, setOpen] = useState(false)
  const reading = state.books.filter((b) => b.status !== 'done')

  const submit = (e) => {
    e.preventDefault()
    if (!f.cat || !f.start || !f.end) return
    update((s) => {
      const entry = { id: uid(), date, cat: f.cat, start: f.start, end: f.end, note: f.note.trim() }
      if (f.cat === 'reading') {
        entry.bookId = f.bookId || null
        entry.pages = Number(f.pages) || 0
      }
      if (f.cat === 'sport') entry.exercises = f.exercises.filter((x) => x.name)
      s.entries.push(entry)
      return s
    })
    setF({ ...blank(), start: f.end, end: isToday ? nowHHMM() : '' })
    setOpen(false)
  }

  if (!open)
    return (
      <button className="primary wide" onClick={() => (setF(blank()), setOpen(true))}>
        + Записать, чем занимался
      </button>
    )

  return (
    <form className="card stack" onSubmit={submit}>
      <h2>Чем занимался?</h2>
      <div className="chips">
        {Object.entries(CATS).map(([k, c]) => (
          <button
            type="button"
            key={k}
            className={f.cat === k ? 'chip active' : 'chip'}
            style={f.cat === k ? { background: c.color } : undefined}
            onClick={() => setF({ ...f, cat: k })}
          >
            {c.emoji} {c.label}
          </button>
        ))}
      </div>
      <div className="row">
        <label>
          С
          <input type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} required />
        </label>
        <label>
          До
          <input type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} required />
        </label>
        <div className="muted small dur">{f.start && f.end ? fmt(span(f.start, f.end)) : ''}</div>
      </div>

      {f.cat === 'reading' && (
        <div className="row">
          <select value={f.bookId} onChange={(e) => setF({ ...f, bookId: e.target.value })}>
            <option value="">Какая книга?</option>
            {reading.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
          <input type="number" min="0" placeholder="Страниц" value={f.pages} onChange={(e) => setF({ ...f, pages: e.target.value })} style={{ maxWidth: 110 }} />
        </div>
      )}
      {f.cat === 'reading' && reading.length === 0 && <p className="muted small">Сначала добавь книгу на вкладке «Книги».</p>}
      {f.cat === 'sport' && <ExerciseEditor list={f.exercises} onChange={(exercises) => setF({ ...f, exercises })} />}

      <input
        placeholder={f.cat === 'videos' || f.cat === 'games' ? 'Что смотрел / во что играл?' : 'Подробности (необязательно)'}
        value={f.note}
        onChange={(e) => setF({ ...f, note: e.target.value })}
      />
      <div className="row">
        <button type="button" onClick={() => setOpen(false)}>
          Отмена
        </button>
        <button className="primary grow" disabled={!f.cat}>
          Сохранить
        </button>
      </div>
    </form>
  )
}

function EntryRow({ e, state, update, readOnly }) {
  const c = CATS[e.cat] ?? CATS.other
  const book = e.bookId ? state.books.find((b) => b.id === e.bookId) : null
  return (
    <li className="entry">
      <span className="dot" style={{ background: c.color }} />
      <div className="grow">
        <div>
          <strong>
            {c.emoji} {c.label}
          </strong>{' '}
          <span className="muted small">
            {e.start}–{e.end} · {fmt(span(e.start, e.end))}
          </span>
        </div>
        {book && (
          <div className="small">
            «{book.title}»{e.pages ? `, ${e.pages} стр.` : ''}
          </div>
        )}
        {e.exercises?.length > 0 && (
          <div className="small">
            {e.exercises.map((x, i) => (
              <div key={i}>
                {x.name}: {x.sets || '?'}×{x.reps || '?'}
                {x.weight ? ` · ${x.weight} кг` : ''}
              </div>
            ))}
          </div>
        )}
        {e.note && <div className="muted small">{e.note}</div>}
      </div>
      {!readOnly && (
        <button
          className="icon"
          onClick={() =>
            update((s) => {
              s.entries = s.entries.filter((x) => x.id !== e.id)
              return s
            })
          }
        >
          ✕
        </button>
      )}
    </li>
  )
}
