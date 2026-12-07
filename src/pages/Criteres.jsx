import { useMemo, useState } from 'react'
import { useData, naviguer } from '../data.js'
import { calcul, enRetard, formatDate, fmtPct, STATUTS } from '../lib/kpi.js'
import { Barre } from '../components.jsx'
import StatutSelect from '../StatutSelect.jsx'

function exporterCsv(criteres, domaines) {
  const nom = Object.fromEntries(domaines.map((d) => [d.code, d.nom]))
  const entetes = ['N°', 'Domaine', 'Jalon', 'Critère', 'Preuve attendue', 'Référence', 'Poids', 'Statut', 'Responsable', 'Échéance', 'Motif']
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lignes = criteres.map((c) =>
    [c.id, `${c.domaine}. ${nom[c.domaine]}`, c.jalon, c.intitule, c.preuve_attendue, c.reference, c.poids, c.statut, c.responsable, c.echeance ? formatDate(c.echeance) : '', c.motif].map(esc).join(';'),
  )
  const blob = new Blob(['﻿' + [entetes.map(esc).join(';'), ...lignes].join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'checklist-site-readiness-madiba.csv'
  a.click()
}

export default function Criteres({ domaineInitial }) {
  const { criteres, domaines, jalons, nbPreuves } = useData()
  const [recherche, setRecherche] = useState('')
  const [domaine, setDomaine] = useState(domaineInitial || '')
  const [jalon, setJalon] = useState('')
  const [statut, setStatut] = useState('')
  const [bloquants, setBloquants] = useState(false)
  const [retard, setRetard] = useState(false)

  const filtres = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    return criteres.filter(
      (c) =>
        (!domaine || c.domaine === domaine) &&
        (!jalon || c.jalon === jalon) &&
        (!statut || c.statut === statut) &&
        (!bloquants || c.poids === 3) &&
        (!retard || enRetard(c)) &&
        (!q || `${c.id} ${c.intitule} ${c.responsable || ''} ${c.reference || ''}`.toLowerCase().includes(q)),
    )
  }, [criteres, recherche, domaine, jalon, statut, bloquants, retard])

  const groupes = domaines
    .map((d) => ({ ...d, liste: filtres.filter((c) => c.domaine === d.code), k: calcul(criteres.filter((c) => c.domaine === d.code)) }))
    .filter((g) => g.liste.length > 0)

  return (
    <>
      <div className="tb">
        <div className="t">Critères · {filtres.length}{filtres.length !== criteres.length ? ` sur ${criteres.length}` : ''}</div>
        <button className="btn2" onClick={() => exporterCsv(filtres, domaines)}>Exporter (Excel)</button>
      </div>
      <div className="flt">
        <input className="in recherche" placeholder="Rechercher…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
        <select className="in" value={domaine} onChange={(e) => setDomaine(e.target.value)}>
          <option value="">Tous les domaines</option>
          {domaines.map((d) => <option key={d.code} value={d.code}>{d.code} · {d.nom}</option>)}
        </select>
        <select className="in" value={jalon} onChange={(e) => setJalon(e.target.value)}>
          <option value="">Tous les jalons</option>
          {jalons.map((j) => <option key={j.code} value={j.code}>{j.code} · {j.nom}</option>)}
        </select>
        <select className="in" value={statut} onChange={(e) => setStatut(e.target.value)}>
          <option value="">Tous les statuts</option>
          {STATUTS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <label className="case petit"><input type="checkbox" checked={bloquants} onChange={(e) => setBloquants(e.target.checked)} /> Bloquants (poids 3)</label>
        <label className="case petit"><input type="checkbox" checked={retard} onChange={(e) => setRetard(e.target.checked)} /> En retard</label>
      </div>

      {groupes.length === 0 && <div className="carte">Aucun critère ne correspond aux filtres.</div>}
      {groupes.map((g) => (
        <div key={g.code} className="groupe">
          <div className="entete-groupe">
            <b>{g.code} · {g.nom}</b>
            <span className="avancement"><Barre valeur={g.k.pct} alerte={g.k.pct < 25} /> {fmtPct(g.k.pct)}</span>
          </div>
          <div className="defile">
            <table className="t carte-table">
              <thead>
                <tr><th>N°</th><th>Critère</th><th>Poids</th><th>Jalon</th><th>Responsable</th><th>Échéance</th><th>Preuves</th><th>Statut</th></tr>
              </thead>
              <tbody>
                {g.liste.map((c) => (
                  <tr key={c.id} className={`cliquable ${c.statut === 'Non applicable' ? 'grise' : ''}`} onClick={() => naviguer(`/critere/${c.id}`)}>
                    <td>{c.id}</td>
                    <td>{c.intitule}</td>
                    <td>{c.poids}</td>
                    <td>{c.jalon}</td>
                    <td>{c.responsable || '—'}</td>
                    <td className={enRetard(c) ? 'rouge' : ''}>{formatDate(c.echeance)}</td>
                    <td>{nbPreuves[c.id] ? `✓ ${nbPreuves[c.id]}` : '—'}</td>
                    <td onClick={(e) => e.stopPropagation()}><StatutSelect critere={c} compact /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </>
  )
}
