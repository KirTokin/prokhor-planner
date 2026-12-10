import { useState } from 'react'
import { fmt, span, uid } from '../time'

const STATUS = { reading: 'Читаю', want: 'Хочу прочитать', done: 'Прочитано' }

export function bookStats(state, id) {
  let pages = 0
  let minutes = 0
  let last = null
  for (const e of state.entries)
    if (e.cat === 'reading' && e.bookId === id) {
      pages += e.pages || 0
      minutes += span(e.start, e.end)
      if (!last || e.date > last) last = e.date
    }
  return { pages, minutes, last }
}

export default function Books({ state, update, readOnly }) {
  const [form, setForm] = useState({ title: '', author: '', pages: '' })
  const totalPages = state.entries.reduce((s, e) => s + (e.cat === 'reading' ? e.pages || 0 : 0), 0)

  const add = (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    update((s) => {
      s.books.unshift({ id: uid(), title: form.title.trim(), author: form.author.trim(), pages: Number(form.pages) || 0, status: 'reading', rating: 0, notes: '' })
      return s
    })
    setForm({ title: '', author: '', pages: '' })
  }

  return (
    <section>
      <div className="grid">
        <div className="card stat">
          <div className="big">📚 {state.books.filter((b) => b.status === 'done').length}</div>
          <div className="muted small">книг прочитано</div>
        </div>
        <div className="card stat">
          <div className="big">📖 {totalPages}</div>
          <div className="muted small">страниц всего</div>
        </div>
      </div>

      {!readOnly && (
        <form className="card stack" onSubmit={add}>
          <h2>Добавить книгу на полку</h2>
          <input placeholder="Название" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="row">
            <input placeholder="Автор" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
            <input type="number" placeholder="Всего стр." value={form.pages} onChange={(e) => setForm({ ...form, pages: e.target.value })} style={{ maxWidth: 120 }} />
          </div>
          <button className="primary">Добавить</button>
        </form>
      )}

      {Object.entries(STATUS).map(([st, label]) => {
        const list = state.books.filter((b) => b.status === st)
        if (!list.length) return null
        return (
          <div key={st}>
            <h3>
              {label} ({list.length})
            </h3>
            {list.map((b) => (
              <Book key={b.id} b={b} state={state} update={update} readOnly={readOnly} />
            ))}
          </div>
        )
      })}
      {state.books.length === 0 && <p className="muted">Полка пока пустая.</p>}
      <p className="muted small">Страницы добавляются сами, когда на вкладке «День» записываешь «Чтение» и выбираешь книгу.</p>
    </section>
  )
}

function Book({ b, state, update, readOnly }) {
  const [open, setOpen] = useState(false)
  const st = bookStats(state, b.id)
  const pct = b.pages ? Math.min(100, Math.round((st.pages / b.pages) * 100)) : 0
  const edit = (fn) =>
    update((s) => {
      fn(s.books.find((x) => x.id === b.id))
      return s
    })
  return (
    <div className="card">
      <div className="row between pointer" onClick={() => setOpen(!open)}>
        <div>
          <strong>{b.title}</strong>
          {b.author && <div className="muted small">{b.author}</div>}
        </div>
        <div className="right">
          <div>{b.pages ? `${st.pages}/${b.pages} стр.` : `${st.pages} стр.`}</div>
          <div className="muted small">{fmt(st.minutes)}</div>
        </div>
      </div>
      {b.pages > 0 && (
        <div className="bar">
          <div style={{ width: `${pct}%` }} />
        </div>
      )}
      {b.rating > 0 && <div>{'★'.repeat(b.rating)}</div>}
      {open && (
        <div className="stack">
          <textarea rows={4} placeholder="О чём книга, что запомнилось, цитаты…" value={b.notes} disabled={readOnly} onChange={(e) => edit((x) => (x.notes = e.target.value))} />
          {!readOnly && (
            <>
              <div className="row">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" className="icon star" onClick={() => edit((x) => (x.rating = n))}>
                    {n <= b.rating ? '★' : '☆'}
                  </button>
                ))}
              </div>
              <div className="row">
                <select value={b.status} onChange={(e) => edit((x) => (x.status = e.target.value))}>
                  {Object.entries(STATUS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
                <button
                  className="icon"
                  onClick={() =>
                    update((s) => {
                      s.books = s.books.filter((x) => x.id !== b.id)
                      return s
                    })
                  }
                >
                  Удалить
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
