import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Assistant } from '@/Assistant'
import { Case, Dessin } from '@/crayon'
import { Fiche } from '@/Fiche'
import { date, fais, iso, lie, main, maj } from '@/etat'
import { Volume2, VolumeX } from 'lucide-react'
import { arrete, basculeSon, etiquettes, lance, mmss, passe, pause, plus, reveille, touche, useMinuteur, useMuet } from '@/minuteur'
import { Debrief } from '@/Debrief'
import { lisBilan } from '@/bilan'
import type { Etat, Seance as S } from '../partage/ops.js'

const fmtKg = (n: number) => n.toLocaleString('fr-FR')
/** Change le repos d'un exercice enchaîné, dans cette séance seulement. */
const repos = (s: S, id: string, rest: number) => fais({ t: 'programme', seances: [{ ...s, ex: s.ex.map((e) => e.id === id ? { ...e, rest } : e) }], supprimer: [] })
const onglet = (s: S) => s.date ? date(s.date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }).replace('.', '') : s.h.split(',')[0]
function parDefaut(l: S[]) { const a = iso(), i = l.findIndex((s) => s.date >= a); return l[i < 0 ? l.length - 1 : i]?.id }

export function Seance({ etat }: { etat: Etat }) {
  const muet = useMuet(), L = etat.seances, [choix, setChoix] = useState<string | undefined>(() => parDefaut(L)), s = L.find((x) => x.id === choix) ?? L.find((x) => x.id === parDefaut(L)), actif = useRef<HTMLButtonElement>(null), aide = useRef<HTMLDivElement>(null)
  useEffect(() => { actif.current?.scrollIntoView({ inline: 'center', block: 'nearest' }) }, [s?.id])
  const parle = <div ref={aide} className="mt-9 scroll-mt-4"><h2 className="main text-[30px] leading-[1.25]">Changer le programme</h2><Assistant page="seance" jour={iso()} invite="Remplace, allège, ajoute…" idees={s ? ['Raccourcis cette séance à 40 min', 'Prépare ma semaine prochaine'] : ['Prépare ma prochaine séance']} /></div>
  if (!s) return <><h1 className="main text-[48px] leading-[1.25]">Pas de séance prévue</h1>{parle}</>
  const derniere = (n: string) => { for (const x of [...L].reverse()) { if (x.id === s.id || (s.date && x.date >= s.date)) continue; const e = x.ex.find((y) => y.n === n && etat.kg[y.id]); if (e) return etat.kg[e.id] } }
  return <>
    <div className="-mx-5 flex overflow-x-auto px-3 [scrollbar-width:none]">{L.map((x) => <button key={x.id} ref={x.id === s.id ? actif : undefined} aria-pressed={x.id === s.id} onClick={() => setChoix(x.id)} className={`h-11 shrink-0 px-2.5 text-[17px] whitespace-nowrap ${x.id === s.id ? 'font-semibold underline decoration-brique decoration-2 underline-offset-[7px]' : ''}`}>{onglet(x)}</button>)}</div>
    <h1 className="main mt-2 text-[44px] leading-[1.25]">{main(s.h)}</h1><p className="mt-2 text-[17px] leading-snug">{s.s}</p>
    <button className="lien" onClick={() => aide.current?.scrollIntoView({ behavior: 'smooth' })}>Changer cette séance avec l’assistant</button>
    <button className="lien block" onClick={basculeSon}>{muet ? 'Remettre le son du chrono' : 'Couper le son du chrono'}</button>
    {s.ex.map((e, x) => { const E = etiquettes(e), f = (i: number) => !!etat.fait[`${e.id}.${i}`], tout = E.every((_, i) => f(i)), r = etat.reperes[e.n], vise = r && (!s.date || s.date > r.jour) ? r : undefined, avant = e.kg ? (vise?.kg ? String(vise.kg).replace('.', ',') : derniere(e.n)) : undefined; return <section key={e.id} className="border-t border-trait py-5">
      <div className="flex gap-4"><Dessin nom={e.dessin} plein={tout} w={96} /><div className="min-w-0 flex-1"><h2 className="text-[19px] leading-tight font-semibold">{e.n}</h2><p className="main mt-0.5 text-[29px] leading-[1.25] text-brique">{main(e.d)}</p><p className="mt-1.5 text-[16px] leading-snug">{e.c}</p>{e.p && <p className="mt-1.5 text-[16px] leading-snug"><b className="font-semibold">Option douce :</b> {e.p}</p>}</div></div>
      {vise && <p className="mt-2 text-[16px] leading-snug"><b className="font-semibold text-brique">{vise.kg ? `Vise ${fmtKg(vise.kg)} kg.` : lie(`${maj(vise.mot)}.`)}</b> {lie(vise.raison)}</p>}
      {e.circuit && <p className="mt-2 text-[16px] leading-snug">{e.circuit.map((c, i) => `${i ? c.l[0].toLowerCase() + c.l.slice(1) : c.l} ${c.s} s`).join(', puis ')}. Le minuteur enchaîne les tours{e.rest ? ` avec ${e.rest} s de repos` : ' sans repos'}.</p>}
      {e.circuit && (e.sets ?? 1) > 1 && <button className="lien mr-5" onClick={() => repos(s, e.id, e.rest ? 0 : 45)}>{e.rest ? 'Enlever le repos' : 'Remettre 45 s de repos'}</button>}
      <Fiche key={e.n} n={e.n} dessin={e.dessin} />
      <div className="mt-3 flex flex-wrap gap-2">{E.map((l, i) => <Case key={l} large={340 / E.length} on={f(i)} label={`${e.n}, ${l.length < 4 ? 'série ' : ''}${l}`} onClick={() => touche(e, i, f(i), s.ex[x + 1]?.n)}>{E.length < 2 && f(i) ? 'Fait' : l}</Case>)}</div>
      {(!!e.kg || (!e.circuit && (e.rest ?? 0) >= 15)) && <div className="mt-2 flex min-h-12 items-center justify-between gap-4 text-[16px]">
        {e.kg ? <label className="flex items-baseline gap-2"><input inputMode="decimal" autoComplete="off" maxLength={6} aria-label={`Charge en kg, ${e.n}`} placeholder={avant ?? '?'} value={etat.kg[e.id] ?? ''} onChange={(v) => fais({ t: 'kg', k: e.id, v: v.target.value })} className="main h-12 w-18 border-b-[1.5px] border-mine bg-transparent text-center text-[30px]! placeholder:text-mine/45" />{e.kg > 1 ? 'kg par haltère' : 'kg au total'}</label> : <span />}
        {!e.circuit && (e.rest ?? 0) >= 15 && <button className="lien" onClick={() => { reveille(); lance([{ l: `Repos, ${e.n}`, s: e.rest! }]) }}>Repos {mmss(e.rest!)}</button>}</div>}
    </section> })}
    <label className="block border-t border-trait pt-5 text-[19px] font-semibold">Comment c’était ?<textarea key={s.id} rows={2} maxLength={2000} value={etat.notes[s.id] ?? ''} onChange={(v) => fais({ t: 'note', k: s.id, v: v.target.value })} placeholder="Facile, trop lourd, une gêne..." className="main field-sizing-content mt-1 min-h-20 w-full rounded-[6px] border-[1.5px] border-mine bg-transparent p-3 text-[24px]! leading-tight placeholder:text-mine/60" /></label>
    <Debrief key={'d' + s.id} s={s} etat={etat} />
    {parle}<Bilan etat={etat} ouvre={setChoix} />
  </>
}

function Bilan({ etat, ouvre }: { etat: Etat; ouvre: (id: string) => void }) {
  const [t, setT] = useState(''), [dit, setDit] = useState('')
  return <details className="mt-6 border-y border-trait"><summary className="flex min-h-13 cursor-pointer items-center text-[17px] font-semibold">Reprendre un bilan de l’ancienne page</summary><div className="pb-5"><p className="text-[16px]">Sur l’ancienne page, touche « Copier mon bilan », puis colle-le ici.</p><textarea aria-label="Bilan à reprendre" rows={4} value={t} onChange={(e) => setT(e.target.value)} className="mt-2 w-full rounded-[6px] border-[1.5px] border-mine bg-transparent p-3" />
    <button className="mt-2 h-12 rounded-[6px] bg-mine px-5 font-medium text-papier" onClick={() => { const r = lisBilan(t, etat.seances); if (!r) return setDit('Ce texte ne ressemble pas à un bilan. Il doit commencer par « Bilan mardi ».'); fais(...r.ops); setT(''); setDit(`C’est repris : ${r.series} séries et ${r.charges} charges.`); ouvre(r.id); scrollTo({ top: 0, behavior: 'smooth' }) }}>Reprendre</button><p aria-live="polite" className="mt-2 text-[16px]">{dit}</p></div></details>
}

export function BarreMinuteur() {
  const m = useMinuteur(), muet = useMuet(), Son = muet ? VolumeX : Volume2
  return <AnimatePresence>{m && <motion.div role="timer" initial={{ y: 130 }} animate={{ y: 0 }} exit={{ y: 140 }} transition={{ type: 'spring', duration: .35, bounce: .1 }} className={`fixed inset-x-0 bottom-[calc(58px+env(safe-area-inset-bottom,0px))] z-20 text-papier ${m.w ? 'bg-brique' : 'bg-mine'}`}>
    <div className="mx-auto flex max-w-[560px] items-center gap-3 px-5 py-2.5"><button onClick={pause} aria-label={m.pause ? 'Reprendre' : 'Pause'} className="main min-w-[2.2em] text-left text-[44px] leading-[1.2] whitespace-nowrap" style={{ opacity: m.pause ? .6 : 1 }}>{mmss(m.s)}</button><div className="min-w-0 flex-1"><div className="-mt-2 -mb-2 flex items-center gap-2"><p className="min-w-0 flex-1 truncate text-[16px]">{m.l}</p><button onClick={basculeSon} aria-label={muet ? 'Remettre le son' : 'Couper le son'} className="-mr-2.5 grid size-11 shrink-0 place-items-center"><Son size={24} strokeWidth={1.8} aria-hidden /></button></div><div className="-mb-1 flex gap-4 text-[16px]">{([[m.pause ? 'Reprendre' : 'Pause', pause], ['+15 s', plus], ['Passer', passe], ['Arrêter', arrete]] as const).map(([n, f]) => <button key={n} onClick={f} className="h-11 whitespace-nowrap underline underline-offset-4">{n}</button>)}</div></div></div>
  </motion.div>}</AnimatePresence>
}
