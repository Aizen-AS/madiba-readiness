import { useEffect, useState } from 'react'
import { supabase } from '../supabase.js'
import { useData } from '../data.js'
import { calcul, tendance, enRetard, formatDate, formatMois, fmtPct, aujourdhui } from '../lib/kpi.js'
import { Barre } from '../components.jsx'

export default function Rapport() {
  const { criteres, domaines, jalons, snapshots } = useData()
  const [progres, setProgres] = useState([])
  const g = calcul(criteres)
  const tend = tendance(snapshots, g.pct)
  const intitule = Object.fromEntries(criteres.map((c) => [c.id, c.intitule]))

  useEffect(() => {
    const d = new Date()
    d.setDate(d.getDate() - 7)
    supabase
      .from('historique')
      .select('critere_id, date')
      .eq('champ', 'Statut')
      .eq('nouvelle', 'Atteint')
      .gte('date', d.toISOString())
      .order('date', { ascending: false })
      .then(({ data }) => {
        const vus = new Set()
        setProgres((data || []).filter((h) => !vus.has(h.critere_id) && vus.add(h.critere_id)))
      })
  }, [])

  const bloques = criteres.filter((c) => c.statut === 'Bloqué').sort((a, b) => b.poids - a.poids)
  const retards = criteres.filter(enRetard).sort((a, b) => (a.echeance < b.echeance ? -1 : 1))

  return (
    <>
      <div className="tb pas-imprime">
        <div className="t">Rapport d'une page</div>
        <button className="btn" onClick={() => window.print()}>Imprimer / enregistrer en PDF</button>
      </div>
      <p className="mut petit pas-imprime">Sur téléphone : « Imprimer » puis « Enregistrer en PDF » ou « Partager ».</p>

      <div className="a4">
        <h1 className="titre-rapport">Site readiness MADIBA · Point au {formatDate(aujourdhui())}</h1>
        <div className="r-kpi">
          <div><div className="mut">Global</div><div className="r-gros">{fmtPct(g.pct)}</div>{tend.evolution !== null && <div className={tend.evolution >= 0 ? 'vert' : 'rouge'}>{tend.evolution >= 0 ? '+' : ''}{String(tend.evolution).replace('.', ',')} pt sur 7 jours</div>}</div>
          {jalons.map((j) => {
            const k = calcul(criteres.filter((c) => c.jalon === j.code))
            return <div key={j.code}><div className="mut">{j.code} · {j.nom}</div><div className="r-moyen">{fmtPct(k.pct)}</div><div className="mut">{k.bloquantsRestants === 0 ? 'franchi' : `${k.bloquantsRestants} bloquants restants`}</div></div>
          })}
          <div><div className="mut">Date prévue</div><div className="r-moyen">{tend.datePrevue ? formatMois(tend.datePrevue) : '—'}</div></div>
        </div>

        <h2 className="r-titre">Par domaine</h2>
        <table className="r-domaines">
          <tbody>
            {domaines.map((d) => {
              const k = calcul(criteres.filter((c) => c.domaine === d.code))
              return (
                <tr key={d.code}>
                  <td>{d.code} · {d.nom}</td>
                  <td className="barre"><Barre valeur={k.pct} alerte={k.pct < 25} /></td>
                  <td className="val">{fmtPct(k.pct)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>

        <h2 className="r-titre">Critères atteints sur les 7 derniers jours ({progres.length})</h2>
        <p>{progres.length ? progres.map((h) => `${h.critere_id} ${intitule[h.critere_id] || ''}`).join(' · ') : 'Aucun.'}</p>

        <h2 className="r-titre">Points bloqués à arbitrer ({bloques.length})</h2>
        {bloques.length ? (
          <ul>{bloques.map((c) => <li key={c.id}><b>{c.id}</b> {c.intitule}{c.motif ? ` : ${c.motif}` : ''}</li>)}</ul>
        ) : <p>Aucun.</p>}

        <h2 className="r-titre">En retard ({retards.length})</h2>
        {retards.length ? (
          <ul>{retards.slice(0, 12).map((c) => <li key={c.id}><b>{c.id}</b> {c.intitule} · échéance {formatDate(c.echeance)}{c.responsable ? ` · ${c.responsable}` : ''}</li>)}{retards.length > 12 && <li>et {retards.length - 12} autres…</li>}</ul>
        ) : <p>Aucun.</p>}
        <p className="mut r-pied">Readiness = poids des critères atteints ÷ poids total des critères applicables (108 critères, poids 1 à 3). Un critère n'est atteint qu'avec une preuve.</p>
      </div>
    </>
  )
}
