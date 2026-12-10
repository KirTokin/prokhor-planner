export const EXERCISES = ['Отжимания', 'Подтягивания', 'Приседания', 'Пресс', 'Планка', 'Жим лёжа', 'Становая тяга', 'Бег', 'Скакалка', 'Выпады']

export default function ExerciseEditor({ list, onChange }) {
  const set = (i, k, v) => onChange(list.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  return (
    <div className="stack">
      <datalist id="ex-names">
        {EXERCISES.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
      {list.map((x, i) => (
        <div key={i} className="row ex">
          <input list="ex-names" placeholder="Упражнение" value={x.name} onChange={(e) => set(i, 'name', e.target.value)} />
          <input type="number" min="0" placeholder="Подх." value={x.sets} onChange={(e) => set(i, 'sets', e.target.value)} />
          <input type="number" min="0" placeholder="Повт." value={x.reps} onChange={(e) => set(i, 'reps', e.target.value)} />
          <input type="number" min="0" step="0.5" placeholder="Кг" value={x.weight} onChange={(e) => set(i, 'weight', e.target.value)} />
          <button type="button" className="icon" onClick={() => onChange(list.filter((_, j) => j !== i))}>
            ✕
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...list, { name: '', sets: '', reps: '', weight: '' }])}>
        + Упражнение
      </button>
    </div>
  )
}
