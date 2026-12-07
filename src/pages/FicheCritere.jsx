import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase.js'
import { useData, naviguer } from '../data.js'
import { calcul, enRetard, formatDate } from '../lib/kpi.js'
import StatutSelect from '../StatutSelect.jsx'

function nomFichierSur(nom) {
  return nom.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]/g, '_')
}

export default function FicheCritere({ id }) {
  const { criteres, domaines, jalons, ecarts, recharger, editeur } = useData()
  const c = criteres.find((x) => x.id === id)
  const [preuves, setPreuves] = useState([])
  const [historique, setHistorique] = useState([])
  const [form, setForm] = useState({ responsable: '', echeance: '', motif: '' })
  const [modifie, setModifie] = useState(false)
  const [message, setMessage] = useState('')
  const [libelle, setLibelle] = useState('')
  const [fichier, setFichier] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  const [ecartChoisi, setEcartChoisi] = useState('')
  const [nouvelEcart, setNouvelEcart] = useState({ description: '', criticite: 'Majeure', zone: '' })

  const chargerDetails = useCallback(async () => {
    const [p, h] = await Promise.all([
      supabase.from('preuves').select('*').eq('critere_id', id).order('created_at', { ascending: false }),
      supabase.from('historique').select('*').eq('critere_id', id).order('date', { ascending: false }).limit(50),
    ])
    setPreuves(p.data || [])
    setHistorique(h.data || [])
  }, [id])

  useEffect(() => {
    chargerDetails()
  }, [chargerDetails])

  useEffect(() => {
    if (c) {
      setForm({ responsable: c.responsable || '', echeance: c.echeance || '', motif: c.motif || '' })
      setModifie(false)
    }
  }, [c])

  if (!c) return <div className="carte">Critère introuvable. <a href="#/criteres">Retour à la liste</a></div>

  const domaine = domaines.find((d) => d.code === c.domaine)
  const jalon = jalons.find((j) => j.code === c.jalon)
  const lies = ecarts.filter((e) => e.critere_id === c.id)
  const libres = ecarts.filter((e) => !e.critere_id)
  const totalGlobal = calcul(criteres).total
  const totalJalon = calcul(criteres.filter((x) => x.jalon === c.jalon)).total
  const effetGlobal = totalGlobal ? Math.round((1000 * c.poids) / totalGlobal) / 10 : 0
  const effetJalon = totalJalon ? Math.round((1000 * c.poids) / totalJalon) / 10 : 0

  async function enregistrer() {
    setMessage('')
    const maj = { responsable: form.responsable.trim() || null, echeance: form.echeance || null }
    if (c.statut === 'Bloqué' || c.statut === 'Non applicable') {
      if (!form.motif.trim()) {
        setMessage('Le motif est obligatoire pour ce statut.')
        return
      }
      maj.motif = form.motif.trim()
    } else {
      maj.motif = form.motif.trim() || null
    }
    const { error } = await supabase.from('criteres').update(maj).eq('id', c.id)
    if (error) setMessage(error.message)
    else {
      await recharger()
      await chargerDetails()
      setMessage('Enregistré.')
    }
  }

  async function ajouterPreuve(e) {
    e.preventDefault()
    if (!libelle.trim() && !fichier) return
    setEnvoi(true)
    setMessage('')
    let chemin = null
    if (fichier) {
      chemin = `${c.id}/${Date.now()}-${nomFichierSur(fichier.name)}`
      const { error } = await supabase.storage.from('preuves').upload(chemin, fichier)
      if (error) {
        setMessage(`Envoi du fichier impossible : ${error.message}`)
        setEnvoi(false)
        return
      }
    }
    const { error } = await supabase.from('preuves').insert({ critere_id: c.id, libelle: libelle.trim() || fichier.name, fichier: chemin })
    setEnvoi(false)
    if (error) setMessage(error.message)
    else {
      setLibelle('')
      setFichier(null)
      e.target.reset()
      await recharger()
      await chargerDetails()
    }
  }

  async function ouvrir(p) {
    const { data, error } = await supabase.storage.from('preuves').createSignedUrl(p.fichier, 300)
    if (error) setMessage(error.message)
    else window.open(data.signedUrl, '_blank')
  }

  async function retirerPreuve(p) {
    if (c.statut === 'Atteint' && preuves.length === 1) {
      setMessage('Impossible de retirer la seule preuve d\'un critère « Atteint » : changez d\'abord son statut.')
      return
    }
    if (!window.confirm(`Retirer la preuve « ${p.libelle} » ?`)) return
    if (p.fichier) await supabase.storage.from('preuves').remove([p.fichier])
    await supabase.from('preuves').delete().eq('id', p.id)
    await recharger()
    await chargerDetails()
  }

  async function rattacher() {
    if (!ecartChoisi) return
    const { error } = await supabase.from('ecarts').update({ critere_id: c.id }).eq('id', ecartChoisi)
    if (error) setMessage(error.message)
    setEcartChoisi('')
    await recharger()
    await chargerDetails()
  }

  async function detacher(e) {
    await supabase.from('ecarts').update({ critere_id: null }).eq('id', e.id)
    await recharger()
    await chargerDetails()
  }

  async function creerEcart(ev) {
    ev.preventDefault()
    if (!nouvelEcart.description.trim()) return
    const { error } = await supabase.from('ecarts').insert({
      description: nouvelEcart.description.trim(),
      criticite: nouvelEcart.criticite,
      zone: nouvelEcart.zone.trim() || null,
      statut_backlog: 'Ouvert',
      critere_id: c.id,
    })
    if (error) setMessage(error.message)
    else {
      setNouvelEcart({ description: '', criticite: 'Majeure', zone: '' })
      await recharger()
      await chargerDetails()
    }
  }

  const maj = (champ) => (e) => {
    setForm({ ...form, [champ]: e.target.value })
    setModifie(true)
  }

  return (
    <>
      <div className="fil"><a href="#/criteres">Critères</a> › <a href={`#/criteres/${c.domaine}`}>{domaine?.nom}</a> › {c.id}</div>
      <div className="tb">
        <div className="t">{c.id} · {c.intitule}</div>
      </div>
      <div className="etiquettes">
        <span className="tag">{c.domaine} · {domaine?.nom}</span>
        <span className="tag">Jalon {c.jalon} · {jalon?.nom}</span>
        <span className="tag">Poids {c.poids}{c.poids === 3 ? ' · bloquant' : ''}</span>
      </div>

      <div className="fiche">
        <div className="colonne">
          <div className="deux-col serre">
            <div className="carte"><div className="lab">Preuve attendue</div>{c.preuve_attendue}</div>
            <div className="carte"><div className="lab">Référence réglementaire</div>{c.reference}</div>
          </div>

          <div className="carte">
            <div className="grille4">
              <div><div className="lab">Statut</div><StatutSelect critere={c} /></div>
              <div><div className="lab">Responsable</div><input className="in" value={form.responsable} onChange={maj('responsable')} disabled={!editeur} placeholder="Service ou personne" /></div>
              <div>
                <div className="lab">Échéance</div>
                <input className={`in ${enRetard(c) ? 'rouge' : ''}`} type="date" value={form.echeance} onChange={maj('echeance')} disabled={!editeur} />
              </div>
              <div className="bas">{editeur && <button className="btn" disabled={!modifie} onClick={enregistrer}>Enregistrer</button>}</div>
            </div>
            <div className="lab" style={{ marginTop: 10 }}>
              {c.statut === 'Bloqué' ? 'Motif du blocage' : c.statut === 'Non applicable' ? 'Justification « Non applicable »' : 'Commentaire'}
            </div>
            <textarea className="in" rows={2} value={form.motif} onChange={maj('motif')} disabled={!editeur} />
            {message && <div className="message">{message}</div>}
          </div>

          <div className="carte">
            <div className="titre-carte">Preuves ({preuves.length})</div>
            {preuves.length === 0 && <p className="mut petit">Aucune preuve. Le critère ne pourra passer à « Atteint » qu'avec au moins une preuve.</p>}
            {preuves.length > 0 && (
              <table className="t">
                <tbody>
                  {preuves.map((p) => (
                    <tr key={p.id}>
                      <td>{p.libelle}<div className="mut petit">{formatDate(p.created_at)} · {p.created_by || ''}</div></td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {p.fichier && <button className="lien" onClick={() => ouvrir(p)}>Ouvrir</button>}
                        {editeur && <button className="lien rouge" onClick={() => retirerPreuve(p)}>Retirer</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {editeur && (
              <form className="ajout" onSubmit={ajouterPreuve}>
                <input className="in" placeholder="Référence du document (ex. QV VMP 0001 v02 approuvé)" value={libelle} onChange={(e) => setLibelle(e.target.value)} />
                <input className="in" type="file" onChange={(e) => setFichier(e.target.files[0] || null)} />
                <button className="btn2" disabled={envoi || (!libelle.trim() && !fichier)}>{envoi ? 'Envoi…' : 'Ajouter la preuve'}</button>
              </form>
            )}
          </div>

          <div className="carte">
            <div className="titre-carte">Écarts qui bloquent ce critère ({lies.length})</div>
            {lies.length > 0 && (
              <table className="t">
                <thead><tr><th>Écart</th><th>Criticité</th><th>Statut backlog</th><th /></tr></thead>
                <tbody>
                  {lies.map((e) => (
                    <tr key={e.id}>
                      <td>{e.description}{e.zone && <div className="mut petit">{e.zone}</div>}</td>
                      <td><span className={`chip c-${(e.criticite || '').toLowerCase()}`}>{e.criticite || '—'}</span></td>
                      <td>{e.statut_backlog || '—'}</td>
                      <td>{editeur && <button className="lien" onClick={() => detacher(e)}>Détacher</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {editeur && (
              <>
                {libres.length > 0 && (
                  <div className="ajout">
                    <select className="in" value={ecartChoisi} onChange={(e) => setEcartChoisi(e.target.value)}>
                      <option value="">Rattacher un écart existant…</option>
                      {libres.map((e) => <option key={e.id} value={e.id}>{e.description.slice(0, 90)}</option>)}
                    </select>
                    <button className="btn2" disabled={!ecartChoisi} onClick={rattacher}>Rattacher</button>
                  </div>
                )}
                <form className="ajout" onSubmit={creerEcart}>
                  <input className="in large" placeholder="Nouvel écart (description)" value={nouvelEcart.description} onChange={(e) => setNouvelEcart({ ...nouvelEcart, description: e.target.value })} />
                  <input className="in" placeholder="Zone" value={nouvelEcart.zone} onChange={(e) => setNouvelEcart({ ...nouvelEcart, zone: e.target.value })} />
                  <select className="in" value={nouvelEcart.criticite} onChange={(e) => setNouvelEcart({ ...nouvelEcart, criticite: e.target.value })}>
                    <option>Critique</option><option>Majeure</option><option>Mineure</option>
                  </select>
                  <button className="btn2" disabled={!nouvelEcart.description.trim()}>Ajouter</button>
                </form>
              </>
            )}
          </div>
        </div>

        <div className="carte cote">
          <div className="titre-carte">Effet sur les KPI</div>
          <p className="petit">
            Une fois atteint : +{c.poids} point{c.poids > 1 ? 's' : ''} de poids, soit <b>+{String(effetGlobal).replace('.', ',')} point</b> de readiness global et <b>+{String(effetJalon).replace('.', ',')} points</b> sur {c.jalon}.
          </p>
          <div className="titre-carte" style={{ marginTop: 14 }}>Historique</div>
          {historique.length === 0 && <p className="mut petit">Aucune modification pour l'instant.</p>}
          {historique.map((h) => (
            <p key={h.id} className="petit hist">
              <b>{formatDate(h.date)}</b> · {h.champ}
              {h.ancienne || h.nouvelle ? ' : ' : ''}
              {h.ancienne && <span className="mut">{h.ancienne}</span>}
              {h.ancienne && h.nouvelle ? ' → ' : ''}
              {h.nouvelle}
              <span className="mut"> · {h.auteur}</span>
            </p>
          ))}
          <button className="lien" style={{ marginTop: 10 }} onClick={() => naviguer('/criteres')}>← Retour à la liste</button>
        </div>
      </div>
    </>
  )
}
