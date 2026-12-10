import { fmt, lastDays, shortDay, span } from '../time'

export default function Sport({ state }) {
  const sessions = state.entries.filter((e) => e.cat === 'sport').sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start))
  const week = lastDays(7)
  const weekMin = sessions.filter((e) => week.includes(e.date)).reduce((s, e) => s + span(e.start, e.end), 0)

  // Рекорды по упражнениям
  const best = {}
  for (const e of sessions)
    for (const x of e.exercises ?? []) {
      const k = x.name.trim().toLowerCase()
      const cur = best[k] ?? { name: x.name, weight: 0, reps: 0, volume: 0 }
      cur.weight = Math.max(cur.weight, Number(x.weight) || 0)
      cur.reps = Math.max(cur.reps, Number(x.reps) || 0)
      cur.volume += (Number(x.sets) || 0) * (Number(x.reps) || 0)
      best[k] = cur
    }

  return (
    <section>
      <div className="card">
        <div className="row between">
          <h2>Эта неделя</h2>
          <span className="muted">{fmt(weekMin)}</span>
        </div>
        <div className="week">
          {week.map((d) => {
            const n = sessions.filter((e) => e.date === d).length
            return (
              <div key={d} className={n ? 'day on' : 'day'}>
                <div className="small muted">{shortDay(d)}</div>
                <div>{n ? '💪' : '·'}</div>
              </div>
            )
          })}
        </div>
      </div>

      {Object.keys(best).length > 0 && (
        <div className="card">
          <h2>Рекорды</h2>
          <ul className="list">
            {Object.values(best).map((b) => (
              <li key={b.name}>
                <span className="grow">{b.name}</span>
                <span className="muted small">
                  {b.weight ? `макс ${b.weight} кг · ` : ''}макс {b.reps} повт. · всего {b.volume}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <h3>Тренировки</h3>
      {sessions.length === 0 && <p className="muted">Записывай тренировки на вкладке «День», категория «Спорт».</p>}
      {sessions.slice(0, 40).map((e) => (
        <div className="card" key={e.id}>
          <div className="row between">
            <strong>{new Date(e.date + 'T00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</strong>
            <span className="muted small">
              {e.start}–{e.end} · {fmt(span(e.start, e.end))}
            </span>
          </div>
          {e.exercises?.length > 0 && (
            <table className="ex-table">
              <tbody>
                {e.exercises.map((x, i) => (
                  <tr key={i}>
                    <td>{x.name}</td>
                    <td>{x.sets || '–'} подх.</td>
                    <td>{x.reps || '–'} повт.</td>
                    <td>{x.weight ? `${x.weight} кг` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {e.note && <div className="muted small">{e.note}</div>}
        </div>
      ))}
    </section>
  )
}
