import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { DataContext } from './data.js'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Jalons from './pages/Jalons.jsx'
import Criteres from './pages/Criteres.jsx'
import FicheCritere from './pages/FicheCritere.jsx'
import Ecarts from './pages/Ecarts.jsx'
import Rapport from './pages/Rapport.jsx'

function lireRoute() {
  const h = window.location.hash.replace(/^#/, '') || '/'
  const parts = h.split('/').filter(Boolean)
  return { page: parts[0] || 'tableau', param: parts[1] ? decodeURIComponent(parts[1]) : null }
}

const MENU = [
  { id: 'tableau', label: 'Tableau de bord', chemin: '/' },
  { id: 'jalons', label: 'Jalons', chemin: '/jalons' },
  { id: 'criteres', label: 'Critères', chemin: '/criteres' },
  { id: 'ecarts', label: 'Écarts', chemin: '/ecarts' },
  { id: 'rapport', label: 'Rapport', chemin: '/rapport' },
]

export default function App() {
  const [session, setSession] = useState(undefined)
  const [acces, setAcces] = useState(null) // null = en vérification, false = refusé, objet = autorisé
  const [donnees, setDonnees] = useState(null)
  const [erreur, setErreur] = useState('')
  const [route, setRoute] = useState(lireRoute())
  const [menuOuvert, setMenuOuvert] = useState(false)
  const [recuperation, setRecuperation] = useState(false)
  const [nouveauMdp, setNouveauMdp] = useState('')
  const [msgMdp, setMsgMdp] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((evenement, s) => {
      if (evenement === 'PASSWORD_RECOVERY') setRecuperation(true)
      setSession(s)
    })
    const onHash = () => {
      setRoute(lireRoute())
      setMenuOuvert(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => {
      data.subscription.unsubscribe()
      window.removeEventListener('hashchange', onHash)
    }
  }, [])

  const charger = useCallback(async () => {
    const [dom, jal, cri, eca, snap, pre] = await Promise.all([
      supabase.from('domaines').select('*').order('ordre'),
      supabase.from('jalons').select('*').order('ordre'),
      supabase.from('criteres').select('*').order('ordre'),
      supabase.from('ecarts').select('*').order('created_at', { ascending: false }),
      supabase.from('snapshots').select('*').order('date'),
      supabase.from('preuves').select('id, critere_id'),
    ])
    const err = [dom, jal, cri, eca, snap, pre].find((r) => r.error)
    if (err) {
      setErreur(err.error.message)
      return
    }
    const nbPreuves = {}
    pre.data.forEach((p) => {
      nbPreuves[p.critere_id] = (nbPreuves[p.critere_id] || 0) + 1
    })
    setDonnees({
      domaines: dom.data,
      jalons: jal.data,
      criteres: cri.data,
      ecarts: eca.data,
      snapshots: snap.data,
      nbPreuves,
    })
  }, [])

  useEffect(() => {
    if (!session) {
      setAcces(null)
      setDonnees(null)
      return
    }
    supabase
      .from('autorises')
      .select('email, role')
      .maybeSingle()
      .then(({ data }) => {
        setAcces(data || false)
        if (data) charger()
      })
  }, [session, charger])

  if (session === undefined) return <div className="centre">Chargement…</div>
  if (recuperation && session)
    return (
      <div className="centre">
        <form
          className="carte login"
          onSubmit={async (e) => {
            e.preventDefault()
            if (nouveauMdp.length < 8) return setMsgMdp('Au moins 8 caractères.')
            const { error } = await supabase.auth.updateUser({ password: nouveauMdp })
            if (error) setMsgMdp(error.message)
            else setRecuperation(false)
          }}
        >
          <h1>Nouveau mot de passe</h1>
          <input className="in" type="password" value={nouveauMdp} onChange={(e) => setNouveauMdp(e.target.value)} autoComplete="new-password" />
          {msgMdp && <p className="message">{msgMdp}</p>}
          <button className="btn plein">Enregistrer</button>
        </form>
      </div>
    )
  if (!session) return <Login />
  if (acces === null) return <div className="centre">Vérification de l'accès…</div>
  if (acces === false)
    return (
      <div className="centre">
        <div className="carte" style={{ maxWidth: 420 }}>
          <h2>Accès non autorisé</h2>
          <p>Le compte {session.user.email} n'est pas encore autorisé à consulter la plateforme.</p>
          <button className="btn2" onClick={() => supabase.auth.signOut()}>Se déconnecter</button>
        </div>
      </div>
    )
  if (erreur) return <div className="centre">Erreur de chargement : {erreur}</div>
  if (!donnees) return <div className="centre">Chargement des données…</div>

  const editeur = acces.role === 'editeur'
  let contenu
  switch (route.page) {
    case 'jalons':
      contenu = <Jalons jalonInitial={route.param} />
      break
    case 'criteres':
      contenu = <Criteres domaineInitial={route.param} />
      break
    case 'critere':
      contenu = <FicheCritere id={route.param} />
      break
    case 'ecarts':
      contenu = <Ecarts />
      break
    case 'rapport':
      contenu = <Rapport />
      break
    default:
      contenu = <Dashboard />
  }
  const actif = route.page === 'critere' ? 'criteres' : route.page

  return (
    <DataContext.Provider value={{ ...donnees, recharger: charger, editeur, email: session.user.email }}>
      <div className="app">
        <aside className={`sb ${menuOuvert ? 'ouvert' : ''}`}>
          <div className="lg">
            MADIBA · Site readiness
            <button className="burger" onClick={() => setMenuOuvert(!menuOuvert)} aria-label="Menu">☰</button>
          </div>
          <nav>
            {MENU.map((m) => (
              <a key={m.id} href={`#${m.chemin}`} className={actif === m.id ? 'on' : ''}>
                {m.label}
              </a>
            ))}
          </nav>
          <div className="compte">
            <div>{session.user.email}</div>
            <button className="lien" onClick={() => supabase.auth.signOut()}>Se déconnecter</button>
          </div>
        </aside>
        <main className="mn">{contenu}</main>
      </div>
    </DataContext.Provider>
  )
}
