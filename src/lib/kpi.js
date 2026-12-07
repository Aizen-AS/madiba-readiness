export const STATUTS = ['Non démarré', 'En cours', 'Bloqué', 'Atteint', 'Non applicable']

export const STATUT_CLASSE = {
  'Non démarré': 's-ad',
  'En cours': 's-ec',
  'Bloqué': 's-bl',
  'Atteint': 's-cl',
  'Non applicable': 's-na',
}

export function aujourdhui() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function enRetard(c) {
  return Boolean(c.echeance) && c.echeance < aujourdhui() && c.statut !== 'Atteint' && c.statut !== 'Non applicable'
}

export function pct(atteint, total) {
  return total ? Math.round((1000 * atteint) / total) / 10 : 0
}

// Calcule les indicateurs sur un ensemble de critères
export function calcul(criteres) {
  const actifs = criteres.filter((c) => c.statut !== 'Non applicable')
  const total = actifs.reduce((s, c) => s + c.poids, 0)
  const atteint = actifs.filter((c) => c.statut === 'Atteint').reduce((s, c) => s + c.poids, 0)
  return {
    total,
    atteint,
    pct: pct(atteint, total),
    nb: actifs.length,
    nbAtteints: actifs.filter((c) => c.statut === 'Atteint').length,
    bloques: actifs.filter((c) => c.statut === 'Bloqué').length,
    bloquesBloquants: actifs.filter((c) => c.statut === 'Bloqué' && c.poids === 3).length,
    retard: actifs.filter(enRetard).length,
    bloquantsRestants: actifs.filter((c) => c.poids === 3 && c.statut !== 'Atteint').length,
  }
}

function joursEntre(a, b) {
  return (new Date(b) - new Date(a)) / 86400000
}

function ajouterJours(iso, n) {
  const d = new Date(iso)
  d.setDate(d.getDate() + Math.round(n))
  return d
}

// Évolution sur 7 jours et date prévue d'atteinte de 100 %
export function tendance(snapshots, actuel) {
  const auj = aujourdhui()
  const points = [...snapshots]
    .map((s) => ({ date: s.date, v: Number(s.global) }))
    .filter((s) => s.date < auj)
  points.push({ date: auj, v: actuel })
  points.sort((a, b) => (a.date < b.date ? -1 : 1))

  const ilYa7 = ajouterJours(auj, -7).toISOString().slice(0, 10)
  const ref = [...points].reverse().find((p) => p.date <= ilYa7) || points[0]
  const evolution = points.length > 1 ? Math.round((actuel - ref.v) * 10) / 10 : null

  const ilYa35 = ajouterJours(auj, -35).toISOString().slice(0, 10)
  const recents = points.filter((p) => p.date >= ilYa35)
  let datePrevue = null
  let rythme = null
  if (recents.length >= 2) {
    const premier = recents[0]
    const jours = joursEntre(premier.date, auj)
    if (jours >= 7) {
      const pente = (actuel - premier.v) / jours
      rythme = Math.round(pente * 7 * 10) / 10
      if (pente > 0 && actuel < 100) datePrevue = ajouterJours(auj, (100 - actuel) / pente)
    }
  }
  return { points, evolution, datePrevue, rythme }
}

export function formatDate(iso) {
  if (!iso) return '—'
  const [a, m, j] = String(iso).slice(0, 10).split('-')
  return `${j}/${m}/${a}`
}

export function formatMois(d) {
  if (!d) return null
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
  const jour = d.getDate()
  const moment = jour <= 10 ? 'début' : jour <= 20 ? 'mi-' : 'fin'
  return `${moment === 'mi-' ? 'mi-' : moment + ' '}${mois[d.getMonth()]} ${d.getFullYear()}`
}

export function fmtPct(v) {
  return `${String(v).replace('.', ',')} %`
}
