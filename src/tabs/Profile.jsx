import { supabase } from '../supabase'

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
        {supabase && (
          <label>
            Кто может смотреть мой планер (почта)
            <input
              type="email"
              value={meta.viewer_email}
              disabled={readOnly}
              onChange={(e) => setMeta({ ...meta, viewer_email: e.target.value })}
              placeholder="почта старшего брата"
            />
          </label>
        )}
        <p className="muted small">
          Этот человек сможет только смотреть твой планер, менять в нём ничего не сможет. Он увидит его в списке вверху после входа в свой аккаунт.
        </p>
        {session && <button onClick={onSignOut}>Выйти</button>}
      </div>
    </section>
  )
}
