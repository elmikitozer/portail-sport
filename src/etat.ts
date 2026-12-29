// Données du portail : affichées tout de suite, gardées sur l'appareil, puis envoyées au serveur dès que le réseau le permet.
import { useSyncExternalStore } from 'react'
import { complete, rejoue, type Etat, type Op } from '../partage/ops.js'

const CLE = 'portail-sport-v1'
interface Boite { mdp: string; base: Etat | null; file: Op[] }
export interface Vue { mdp: string; etat: Etat; pret: boolean; attente: number; souci: string }
let b: Boite = { mdp: '', base: null, file: [] }, souci = '', vue: Vue
try { const o = JSON.parse(localStorage.getItem(CLE) ?? 'null'); if (o) b = { ...b, ...o } } catch { /* stockage bloqué */ }

const abonnes = new Set<() => void>()
function dis() {
  vue = { mdp: b.mdp, etat: rejoue(complete(b.base), b.file), pret: !!b.base, attente: b.file.length, souci }
  try { localStorage.setItem(CLE, JSON.stringify(b)) } catch { /* navigation privée */ }
  abonnes.forEach((f) => f())
}
dis()
export const usePortail = () => useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f) }, () => vue)

export class Refus extends Error { constructor(m: string, public status: number) { super(m) } }
export async function appelle<T>(url: string, corps?: unknown, mdp = b.mdp, garde = false): Promise<T> {
  let r: Response
  try { r = await fetch(url, { method: corps ? 'POST' : 'GET', headers: { 'x-mdp': encodeURIComponent(mdp), ...(corps ? { 'content-type': 'application/json' } : {}) }, body: corps ? JSON.stringify(corps) : undefined, keepalive: garde, cache: 'no-store' }) }
  catch { throw new Refus('Pas de réseau pour l’instant.', 0) }
  const d = await r.json().catch(() => null)
  if (!r.ok || !d) throw new Refus(d?.erreur ?? 'Le site n’a pas répondu. Réessaie.', r.status || 500)
  return d
}

export async function entre(mdp: string) { const { etat } = await appelle<{ etat: Etat }>('/api/etat', undefined, mdp); b = { ...b, mdp, base: etat }; souci = ''; dis() }

let occupe: Promise<void> | null = null, minuterie = 0
/** Envoie la file d'attente, ou relit les données s'il n'y a rien à envoyer. */
export function synchro(garde = false): Promise<void> {
  clearTimeout(minuterie)
  if (!b.mdp) return Promise.resolve()
  return occupe ??= (async () => {
    const n = Math.min(200, b.file.length)
    try {
      const { etat } = await appelle<{ etat: Etat }>('/api/etat', n ? { ops: b.file.slice(0, n) } : undefined, b.mdp, garde)
      b = { ...b, base: etat, file: b.file.slice(n) }; souci = ''
    } catch (e) {
      const r = e as Refus
      if (r.status === 401) { b = { ...b, mdp: '' }; souci = 'Le mot de passe a changé.' }
      else if (r.status === 422) { b = { ...b, file: b.file.slice(n) }; souci = 'Une modification a été refusée. Vérifie ta dernière saisie.' }
      else { souci = r.message; minuterie = window.setTimeout(synchro, 15000) }
    }
    dis()
  })().finally(() => { occupe = null; if (b.file.length && !souci) minuterie = window.setTimeout(synchro, 300) })
}
/** Attend que tout soit parti, avant une demande qui lit les données sur le serveur. */
export async function envoieTout() { await synchro(); if (b.file.length && !souci) await synchro() }
export function fais(...ops: Op[]) { b = { ...b, file: [...b.file, ...ops] }; dis(); clearTimeout(minuterie); minuterie = window.setTimeout(synchro, 700) }
addEventListener('online', () => synchro())
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (b.file.length) synchro(true) } else { dis(); synchro() } })

const deux = (n: number) => String(n).padStart(2, '0')
export const iso = (d = new Date()) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`
export const date = (j: string) => new Date(j + 'T12:00')
export const decale = (j: string, n: number) => { const d = date(j); d.setDate(d.getDate() + n); return iso(d) }
export const heure = () => { const d = new Date(); return `${d.getHours()} h ${deux(d.getMinutes())}` }
export const maj = (s: string) => s[0].toUpperCase() + s.slice(1)
// La police manuscrite n'a pas de « œ », et son apostrophe courbe et ses points de suspension sont énormes : on les remplace à l'affichage seulement.
export const main = (s: string) => s.replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').replace(/’/g, "'").replace(/…/g, '...')
/** Garde « 2 600 » et « muscle ? » sur une seule ligne. */
export const lie = (s: string) => s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(/ (?=[?!:;»%])/g, '\u00a0')
export const fmt = (n: number) => Math.round(n).toLocaleString('fr-FR')
export const nombre = (f: FormData, k: string) => Math.min(9999, Math.max(0, Math.round(parseFloat(String(f.get(k)).replace(',', '.')) || 0)))
/** Réduit une photo avant l'envoi, en JPEG. */
export async function reduit(f: File) {
  const u = URL.createObjectURL(f)
  try {
    const i = new Image(); i.src = u; await i.decode()
    const k = Math.min(1, 1280 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas')
    c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k)
    c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', .8)
  } finally { URL.revokeObjectURL(u) }
}
export const neuf = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
