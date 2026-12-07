import { STATUT_CLASSE, fmtPct } from './lib/kpi.js'

export function Chip({ statut }) {
  return <span className={`chip ${STATUT_CLASSE[statut] || ''}`}>{statut}</span>
}

export function Barre({ valeur, alerte = false }) {
  return (
    <div className="bar">
      <i style={{ width: `${Math.max(0, Math.min(100, valeur))}%`, background: alerte ? 'var(--red)' : undefined }} />
    </div>
  )
}

export function Kpi({ valeur, libelle, couleur }) {
  return (
    <div className="carte kpi">
      <div className="v" style={couleur ? { color: couleur } : undefined}>{valeur}</div>
      <div className="l">{libelle}</div>
    </div>
  )
}

// Courbe d'évolution du readiness global
export function Courbe({ points, hauteur = 110 }) {
  const L = 400
  const H = hauteur
  const m = 14
  if (!points || points.length < 2) {
    return <p className="mut petit">La courbe apparaîtra après la première photo hebdomadaire (chaque lundi).</p>
  }
  const t0 = new Date(points[0].date).getTime()
  const t1 = new Date(points[points.length - 1].date).getTime()
  const x = (d) => m + ((new Date(d).getTime() - t0) / Math.max(1, t1 - t0)) * (L - 2 * m)
  const y = (v) => H - m - (v / 100) * (H - 2 * m)
  const pts = points.map((p) => `${x(p.date).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')
  const dernier = points[points.length - 1]
  return (
    <svg width="100%" viewBox={`0 0 ${L} ${H}`} role="img" aria-label="Évolution du readiness">
      <line x1={m} y1={y(100)} x2={L - m} y2={y(100)} stroke="#E1E4EA" strokeDasharray="3 3" />
      <line x1={m} y1={y(0)} x2={L - m} y2={y(0)} stroke="#E1E4EA" />
      <text x={m} y={y(100) - 3} fontSize="9" fill="#677085">100 %</text>
      <polyline fill="none" stroke="#2E4170" strokeWidth="2" points={pts} />
      <circle cx={x(dernier.date)} cy={y(dernier.v)} r="3" fill="#2E4170" />
      <text x={x(dernier.date) - 4} y={y(dernier.v) - 7} fontSize="10" textAnchor="end" fill="#1F2430">{fmtPct(dernier.v)}</text>
    </svg>
  )
}

export function Modale({ titre, children, onFermer }) {
  return (
    <div className="voile" onClick={onFermer}>
      <div className="modale carte" onClick={(e) => e.stopPropagation()}>
        <div className="tb">
          <div className="t">{titre}</div>
          <button className="lien" onClick={onFermer}>Fermer</button>
        </div>
        {children}
      </div>
    </div>
  )
}
