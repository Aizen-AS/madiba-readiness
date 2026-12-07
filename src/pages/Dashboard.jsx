import { useData, naviguer } from '../data.js'
import { calcul, tendance, formatMois, fmtPct, formatDate, aujourdhui } from '../lib/kpi.js'
import { Barre, Kpi, Courbe, Chip } from '../components.jsx'

export default function Dashboard() {
  const { criteres, domaines, jalons, ecarts, snapshots } = useData()
  const g = calcul(criteres)
  const tend = tendance(snapshots, g.pct)
  const parJalon = jalons.map((j) => ({ ...j, k: calcul(criteres.filter((c) => c.jalon === j.code)) }))
  const parDomaine = domaines
    .map((d) => ({ ...d, k: calcul(criteres.filter((c) => c.domaine === d.code)) }))
    .sort((a, b) => a.k.pct - b.k.pct)
  const ecartsCritiques = ecarts.filter((e) => e.criticite === 'Critique' && e.critere_id && !/clôtur/i.test(e.statut_backlog || '')).length
  const bloquants = criteres.filter((c) => c.statut === 'Bloqué').sort((a, b) => b.poids - a.poids)

  return (
    <>
      <div className="tb">
        <div className="t">
          Site readiness · MADIBA <span className="mut normal">au {formatDate(aujourdhui())}</span>
        </div>
        <div className="boutons">
          <a className="btn2" href="#/rapport">Rapport</a>
          <a className="btn" href="#/criteres">Mettre à jour un critère</a>
        </div>
      </div>

      <div className="ligne-haut">
        <div className="carte global">
          <div className="mut petit">Readiness global</div>
          <div className="gros">{fmtPct(g.pct)}</div>
          {tend.evolution !== null && (
            <div className={`petit ${tend.evolution >= 0 ? 'vert' : 'rouge'}`}>
              {tend.evolution >= 0 ? '+' : ''}{String(tend.evolution).replace('.', ',')} point{Math.abs(tend.evolution) >= 2 ? 's' : ''} sur 7 jours
            </div>
          )}
          <div className="mut petit" style={{ marginTop: 4 }}>
            {g.nbAtteints} critère{g.nbAtteints > 1 ? 's' : ''} atteint{g.nbAtteints > 1 ? 's' : ''} sur {g.nb}
          </div>
          <div className="mut petit" style={{ marginTop: 4 }}>
            Date prévue à ce rythme :{' '}
            <b className="encre">{tend.datePrevue ? formatMois(tend.datePrevue) : 'pas encore calculable'}</b>
          </div>
        </div>
        <div className="grille3">
          {parJalon.map((j) => (
            <a key={j.code} className="carte gate" href={`#/jalons/${j.code}`}>
              <b>{j.code} · {j.nom}</b>
              <div className="p">{fmtPct(j.k.pct)}</div>
              <Barre valeur={j.k.pct} />
              <div className="mut petit" style={{ marginTop: 5 }}>
                {j.k.bloquantsRestants === 0 ? 'Jalon franchi' : `${j.k.bloquantsRestants} critère${j.k.bloquantsRestants > 1 ? 's' : ''} bloquant${j.k.bloquantsRestants > 1 ? 's' : ''} restant${j.k.bloquantsRestants > 1 ? 's' : ''}`}
              </div>
            </a>
          ))}
        </div>
      </div>

      <div className="grille3 marge">
        <Kpi valeur={g.bloques} couleur={g.bloques ? 'var(--red)' : undefined} libelle={`Critères bloqués, dont ${g.bloquesBloquants} bloquant${g.bloquesBloquants > 1 ? 's' : ''} (poids 3)`} />
        <Kpi valeur={g.retard} couleur={g.retard ? 'var(--ora)' : undefined} libelle="Critères en retard sur leur échéance" />
        <Kpi valeur={ecartsCritiques} libelle="Écarts critiques ouverts rattachés à des critères" />
      </div>

      <div className="deux-col">
        <div className="carte">
          <div className="titre-carte">Readiness par domaine</div>
          <table className="domaines">
            <tbody>
              {parDomaine.map((d) => (
                <tr key={d.code} onClick={() => naviguer(`/criteres/${d.code}`)}>
                  <td className="nom">{d.code} · {d.nom}</td>
                  <td className="barre"><Barre valeur={d.k.pct} alerte={d.k.pct < 25} /></td>
                  <td className="val">{fmtPct(d.k.pct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="colonne">
          <div className="carte">
            <div className="titre-carte">Évolution du readiness</div>
            <Courbe points={tend.points} />
          </div>
          <div className="carte">
            <div className="titre-carte">Critères bloqués</div>
            {bloquants.length === 0 ? (
              <p className="mut petit">Aucun critère bloqué.</p>
            ) : (
              <table className="t">
                <tbody>
                  {bloquants.slice(0, 6).map((c) => (
                    <tr key={c.id} className="cliquable" onClick={() => naviguer(`/critere/${c.id}`)}>
                      <td>
                        <b>{c.id}</b> · {c.intitule}
                        {c.motif && <div className="mut petit">{c.motif}</div>}
                      </td>
                      <td><Chip statut={c.statut} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {bloquants.length > 6 && <a className="lien-fleche" href="#/criteres">Voir les {bloquants.length} critères bloqués →</a>}
          </div>
        </div>
      </div>
    </>
  )
}
