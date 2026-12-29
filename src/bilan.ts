// Relit le texte de « Copier mon bilan » de l'ancienne page de séances.
import { etiquettes } from '@/minuteur'
import type { Op, Seance } from '../partage/ops.js'

export function lisBilan(brut: string, L: Seance[]) {
  const t = brut.replace(/\r/g, '').replace(/\u00a0/g, ' '), s = L.find((x) => new RegExp('Bilan ' + x.id + '\\b', 'i').test(t))
  if (!s) return null
  const [corps, ...suite] = t.split(/^Ressenti : /m), note = suite.join('Ressenti : ').trim(), ops: Op[] = []
  let series = 0, charges = 0
  for (const l of corps.split('\n')) {
    const m = l.trim().match(/^[-•–] ?(.+?) \(([^)]*)\) : (?:(pas fait|fait)|(\d+)\/\d+ séries)(?:, (.+?) kg)?/), e = m && s.ex.find((x) => x.n === m[1])
    if (!m || !e) continue
    const max = etiquettes(e).length, n = m[3] ? (m[3] === 'fait' ? max : 0) : Math.min(max, +m[4])
    for (let i = 0; i < n; i++) ops.push({ t: 'fait', k: `${e.id}.${i}`, v: true })
    series += n
    if (m[5] && e.kg) { ops.push({ t: 'kg', k: e.id, v: m[5].slice(0, 6) }); charges++ }
  }
  if (note && note !== 'rien noté') ops.push({ t: 'note', k: s.id, v: note.slice(0, 2000) })
  return ops.length ? { id: s.id, ops, series, charges } : null
}
