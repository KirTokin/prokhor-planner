import { CATS, daySummary, fmt, lastDays, span, toMin } from './time'
import { today } from './storage'

// Текстовый отчёт за N дней: всё, что нужно, чтобы разобрать режим и привычки
export function buildReport(state, name, days = 14) {
  const lines = [`# Планер${name ? `: ${name}` : ''}, последние ${days} дн. (выгрузка ${new Date().toLocaleString('ru-RU')})`, '']
  for (const d of lastDays(days)) {
    const sum = daySummary(state, d, d === today())
    const entries = state.entries.filter((e) => e.date === d).sort((a, b) => toMin(a.start) - toMin(b.start))
    const sl = state.sleep[d]
    if (!entries.length && !sl) {
      lines.push(`## ${d}: ничего не записано`, '')
      continue
    }
    lines.push(`## ${d}${d === today() ? ' (сегодня, день не закончен)' : ''}`)
    if (sl) lines.push(`Сон: лёг ${sl.bed || '?'}, уснул ${sl.asleep || '?'}, проснулся ${sl.wake || '?'}`)
    for (const e of entries) {
      const c = CATS[e.cat]?.label ?? e.cat
      let extra = ''
      if (e.cat === 'reading') {
        const b = state.books.find((x) => x.id === e.bookId)
        extra = ` [книга: ${b?.title ?? '?'}, ${e.pages || 0} стр.]`
      }
      if (e.exercises?.length) extra = ` [${e.exercises.map((x) => `${x.name} ${x.sets || '?'}x${x.reps || '?'}${x.weight ? ` ${x.weight}кг` : ''}`).join('; ')}]`
      lines.push(`- ${e.start}–${e.end} (${fmt(span(e.start, e.end))}) ${c}${extra}${e.note ? ` — ${e.note}` : ''}`)
    }
    lines.push(`Итого: польза ${fmt(sum.useful)}, экран ${fmt(sum.screen)}, сон ${fmt(sum.sleep)}, не отмечено ${fmt(sum.lost)}`, '')
  }
  const books = state.books.map((b) => `- ${b.title}${b.author ? ` (${b.author})` : ''}: ${b.status}${b.pages ? `, ${b.pages} стр.` : ''}`)
  if (books.length) lines.push('## Книжная полка', ...books, '')
  return lines.join('\n')
}
