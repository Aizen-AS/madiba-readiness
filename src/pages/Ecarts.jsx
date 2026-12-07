import { useMemo, useState } from 'react'
import { supabase } from '../supabase.js'
import { useData, naviguer } from '../data.js'

// Lecture simple d'un CSV (séparateur ; ou ,) avec guillemets
function lireCsv(texte) {
  const sep = (texte.split('\n')[0].match(/;/g) || []).length >= (texte.split('\n')[0].match(/,/g) || []).length ? ';' : ','
  const lignes = []
  let ligne = []
  let champ = ''
  let guillemets = false
  for (let i = 0; i < texte.length; i++) {
    const ch = texte[i]
    if (guillemets) {
      if (ch === '"' && texte[i + 1] === '"') { champ += '"'; i++ }
      else if (ch === '"') guillemets = false
      else champ += ch
    } else if (ch === '"') guillemets = true
    else if (ch === sep) { ligne.push(champ); champ = '' }
    else if (ch === '\n') { ligne.push(champ); lignes.push(ligne); ligne = []; champ = '' }
    else if (ch !== '\r') champ += ch
  }
  if (champ || ligne.length) { ligne.push(champ); lignes.push(ligne) }
  return lignes.filter((l) => l.some((v) => v.trim()))
}

function normCriticite(v) {
  const s = (v || '').toLowerCase()
  if (s.startsWith('crit')) return 'Critique'
  if (s.startsWith('maj')) return 'Majeure'
  if (s.startsWith('min')) return 'Mineure'
  return null
}

export default function Ecarts() {
  const { ecarts, criteres, recharger, editeur } = useData()
  const [filtre, setFiltre] = useState('tous')
  const [criticite, setCriticite] = useState('')
  const [recherche, setRecherche] = useState('')
  const [perimetre, setPerimetre] = useState('')
  const [nouveau, setNouveau] = useState({ description: '', zone: '', criticite: 'Majeure', critere_id: '' })
  const [message, setMessage] = useState('')
  const libelle = Object.fromEntries(criteres.map((c) => [c.id, `${c.id} · ${c.intitule}`]))

  const liste = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    return ecarts.filter(
      (e) =>
        (filtre === 'tous' || (filtre === 'libres' ? !e.critere_id : e.critere_id)) &&
        (!criticite || e.criticite === criticite) &&
        (!perimetre || e.perimetre === perimetre) &&
        (!q || `${e.description} ${e.zone || ''} ${e.num_backlog || ''}`.toLowerCase().includes(q)),
    )
  }, [ecarts, filtre, criticite, recherche, perimetre])

  const nbLibres = ecarts.filter((e) => !e.critere_id).length

  async function changerCritere(e, critere_id) {
    const { error } = await supabase.from('ecarts').update({ critere_id: critere_id || null }).eq('id', e.id)
    if (error) setMessage(error.message)
    await recharger()
  }

  async function ajouter(ev) {
    ev.preventDefault()
    if (!nouveau.description.trim()) return
    const { error } = await supabase.from('ecarts').insert({
      description: nouveau.description.trim(),
      zone: nouveau.zone.trim() || null,
      criticite: nouveau.criticite,
      statut_backlog: 'Ouvert',
      critere_id: nouveau.critere_id || null,
    })
    if (error) setMessage(error.message)
    else {
      setNouveau({ description: '', zone: '', criticite: 'Majeure', critere_id: '' })
      await recharger()
    }
  }

  async function importer(ev) {
    const f = ev.target.files[0]
    if (!f) return
    setMessage('Import en cours…')
    const lignes = lireCsv(await f.text())
    const entetes = lignes[0].map((h) => h.trim().toLowerCase())
    const col = (...noms) => entetes.findIndex((h) => noms.some((n) => h.includes(n)))
    const iDesc = col('description', 'ecart', 'écart')
    if (iDesc < 0) {
      setMessage('Colonne « Description » introuvable dans le fichier.')
      ev.target.value = ''
      return
    }
    const iNum = col('n° ref', 'numero', 'numéro', 'n°')
    const iZone = col('zone')
    const iCrit = col('criticit')
    const iStat = col('statut')
    const iCritere = col('critère', 'critere')
    const ids = new Set(criteres.map((c) => c.id))
    const lignesValides = lignes.slice(1).filter((l) => (l[iDesc] || '').trim())
    const aInserer = lignesValides.map((l) => {
      const crit = iCritere >= 0 ? (l[iCritere] || '').trim().toUpperCase() : ''
      return {
        num_backlog: iNum >= 0 ? (l[iNum] || '').trim() || null : null,
        description: l[iDesc].trim(),
        zone: iZone >= 0 ? (l[iZone] || '').trim() || null : null,
        criticite: iCrit >= 0 ? normCriticite(l[iCrit]) : null,
        statut_backlog: iStat >= 0 ? (l[iStat] || '').trim() || null : null,
        critere_id: ids.has(crit) ? crit : null,
      }
    })
    const { error } = await supabase.from('ecarts').insert(aInserer)
    setMessage(error ? error.message : `${aInserer.length} écarts importés.`)
    ev.target.value = ''
    await recharger()
  }

  async function supprimer(e) {
    if (!window.confirm('Supprimer cet écart de la plateforme ?')) return
    await supabase.from('ecarts').delete().eq('id', e.id)
    await recharger()
  }

  return (
    <>
      <div className="tb">
        <div className="t">Écarts · {ecarts.length}</div>
        {editeur && (
          <label className="btn2 fichier">
            Importer un CSV
            <input type="file" accept=".csv,text/csv" onChange={importer} hidden />
          </label>
        )}
      </div>
      <p className="mut petit">
        Les écarts du backlog expliquent pourquoi un critère n'est pas atteint. Rattache chaque écart au critère qu'il bloque. Un écart non rattaché n'affecte aucun indicateur.
      </p>
      {message && <div className="message">{message}</div>}

      {editeur && (
        <form className="carte ajout" onSubmit={ajouter}>
          <input className="in large" placeholder="Nouvel écart (description)" value={nouveau.description} onChange={(e) => setNouveau({ ...nouveau, description: e.target.value })} />
          <input className="in" placeholder="Zone" value={nouveau.zone} onChange={(e) => setNouveau({ ...nouveau, zone: e.target.value })} />
          <select className="in" value={nouveau.criticite} onChange={(e) => setNouveau({ ...nouveau, criticite: e.target.value })}>
            <option>Critique</option><option>Majeure</option><option>Mineure</option>
          </select>
          <select className="in" value={nouveau.critere_id} onChange={(e) => setNouveau({ ...nouveau, critere_id: e.target.value })}>
            <option value="">Critère bloqué…</option>
            {criteres.map((c) => <option key={c.id} value={c.id}>{c.id} · {c.intitule.slice(0, 60)}</option>)}
          </select>
          <button className="btn" disabled={!nouveau.description.trim()}>Ajouter</button>
        </form>
      )}

      <div className="flt">
        <input className="in recherche" placeholder="Rechercher…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
        <select className="in" value={filtre} onChange={(e) => setFiltre(e.target.value)}>
          <option value="tous">Tous les écarts</option>
          <option value="lies">Rattachés à un critère</option>
          <option value="libres">Non rattachés ({nbLibres})</option>
        </select>
        <select className="in" value={criticite} onChange={(e) => setCriticite(e.target.value)}>
          <option value="">Toutes criticités</option>
          <option>Critique</option><option>Majeure</option><option>Mineure</option>
        </select>
        <select className="in" value={perimetre} onChange={(e) => setPerimetre(e.target.value)}>
          <option value="">MADIBA et transversaux</option>
          <option value="MADIBA">MADIBA uniquement</option>
          <option value="Transversal">Transversaux (tous sites)</option>
        </select>
        <span className="mut petit">{liste.length} affiché{liste.length > 1 ? 's' : ''}</span>
      </div>

      {liste.length === 0 ? (
        <div className="carte">{ecarts.length === 0 ? 'Aucun écart enregistré pour l\'instant.' : 'Aucun écart ne correspond aux filtres.'}</div>
      ) : (
        <div className="defile">
          <table className="t carte-table">
            <thead><tr><th>Écart</th><th>Zone</th><th>Criticité</th><th>Critère bloqué</th><th>Statut backlog</th><th /></tr></thead>
            <tbody>
              {liste.map((e) => (
                <tr key={e.id}>
                  <td>
                    {e.description}
                    <div className="mut petit">
                      {e.num_backlog && `Backlog n° ${e.num_backlog}`}
                      {e.perimetre === 'Transversal' && <span className="tag" style={{ marginLeft: 6 }}>Transversal</span>}
                    </div>
                  </td>
                  <td>{e.zone || '—'}</td>
                  <td><span className={`chip c-${(e.criticite || '').toLowerCase()}`}>{e.criticite || '—'}</span></td>
                  <td>
                    {editeur ? (
                      <select className={`in compact ${e.critere_id ? '' : 'orange'}`} value={e.critere_id || ''} onChange={(ev) => changerCritere(e, ev.target.value)}>
                        <option value="">À rattacher…</option>
                        {criteres.map((c) => <option key={c.id} value={c.id}>{c.id} · {c.intitule.slice(0, 50)}</option>)}
                      </select>
                    ) : e.critere_id ? libelle[e.critere_id] : '—'}
                    {e.critere_id && <button className="lien petit" onClick={() => naviguer(`/critere/${e.critere_id}`)}>Voir</button>}
                  </td>
                  <td>{e.statut_backlog || '—'}</td>
                  <td>{editeur && <button className="lien rouge petit" onClick={() => supprimer(e)}>Supprimer</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
