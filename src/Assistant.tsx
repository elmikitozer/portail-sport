// Les conversations avec Claude sur Séance et Questions. Rien n'entre dans le portail sans un appui.
import { useEffect, useRef, useState } from 'react'
import { appelle, date, fais, fmt, heure, iso, lie, main, maj, neuf, type Refus } from '@/etat'
import { Dessin } from '@/crayon'
import { NOMS } from '@/noms'
import { Saisie } from '@/Saisie'
import { CLES, type Macros, type Plat, type Programme } from '../partage/ops.js'

export interface Offre { plat?: Plat | null; programme?: Programme | null; cibles?: Macros | null }
interface Msg extends Offre { moi: boolean; t: string; fait?: boolean; souci?: boolean; photos?: string[] }
export type Page = 'repas' | 'seance' | 'questions'
const CLE = 'portail-sport-questions'
const fils: Record<'seance' | 'questions', Msg[]> = { seance: [], questions: [] }
// Les questions restent sur l'appareil, sans les photos.
try { const l = JSON.parse(localStorage.getItem(CLE) ?? '[]'); if (Array.isArray(l)) fils.questions = l } catch { /* stockage bloqué */ }

const jourCourt = (d: string) => d ? date(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' }) : ''
export const demande = (page: Page, texte: string, photos: string[], avant: { moi: boolean; t: string }[]) =>
  appelle<Offre & { reponse: string }>('/api/assistant', { texte, images: photos.map((p) => p.split(',')[1]), avant, jour: iso(), heure: heure(), page })
export function accepte(m: Offre, jour: string, note?: string) {
  if (m.plat) fais({ t: 'repas+', jour, repas: { ...m.plat, note: note?.slice(0, 600), id: neuf(), h: jour === iso() ? heure() : '' } })
  if (m.programme) fais({ t: 'programme', ...m.programme })
  if (m.cibles) fais({ t: 'cible', v: m.cibles })
}

export function Assistant({ page, jour, invite, idees }: { page: 'seance' | 'questions'; jour: string; invite: string; idees: string[] }) {
  const [msgs, setMsgs] = useState(fils[page]), [pense, setPense] = useState(false), fin = useRef<HTMLDivElement>(null), vivant = useRef(true)
  useEffect(() => { vivant.current = true; return () => { vivant.current = false } }, [])
  const pose = (l: Msg[]) => { fils[page] = l; if (page === 'questions') try { localStorage.setItem(CLE, JSON.stringify(l.slice(-40).map(({ photos: _p, ...m }) => m))) } catch { /* navigation privée */ } if (vivant.current) setMsgs(l) }
  const montre = () => requestAnimationFrame(() => fin.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))

  async function envoie(q: string, photos: string[] = []) {
    if (pense) return false
    const avant = fils[page].filter((m) => !m.souci).slice(-8).map(({ moi, t }) => ({ moi, t: (t || 'Regarde cette photo.').slice(0, 4000) }))
    let ok = true
    pose([...fils[page], { moi: true, t: q, photos }]); setPense(true); montre()
    try { const { reponse, ...o } = await demande(page, q, photos, avant); pose([...fils[page], { moi: false, t: reponse, ...o }]) }
    catch (e) { ok = false; pose([...fils[page], { moi: false, t: (e as Refus).message, souci: true }]) }
    if (vivant.current) { setPense(false); montre() }
    return ok
  }
  const valide = (i: number) => { accepte(msgs[i], jour, msgs[i].t); pose(msgs.map((x, j) => j === i ? { ...x, fait: true } : x)) }
  return <div>
    <div aria-live="polite" className="text-[17px] leading-snug">{msgs.map((m, i) => m.moi
      ? <div key={i} className="mt-4"><Jointes l={m.photos} />{m.t && <p className="main text-[25px] leading-[1.25]">{main(lie(m.t))}</p>}</div>
      : <div key={i} className="mt-2"><p className={`whitespace-pre-line ${m.souci ? 'text-brique' : ''}`}>{lie(m.t)}</p><Offres m={m} fait={m.fait} valide={() => valide(i)} /></div>)}
      {pense && <p className="mt-2">{page === 'seance' ? 'Je regarde ton programme…' : 'Je réfléchis…'}</p>}
    </div>
    <div ref={fin} className="scroll-mb-40" />
    <Saisie invite={invite} pense={pense} envoie={envoie} />
    {msgs.length ? <button className="lien" onClick={() => pose([])}>Effacer la conversation</button> : <div className="flex flex-wrap gap-x-5">{idees.map((q) => <button key={q} className="lien" onClick={() => void envoie(q)}>{lie(maj(q))}</button>)}</div>}
  </div>
}

export const Jointes = ({ l }: { l?: string[] }) => l?.length ? <div className="mb-2 flex flex-wrap gap-2">{l.map((p, i) => <img key={i} src={p} alt="Ta photo" className="max-h-40 rounded-[6px]" />)}</div> : null
/** Ce que Claude propose : un repas, un programme ou des cibles, avec le bouton qui l'accepte. */
export function Offres({ m, fait, valide }: { m: Offre; fait?: boolean; valide: () => void }) {
  const bouton = (mot: string, fini: string) => <button disabled={fait} onClick={valide} className="h-12 shrink-0 rounded-[6px] bg-mine px-4 font-medium text-papier disabled:bg-transparent disabled:px-0 disabled:text-mine">{fait ? fini : mot}</button>
  return <>
    {m.plat && <div className="mt-2 flex items-center gap-3"><Dessin nom={m.plat.dessin} w={76} /><p className="flex-1"><b className="font-semibold">{m.plat.n}</b><br />{fmt(m.plat.prot)} g de protéines, {fmt(m.plat.kcal)} kcal<br />{fmt(m.plat.fib)} g de fibres, {fmt(m.plat.glu)} g de glucides, {fmt(m.plat.lip)} g de lipides</p>{bouton('Ajouter', 'Ajouté')}</div>}
    {m.programme && <div className="mt-2 flex items-end gap-3"><ul className="flex-1">{m.programme.seances.map((s) => <li key={s.id} className="border-t border-trait py-2"><b className="font-semibold">{s.h}</b>{s.date && `, ${jourCourt(s.date)}`}<br /><span className="text-[15px]">{s.ex.map((e) => `${e.n} ${e.d}`).join(', ')}</span></li>)}{!!m.programme.supprimer.length && <li className="border-t border-trait py-2">{m.programme.supprimer.length > 1 ? `${m.programme.supprimer.length} séances retirées` : 'Une séance retirée'}</li>}</ul>{bouton('Appliquer', 'Appliqué')}</div>}
    {m.cibles && <div className="mt-2 flex items-end gap-3"><dl className="flex-1">{CLES.map((k) => <div key={k} className="flex border-t border-trait py-1.5"><dt className="flex-1">{NOMS[k]}</dt><dd className="font-semibold">{fmt(m.cibles![k])} {k === 'kcal' ? 'kcal' : 'g'}</dd></div>)}</dl>{bouton('Appliquer', 'Appliqué')}</div>}
  </>
}
