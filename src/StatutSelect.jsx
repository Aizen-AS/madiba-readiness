import { useState } from 'react'
import { supabase } from './supabase.js'
import { useData, naviguer } from './data.js'
import { STATUTS } from './lib/kpi.js'
import { Modale, Chip } from './components.jsx'

// Liste déroulante de statut qui applique les règles :
// « Atteint » exige une preuve, « Bloqué » et « Non applicable » exigent un motif.
export default function StatutSelect({ critere, compact = false }) {
  const { recharger, editeur, nbPreuves } = useData()
  const [demande, setDemande] = useState(null)
  const [motif, setMotif] = useState('')
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)

  async function enregistrer(statut, motifSaisi) {
    setEnCours(true)
    setErreur('')
    const maj = { statut }
    if (motifSaisi !== undefined) maj.motif = motifSaisi
    const { error } = await supabase.from('criteres').update(maj).eq('id', critere.id)
    setEnCours(false)
    if (error) {
      setErreur(error.message)
      return false
    }
    await recharger()
    return true
  }

  async function choisir(statut) {
    if (statut === critere.statut) return
    if (statut === 'Atteint' && !nbPreuves[critere.id]) {
      setDemande({ type: 'preuve' })
      return
    }
    if (statut === 'Bloqué' || statut === 'Non applicable') {
      setMotif(critere.statut === statut ? critere.motif || '' : '')
      setDemande({ type: 'motif', statut })
      return
    }
    await enregistrer(statut)
  }

  if (!editeur) return <Chip statut={critere.statut} />

  return (
    <>
      <select
        className={`select-statut ${compact ? 'compact' : ''} st-${critere.statut.replace(/\s/g, '-')}`}
        value={critere.statut}
        disabled={enCours}
        onChange={(e) => choisir(e.target.value)}
        onClick={(e) => e.stopPropagation()}
      >
        {STATUTS.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      {erreur && !demande && <div className="message">{erreur}</div>}
      {demande && demande.type === 'preuve' && (
        <Modale titre={`${critere.id} · preuve requise`} onFermer={() => setDemande(null)}>
          <p>Un critère ne peut passer à « Atteint » qu'avec au moins une preuve (référence d'un document approuvé ou fichier joint).</p>
          <p className="mut">Preuve attendue : {critere.preuve_attendue}</p>
          <div className="actions">
            <button className="btn2" onClick={() => setDemande(null)}>Annuler</button>
            <button className="btn" onClick={() => naviguer(`/critere/${critere.id}`)}>Ajouter une preuve</button>
          </div>
        </Modale>
      )}
      {demande && demande.type === 'motif' && (
        <Modale titre={`${critere.id} · ${demande.statut}`} onFermer={() => setDemande(null)}>
          <label className="lab">
            {demande.statut === 'Bloqué' ? 'Motif du blocage' : 'Justification (le critère sortira du calcul)'}
          </label>
          <textarea className="in" rows={3} value={motif} onChange={(e) => setMotif(e.target.value)} autoFocus />
          {erreur && <div className="message">{erreur}</div>}
          <div className="actions">
            <button className="btn2" onClick={() => setDemande(null)}>Annuler</button>
            <button
              className="btn"
              disabled={!motif.trim() || enCours}
              onClick={async () => {
                if (await enregistrer(demande.statut, motif.trim())) setDemande(null)
              }}
            >
              Enregistrer
            </button>
          </div>
        </Modale>
      )}
    </>
  )
}
