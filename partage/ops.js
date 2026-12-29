// Une seule façon de modifier les données, utilisée par le navigateur (tout de suite) et par le serveur (pour de bon).
// Chaque opération peut être rejouée sans effet de bord : le téléphone garde en file celles qui ne sont pas parties.
/** Repères conseillés. Les grammes correspondent aux calories, et les fibres sont un objectif à part. */
export const CONSEILS = { ski: { kcal: 2600, prot: 150, fib: 30, glu: 320, lip: 80 }, retour: { kcal: 2350, prot: 150, fib: 30, glu: 270, lip: 75 } }
export const VIDE = { v: 2, jours: {}, cible: { ...CONSEILS.ski, eau: 200, eauSport: 350, gourde: 50 }, seances: [], fait: {}, kg: {}, notes: {}, savoir: '', eau: {}, sport: {}, pris: {}, reperes: {}, frigo: '' }
export const CLES = ['kcal', 'prot', 'fib', 'glu', 'lip']
/** Ajoute ce qui manque aux données enregistrées avant l'arrivée d'une nouveauté. */
export const complete = (e) => ({ ...VIDE, ...e, v: VIDE.v, cible: { ...VIDE.cible, ...e?.cible, ...(e?.v === 1 && anciennes(e.cible)) } })
// Version 1 : les cibles de départ jamais modifiées passent aux nouvelles, une seule fois. Une cible réglée à la main reste.
const anciennes = (c) => c?.kcal === 2600 && c.glu === 300 && c.lip === 85 ? { glu: 320, lip: 80, ...(c.prot === 125 && { prot: 150 }) } : {}

/** Vrai si la personne l'a coché, ou si une séance de ce jour a été commencée. Son choix passe avant. */
export const aBouge = (e, jour) => e.sport[jour] ?? e.seances.some((s) => s.date === jour && s.ex.some((x) => Object.keys(e.fait).some((k) => k.startsWith(x.id + '.'))))
export const cibleEau = (e, jour) => aBouge(e, jour) ? Math.max(e.cible.eau, e.cible.eauSport) : e.cible.eau

const sans = (o, k) => { const { [k]: _, ...r } = o; return r }
export function applique(e, op) {
  switch (op.t) {
    case 'repas+': { const l = e.jours[op.jour] ?? [], deja = l.some((r) => r.id === op.repas.id); return { ...e, jours: { ...e.jours, [op.jour]: deja ? l.map((r) => r.id === op.repas.id ? op.repas : r) : [...l, op.repas] } } }
    case 'repas-': { const l = (e.jours[op.jour] ?? []).filter((r) => r.id !== op.id); return { ...e, jours: l.length ? { ...e.jours, [op.jour]: l } : sans(e.jours, op.jour) } }
    case 'fait': return { ...e, fait: op.v ? { ...e.fait, [op.k]: 1 } : sans(e.fait, op.k) }
    case 'kg': return { ...e, kg: op.v ? { ...e.kg, [op.k]: op.v } : sans(e.kg, op.k) }
    case 'note': return { ...e, notes: op.v ? { ...e.notes, [op.k]: op.v } : sans(e.notes, op.k) }
    case 'eau+': return { ...e, eau: { ...e.eau, [op.jour]: { ...e.eau[op.jour], [op.id]: op.cl } } }
    case 'eau-': return { ...e, eau: { ...e.eau, [op.jour]: sans(e.eau[op.jour] ?? {}, op.id) } }
    case 'sport': return { ...e, sport: { ...e.sport, [op.jour]: op.v } }
    case 'pris': return { ...e, pris: { ...e.pris, [op.jour]: op.v ? { ...e.pris[op.jour], [op.k]: 1 } : sans(e.pris[op.jour] ?? {}, op.k) } }
    case 'reperes': return { ...e, reperes: { ...e.reperes, ...op.v } }
    case 'frigo': return { ...e, frigo: op.v }
    case 'savoir': return { ...e, savoir: op.v }
    case 'cible': return { ...e, cible: { ...e.cible, ...op.v } }
    case 'programme': {
      const sup = new Set(op.supprimer ?? []), neuves = new Map(op.seances.map((s) => [s.id, s]))
      const l = e.seances.filter((s) => !sup.has(s.id)).map((s) => { const n = neuves.get(s.id); neuves.delete(s.id); return n ?? s })
      return { ...e, seances: [...l, ...neuves.values()].sort((a, b) => (a.date || '9').localeCompare(b.date || '9')) }
    }
    default: return e
  }
}
export const rejoue = (e, ops) => ops.reduce(applique, e)
