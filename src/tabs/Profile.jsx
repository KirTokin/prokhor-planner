export default function Profile({ name, setName, session, onSignOut }) {
  return (
    <section>
      <div className="card stack">
        <h2>Профиль</h2>
        {session && <div className="muted small">Вход: {session.user.email}</div>}
        <label>
          Как тебя зовут
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Прохор" />
        </label>
        {session && <button onClick={onSignOut}>Выйти</button>}
      </div>
    </section>
  )
}
