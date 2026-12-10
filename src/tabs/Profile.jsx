export default function Profile({ meta, setMeta, session, readOnly, onSignOut }) {
  return (
    <section>
      <div className="card stack">
        <h2>Профиль</h2>
        {session && <div className="muted small">Вход: {session.user.email}</div>}
        <label>
          Как тебя зовут
          <input value={meta.display_name} disabled={readOnly} onChange={(e) => setMeta({ ...meta, display_name: e.target.value })} placeholder="Прохор" />
        </label>
        {session && <button onClick={onSignOut}>Выйти</button>}
      </div>
    </section>
  )
}
