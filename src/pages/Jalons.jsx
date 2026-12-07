import { useState } from 'react'
import { useData, naviguer } from '../data.js'
import { calcul, enRetard, formatDate, fmtPct } from '../lib/kpi.js'
import StatutSelect from '../StatutSelect.jsx'

export default function Jalons({ jalonInitial }) {
  const { criteres, jalons, domaines, ecarts } = useData()
  const [choix, setChoix] = useState(jalonInitial || jalons[0]?.code)
  const [tous, setTous] = useState(false)
  const nomDomaine = Object.fromEntries(domaines.map((d) => [d.code, d.nom]))

  const jalon = jalons.find((j) => j.code === choix)
  const liste = criteres
    .filter((c) => c.jalon === choix && c.statut !== 'Atteint' && c.statut !== 'Non applicable')
    .filter((c) => tous || c.poids === 3)
    .sort((a, b) => {
      if (a.statut === 'Bloqué' && b.statut !== 'Bloqué') return -1
      if (b.statut === 'Bloqué' && a.statut !== 'Bloqué') return 1
      return (a.echeance || '9999') < (b.echeance || '9999') ? -1 : 1
    })
  const restantsAutres = criteres.filter((c) => c.jalon === choix && c.poids < 3 && c.statut !== 'Atteint' && c.statut !== 'Non applicable').length

  return (
    <>
      <div className="tb">
        <div className="t">Jalons</div>
      </div>
      <div className="onglets">
        {jalons.map((j) => {
          const k = calcul(criteres.filter((c) => c.jalon === j.code))
          return (
            <button key={j.code} className={`onglet ${choix === j.code ? 'on' : ''}`} onClick={() => setChoix(j.code)}>
              <b>{j.code} · {j.nom}</b>
              <span className="mut petit">
                {fmtPct(k.pct)} · {k.bloquantsRestants === 0 ? 'franchi' : `${k.bloquantsRestants} bloquant${k.bloquantsRestants > 1 ? 's' : ''} restant${k.bloquantsRestants > 1 ? 's' : ''}`}
              </span>
            </button>
          )
        })}
      </div>
      {jalon && <p className="mut petit">{jalon.description}</p>}
      <div className="tb" style={{ marginTop: 10 }}>
        <b>{tous ? 'Critères non atteints' : 'Critères bloquants (poids 3) non atteints'} · {liste.length}</b>
        <label className="petit case">
          <input type="checkbox" checked={tous} onChange={(e) => setTous(e.target.checked)} /> Afficher aussi les critères de poids 1 et 2
        </label>
      </div>
      {liste.length === 0 ? (
        <div className="carte">Aucun critère {tous ? '' : 'bloquant '}restant : {tous ? 'le jalon est entièrement atteint.' : 'le jalon est franchi.'}</div>
      ) : (
        <div className="defile">
          <table className="t carte-table">
            <thead>
              <tr><th>N°</th><th>Critère</th><th>Domaine</th><th>Responsable</th><th>Échéance</th><th>Écarts liés</th><th>Statut</th></tr>
            </thead>
            <tbody>
              {liste.map((c) => {
                const nbE = ecarts.filter((e) => e.critere_id === c.id && !/clôtur/i.test(e.statut_backlog || '')).length
                return (
                  <tr key={c.id} className="cliquable" onClick={() => naviguer(`/critere/${c.id}`)}>
                    <td>{c.id}</td>
                    <td>{c.intitule}</td>
                    <td className="mut">{nomDomaine[c.domaine]}</td>
                    <td>{c.responsable || '—'}</td>
                    <td className={enRetard(c) ? 'rouge' : ''}>{formatDate(c.echeance)}{enRetard(c) ? ' · en retard' : ''}</td>
                    <td>{nbE || '—'}</td>
                    <td onClick={(e) => e.stopPropagation()}><StatutSelect critere={c} compact /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {!tous && restantsAutres > 0 && (
        <p className="mut petit" style={{ marginTop: 8 }}>
          {restantsAutres} critère{restantsAutres > 1 ? 's' : ''} de poids 1 ou 2 reste{restantsAutres > 1 ? 'nt' : ''} ouvert{restantsAutres > 1 ? 's' : ''} : il{restantsAutres > 1 ? 's' : ''} ne bloque{restantsAutres > 1 ? 'nt' : ''} pas le franchissement du jalon.
        </p>
      )}
    </>
  )
}
