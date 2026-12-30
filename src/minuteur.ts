// Repos, efforts chronométrés et fractionnés. L'heure de fin est enregistrée : le compte reste juste si le téléphone se verrouille.
import { useSyncExternalStore } from 'react'
import { fais } from '@/etat'
import type { Exo } from '../partage/ops.js'

export interface Phase { l: string; s: number; w?: 1; k?: string }
interface T { ph: Phase[]; i: number; fin: number; pause: number | null }
export interface Aff { l: string; s: number; w: boolean; pause: boolean }
const CLE = 'portail-sport-minuteur'
let t: T | null = null, aff: Aff | null = null, ac: AudioContext | undefined, veille: WakeLockSentinel | undefined
try { t = JSON.parse(localStorage.getItem(CLE) ?? 'null') } catch { /* rien */ }
const abonnes = new Set<() => void>()
const garde = () => { try { if (t) localStorage.setItem(CLE, JSON.stringify(t)); else localStorage.removeItem(CLE) } catch { /* rien */ } }

// Son coupé, on n'ouvre aucun canal audio : sur iPhone, l'ouvrir suffit à interrompre une vidéo, même sans bip.
const CLE_MUET = 'portail-sport-muet'
let muet = false
try { muet = localStorage.getItem(CLE_MUET) === '1' } catch { /* rien */ }

function bip(f: number, d: number) {
  if (!ac) return
  try { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.35, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d) } catch { /* muet */ }
}
export function reveille() {
  if (!muet) try { ac ??= new AudioContext(); void ac.resume() } catch { /* pas de son */ }
  if (!veille || veille.released) navigator.wakeLock?.request('screen').then((w) => { veille = w }).catch(() => {})
}
function suivante(a: number) {
  const c = t!.ph[t!.i]
  if (c.k) fais({ t: 'fait', k: c.k, v: true })
  if (++t!.i >= t!.ph.length) { t = null; bip(1050, .6); void veille?.release().catch(() => {}) }
  else { const p = t!.ph[t!.i]; t!.fin = a + p.s * 1000; if (t!.pause != null) t!.pause = p.s * 1000; bip(p.w ? 1050 : 620, .5) }
  garde()
}
function bat() {
  while (t && t.pause == null && Date.now() >= t.fin) suivante(t.fin)
  const c = t?.ph[t.i], s = t ? Math.max(0, Math.ceil((t.pause ?? t.fin - Date.now()) / 1000)) : 0
  const n: Aff | null = c ? { l: c.l, s, w: !!c.w, pause: t!.pause != null } : null
  if (n?.l === aff?.l && n?.s === aff?.s && n?.pause === aff?.pause) return
  if (aff && n && n.s < aff.s && n.s > 0 && n.s < 4) bip(780, .12)
  aff = n; abonnes.forEach((f) => f())
}
setInterval(bat, 200); bat()
export const useMinuteur = () => useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f) }, () => aff)
export const useMuet = () => useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f) }, () => muet)
export function basculeSon() {
  muet = !muet
  try { if (muet) localStorage.setItem(CLE_MUET, '1'); else localStorage.removeItem(CLE_MUET) } catch { /* rien */ }
  if (muet) { void ac?.close().catch(() => {}); ac = undefined } else { reveille(); bip(780, .12) }
  abonnes.forEach((f) => f())
}
export const lance = (ph: Phase[]) => { t = { ph, i: 0, fin: Date.now() + ph[0].s * 1000, pause: null }; garde(); bat() }
export const arrete = () => { t = null; garde(); bat() }
export const passe = () => { if (t) { suivante(Date.now()); bat() } }
export const plus = () => { if (t) { if (t.pause == null) t.fin += 15e3; else t.pause += 15e3; garde(); bat() } }
export const pause = () => { if (t) { reveille(); if (t.pause == null) t.pause = Math.max(0, t.fin - Date.now()); else { t.fin = Date.now() + t.pause; t.pause = null } garde(); bat() } }

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
export const etiquettes = (e: Exo): string[] => e.loop || !e.sets ? [e.loop || e.work ? 'Lancer' : 'C’est fait']
  : e.circuit ? Array.from({ length: e.sets }, (_, i) => `Tour ${i + 1}`)
  : [...(e.warm ? ['Léger'] : []), ...Array.from({ length: e.sets }, (_, i) => e.side ? [`${i + 1} G`, `${i + 1} D`] : [`${i + 1}`]).flat()]

/** Un appui sur une série : la cocher et lancer son repos, ou lancer l'effort chronométré. */
export function touche(e: Exo, i: number, fait: boolean, apres?: string) {
  const k = `${e.id}.${i}`, L = etiquettes(e)
  reveille()
  if (fait) { fais({ t: 'fait', k, v: false }); return }
  const n = L[i + 1] ? `série ${L[i + 1]}` : apres
  const repos: Phase[] = e.rest && n ? [{ l: `Repos, puis ${n}`, s: L[i] === 'Léger' ? 45 : !L[i + 1] ? Math.max(30, e.rest) : e.rest }] : []
  if (e.circuit) {
    // Un appui enchaîne ce tour et les suivants, avec le repos entre les tours s'il y en a un.
    const ph: Phase[] = [{ l: 'Prépare-toi', s: 5 }]
    for (let j = i; j < L.length; j++) {
      e.circuit.forEach((c, n) => ph.push({ l: `${c.l}, tour ${j + 1} sur ${L.length}`, s: c.s, w: 1, ...(n === e.circuit!.length - 1 ? { k: `${e.id}.${j}` } : {}) }))
      if (e.rest && L[j + 1]) ph.push({ l: `Repos, puis tour ${j + 2}`, s: e.rest })
    }
    lance(ph)
  } else if (e.loop) {
    const [w, o, x] = e.loop, ph: Phase[] = [{ l: 'Prépare-toi', s: 5 }]
    for (let j = 1; j <= x; j++) ph.push({ l: `Effort ${j} sur ${x}`, s: w, w: 1 }, { l: `Facile ${j} sur ${x}`, s: o, ...(j === x ? { k } : {}) })
    lance(ph)
  } else if (e.work) lance([{ l: 'Prépare-toi', s: 5 }, { l: e.n + (e.side ? (L[i].endsWith('G') ? ', gauche' : ', droite') : ''), s: e.work, w: 1, k }, ...repos])
  else { fais({ t: 'fait', k, v: true }); if (repos.length) lance(repos) }
}
