import { useState } from 'react'
import { api } from './api'

const LOGO_PATH = 'M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z'

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  const submit = async e => {
    e.preventDefault()
    if (loading) return
    setLoading(true); setError('')
    try {
      await api.login(username.trim(), password)
      onLogin()
    } catch (err) {
      setError(err.message || 'Identifiants incorrects')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-mark">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d={LOGO_PATH} />
          </svg>
        </div>

        <h1 className="login-title">GESTION DES EXAMENS</h1>
        <p className="login-sub">Connectez-vous avec votre compte administrateur</p>

        <form onSubmit={submit} className="login-form">
          <label className="login-field">
            <span className="login-label">Nom d'utilisateur</span>
            <input className="login-input" type="text" autoComplete="username"
              value={username} onChange={e => setUsername(e.target.value)}
              placeholder="admin" required />
          </label>

          <label className="login-field">
            <span className="login-label">Mot de passe</span>
            <input className="login-input" type="password" autoComplete="current-password"
              value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••" required />
          </label>

          {error && <div className="login-error">{error}</div>}

          <button className="login-btn" type="submit" disabled={loading || !username || !password}>
            {loading ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>

        <div className="login-foot">
          Authentification par jeton · Backend Django REST
        </div>

      </div>
    </div>
  )
}
