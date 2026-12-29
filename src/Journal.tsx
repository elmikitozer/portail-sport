// La case pour ajouter un repas, puis les repas du jour en une seule liste. Une estimation attend sous la case, et rejoint la liste une fois acceptée.
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { accepte, demande, Jointes, Offres, type Offre } from '@/Assistant'
import { Dessin } from '@/crayon'
import { fais, fmt, lie, main, neuf, nombre as nb, type Refus } from '@/etat'
import { NOMS } from '@/noms'
import { Saisie } from '@/Saisie'
import { CLES, type Repas as R } from '../partage/ops.js'

export const Champs = ({ r }: { r?: R }) => <><label className="block text-[15px]">Repas<input name="n" required maxLength={80} autoComplete="off" defaultValue={r?.n} className="champ main text-[26px]!" /></label><div className="mt-3 grid grid-cols-2 gap-x-5 gap-y-3">{CLES.map((k) => <Nombre key={k} k={k} v={r?.[k]} />)}</div></>
export const Nombre = ({ k, v }: { k: (typeof CLES)[number]; v?: number }) => <label className="text-[15px]">{NOMS[k]}{k === 'kcal' ? '' : ' (g)'}<input name={k} inputMode="decimal" autoComplete="off" maxLength={6} defaultValue={v} className="champ main text-[26px]!" /></label>
/** Lit le formulaire d'un repas, ou rien si le nom est vide. */
export function saisi(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const f = new FormData(e.currentTarget), n = String(f.get('n')).trim().slice(0, 80); return n ? { n, kcal: nb(f, 'kcal'), prot: nb(f, 'prot'), fib: nb(f, 'fib'), glu: nb(f, 'glu'), lip: nb(f, 'lip') } : null }

export function Journal({ l, jour }: { l: R[]; jour: string }) {
  const [ouvert, setOuvert] = useState(''), [efface, setEfface] = useState<R | null>(null)
  return <>
    <Ajout jour={jour} />
    <ul className="mt-3"><AnimatePresence initial={false}>{l.map((r) => <motion.li key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="border-b border-trait">
      <button aria-expanded={ouvert === r.id} aria-label={`${r.n}, ${fmt(r.prot)} g de protéines, ${fmt(r.kcal)} kcal, ${fmt(r.fib)} g de fibres. Modifier ou supprimer`} onClick={() => setOuvert(ouvert === r.id ? '' : r.id)} className="flex w-full items-center gap-3 py-2 text-left"><Dessin nom={r.dessin} w={70} /><span className="min-w-0 flex-1"><span className="main block text-[25px] leading-[1.2] wrap-break-word">{main(r.n)}</span><span className="text-[16px]"><b className="font-semibold text-brique">{fmt(r.prot)} g</b> de protéines, {fmt(r.kcal)}&nbsp;kcal, {fmt(r.fib)}&nbsp;g de&nbsp;fibres</span></span><span className="shrink-0 text-[16px] underline underline-offset-4">{ouvert === r.id ? 'Fermer' : 'Modifier'}</span></button>
      {ouvert === r.id && <form className="pt-1 pb-5" onSubmit={(e) => { const v = saisi(e); if (v) { fais({ t: 'repas+', jour, repas: { ...r, ...v } }); setOuvert('') } }}>
        {r.note && <p className="mb-3 text-[16px] leading-snug whitespace-pre-line">{lie(r.note)}</p>}<Champs r={r} />
        <div className="mt-4 flex items-center gap-5"><button className="h-12 rounded-[6px] bg-mine px-5 font-medium text-papier">Enregistrer</button><button type="button" className="lien text-brique" onClick={() => { fais({ t: 'repas-', jour, id: r.id }); setEfface(r); setOuvert('') }}>Supprimer</button></div>
      </form>}
    </motion.li>)}</AnimatePresence></ul>
    {efface && <p role="status" className="mt-2 text-[16px]">{efface.n} est supprimé. <button className="lien" onClick={() => { fais({ t: 'repas+', jour, repas: efface }); setEfface(null) }}>Annuler</button></p>}
  </>
}

interface Attente extends Offre { id: string; q: string; photos: string[]; t?: string; souci?: boolean }
let attente: Attente[] = []
function Ajout({ jour }: { jour: string }) {
  const [l, setL] = useState(attente), [corrige, setCorrige] = useState(''), [vise, setVise] = useState(0), vivant = useRef(true)
  useEffect(() => { vivant.current = true; return () => { vivant.current = false } }, [])
  const pose = (x: Attente[]) => { attente = x; if (vivant.current) setL(x) }, sans = (id: string) => { pose(attente.filter((a) => a.id !== id)); if (corrige === id) setCorrige('') }
  const pense = l.some((a) => !a.t), dernier = l[l.length - 1]
  // Si Claude a répondu sans proposer de repas, il attend sans doute une précision : la suite complète l'échange.
  const cible = l.find((a) => a.id === corrige) ?? (dernier?.t && !dernier.souci && !dernier.plat && !dernier.cibles && !dernier.programme ? dernier : undefined)
  async function envoie(q: string, neuves: string[]) {
    if (pense) return false
    const id = neuf(), c = cible, photos = [...(c?.photos ?? []), ...neuves].slice(-4), p = c?.plat
    const avant = c ? [{ moi: true, t: (c.q || 'Voici mon repas en photo.').slice(0, 4000) }, { moi: false, t: (c.t + (p ? ` (Mon estimation : ${p.n}, ${p.kcal} kcal, protéines ${p.prot} g, fibres ${p.fib} g, glucides ${p.glu} g, lipides ${p.lip} g.)` : '')).slice(0, 4000) }] : []
    pose([...attente.filter((a) => !a.souci && a.id !== c?.id), { id, q: c ? [c.q, q].filter(Boolean).join('\n') : q, photos }]); setCorrige('')
    try { const { reponse, ...o } = await demande('repas', q, photos, avant); pose(attente.map((a) => a.id === id ? { ...a, t: reponse, ...o } : a)); return true }
    catch (e) { pose([...attente.filter((a) => a.id !== id), ...(c ? [c] : []), { id, q: '', photos: [], t: (e as Refus).message, souci: true }]); if (c && vivant.current) setCorrige(c.id); return false }
  }
  return <>
    <Saisie invite={cible ? 'Précise ou corrige…' : 'J’ai mangé…'} pense={pense} envoie={envoie} vise={vise} />
    <div aria-live="polite" className="text-[17px] leading-snug">{l.map((a) => <div key={a.id} className={`mt-3 ${cible?.id === a.id && l.length > 1 ? 'border-l-2 border-brique pl-3' : ''}`}>
      <Jointes l={a.photos} />{!a.t ? <p>Je regarde…</p> : <><p className={`whitespace-pre-line ${a.souci ? 'text-brique' : ''}`}>{lie(a.t)}</p>
        <Offres m={a} valide={() => { accepte(a, jour, a.t); sans(a.id) }} />
        <div className="flex gap-5">{a.plat && <button className="lien" onClick={() => { setCorrige(a.id); setVise((v) => v + 1) }}>Corriger</button>}<button className="lien" onClick={() => sans(a.id)}>{a.plat || a.cibles || a.programme ? 'Laisser tomber' : 'Fermer'}</button></div></>}
    </div>)}</div>
  </>
}
