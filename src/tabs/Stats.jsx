import { CATS, daySummary, fmt, lastDays, shortDay, toMin } from '../time'
import { today } from '../storage'
import { useState } from 'react'
import { buildReport } from '../report'

export default function Stats({ state, name }) {
  const [copied, setCopied] = useState('')
  const days = lastDays(7)
  const rows = days.map((d) => ({ d, s: daySummary(state, d, d === today()) }))
  const withData = rows.filter((r) => r.s.tracked > 0 || r.s.sleep > 0)
  const n = withData.length || 1
  const avg = (k) => withData.reduce((a, r) => a + r.s[k], 0) / n

  const sleeps = days.map((d) => state.sleep[d]).filter((s) => s?.bed)
  const avgBed = sleeps.length
    ? (() => {
        // время отбоя после полуночи считаем как 24+
        const m = sleeps.reduce((a, s) => a + ((toMin(s.bed) + 720) % 1440), 0) / sleeps.length
        const real = Math.round(m + 720) % 1440
        return `${String(Math.floor(real / 60)).padStart(2, '0')}:${String(real % 60).padStart(2, '0')}`
      })()
    : '—'

  const byCat = {}
  for (const r of rows) for (const [c, m] of Object.entries(r.s.byCat)) byCat[c] = (byCat[c] || 0) + m
  const catList = Object.entries(byCat).sort((a, b) => b[1] - a[1])
  const maxCat = catList[0]?.[1] || 1

  const exportReport = async (n) => {
    const text = buildReport(state, name, n)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(`Отчёт за ${n} дней скопирован. Вставь его в чат с Claude.`)
    } catch {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }))
      a.download = `planner-${today()}.md`
      a.click()
      setCopied('Отчёт скачан файлом. Прикрепи его в чат с Claude.')
    }
  }

  return (
    <section>
      <div className="card stack">
        <h2>🤖 Отчёт для Claude</h2>
        <p className="muted small">Весь распорядок по дням с комментариями, сном, книгами и спортом, одним текстом.</p>
        <div className="row">
          <button className="primary grow" onClick={() => exportReport(7)}>За неделю</button>
          <button className="grow" onClick={() => exportReport(14)}>За 2 недели</button>
          <button className="grow" onClick={() => exportReport(30)}>За месяц</button>
        </div>
        {copied && <p className="ok small">{copied}</p>}
      </div>

      <h3>Последние 7 дней, в среднем за день</h3>
      <div className="grid">
        <Stat v={fmt(avg('useful'))} l="с пользой" cls="ok" />
        <Stat v={fmt(avg('screen'))} l="экран" cls="warn" />
        <Stat v={fmt(avg('lost'))} l="потеряно" cls="bad" />
        <Stat v={fmt(avg('sleep'))} l="сон" />
        <Stat v={avgBed} l="ложится спать" />
      </div>

      <div className="card">
        <h2>По дням</h2>
        <table className="days">
          <thead>
            <tr>
              <th></th>
              <th>Польза</th>
              <th>Экран</th>
              <th>Сон</th>
              <th>Потеряно</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ d, s }) => (
              <tr key={d}>
                <td>{shortDay(d)}</td>
                <td className="ok">{fmt(s.useful)}</td>
                <td className="warn">{fmt(s.screen)}</td>
                <td>{fmt(s.sleep)}</td>
                <td className={s.lost > s.dayLen * 0.25 ? 'bad' : ''}>{fmt(s.lost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2>Куда ушло время за неделю</h2>
        {catList.length === 0 && <p className="muted">Нет записей.</p>}
        {catList.map(([c, m]) => (
          <div key={c} className="hbar">
            <span>
              {CATS[c]?.emoji} {CATS[c]?.label}
            </span>
            <div className="track">
              <div style={{ width: `${(m / maxCat) * 100}%`, background: CATS[c]?.color }} />
            </div>
            <span className="muted small">{fmt(m)}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

function Stat({ v, l, cls = '' }) {
  return (
    <div className="card stat">
      <div className={`big ${cls}`}>{v}</div>
      <div className="muted small">{l}</div>
    </div>
  )
}
