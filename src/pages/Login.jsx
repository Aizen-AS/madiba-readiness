import { useState } from 'react'
import { supabase } from '../supabase.js'

export default function Login() {
  const [mode, setMode] = useState('connexion')
  const [email, setEmail] = useState('')
  const [mdp, setMdp] = useState('')
  const [message, setMessage] = useState('')
  const [enCours, setEnCours] = useState(false)

  async function valider(e) {
    e.preventDefault()
    setMessage('')
    setEnCours(true)
    if (mode === 'connexion') {
      const { error } = await supabase.auth.signInWithPassword({ email, password: mdp })
      if (error) setMessage(error.message === 'Invalid login credentials' ? 'E-mail ou mot de passe incorrect.' : error.message)
    } else if (mode === 'creation') {
      if (mdp.length < 8) {
        setMessage('Le mot de passe doit contenir au moins 8 caractères.')
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password: mdp, options: { emailRedirectTo: window.location.origin } })
        if (error) setMessage(error.message)
        else if (!data.session) setMessage('Compte créé. Ouvrez l\'e-mail de confirmation reçu, puis connectez-vous.')
      }
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
      setMessage(error ? error.message : 'Un e-mail de réinitialisation a été envoyé.')
    }
    setEnCours(false)
  }

  return (
    <div className="centre">
      <form className="carte login" onSubmit={valider}>
        <div className="barre-titre" />
        <h1>Site readiness MADIBA</h1>
        <p className="mut">
          {mode === 'connexion' ? 'Connexion' : mode === 'creation' ? 'Création du compte' : 'Mot de passe oublié'}
        </p>
        <label className="lab">E-mail</label>
        <input className="in" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        {mode !== 'oubli' && (
          <>
            <label className="lab">Mot de passe</label>
            <input className="in" type="password" required value={mdp} onChange={(e) => setMdp(e.target.value)} autoComplete={mode === 'creation' ? 'new-password' : 'current-password'} />
          </>
        )}
        {message && <p className="message">{message}</p>}
        <button className="btn plein" disabled={enCours}>
          {mode === 'connexion' ? 'Se connecter' : mode === 'creation' ? 'Créer le compte' : 'Envoyer le lien'}
        </button>
        <div className="liens">
          {mode !== 'connexion' && <button type="button" className="lien" onClick={() => setMode('connexion')}>J'ai déjà un compte</button>}
          {mode !== 'creation' && <button type="button" className="lien" onClick={() => setMode('creation')}>Créer un compte</button>}
          {mode !== 'oubli' && <button type="button" className="lien" onClick={() => setMode('oubli')}>Mot de passe oublié</button>}
        </div>
      </form>
    </div>
  )
}
