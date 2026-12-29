import { useState, type FormEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Crayon, Dessin } from '@/crayon'
import { Eau } from '@/Eau'
import { date, decale, fais, fmt, heure, iso, main, maj, neuf, nombre as nb } from '@/etat'
import { Idees } from '@/Idees'
import { Champs, Journal, Nombre, saisi } from '@/Journal'
import { Macros } from '@/Macros'
import { CLES, CONSEILS, type Cible, type Etat, type Macros as M, type Repas as R } from '../partage/ops.js'

const total = (l: R[] = []) => l.reduce((a, r) => { for (const k of CLES) a[k] += r[k]; return a }, { kcal: 0, prot: 0, fib: 0, glu: 0, lip: 0 } as M)

export function Repas({ etat }: { etat: Etat }) {
  const auj = iso(), [choisi, setJour] = useState<string | null>(null), jour = choisi ?? auj
  const l = etat.jours[jour] ?? [], t = total(l), va = (j: string) => setJour(j >= auj ? null : j)
  const quand = jour === auj ? 'aujourd’hui' : date(jour).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
  const ajoute = (r: Omit<R, 'id' | 'h'>) => fais({ t: 'repas+', jour, repas: { ...r, id: neuf(), h: jour === auj ? heure() : '' } })
  return <>
    <header className="flex items-center"><h1 className="main flex-1 text-[48px] leading-[1.25]">{maj(date(jour).toLocaleDateString('fr-FR', { weekday: 'long' }))}<span className="block font-sans text-[16px] leading-6 font-normal [-webkit-text-stroke:0]">{quand}</span></h1>
      <button aria-label="Jour précédent" onClick={() => va(decale(jour, -1))} className="grid size-11 place-items-center"><ChevronLeft /></button><button aria-label="Jour suivant" disabled={jour === auj} onClick={() => va(decale(jour, 1))} className="grid size-11 place-items-center disabled:opacity-25"><ChevronRight /></button></header>
    <Macros t={t} cible={etat.cible} passe={jour !== auj} />
    <Journal key={jour} l={l} jour={jour} />
    <Habitudes etat={etat} deja={l} ajoute={ajoute} />
    <Eau key={'eau' + jour} etat={etat} jour={jour} />
    {jour === auj && <Idees etat={etat} reste={{ kcal: Math.round(etat.cible.kcal - t.kcal), prot: Math.round(etat.cible.prot - t.prot), fib: Math.round(etat.cible.fib - t.fib) }} ajoute={ajoute} />}
    <Semaine etat={etat} jour={jour} va={va} />
    <AlaMain ajoute={ajoute} />
    <Reglages etat={etat} />
  </>
}

function Habitudes({ etat, deja, ajoute }: { etat: Etat; deja: R[]; ajoute: (r: Omit<R, 'id' | 'h'>) => void }) {
  const m = new Map<string, { r: R; n: number }>(), pris = new Set(deja.map((r) => r.n.toLowerCase()))
  for (const [, l] of Object.entries(etat.jours).sort(([a], [b]) => b.localeCompare(a)).slice(0, 21)) for (const r of l) { const k = r.n.toLowerCase(), x = m.get(k); if (x) x.n++; else if (!pris.has(k)) m.set(k, { r, n: 1 }) }
  const l = [...m.values()].sort((a, b) => b.n - a.n).slice(0, 4)
  if (!l.length) return null
  return <div className="mt-3"><h2 className="text-[17px] font-semibold">Remettre un repas récent</h2><div className="mt-1 grid grid-cols-2 gap-x-4">{l.map(({ r }) => <button key={r.n} onClick={() => { const { id: _i, h: _h, note: _n, ...x } = r; ajoute(x) }} className="flex min-h-16 items-center gap-2 text-left"><Dessin nom={r.dessin} w={52} /><span className="main text-[21px] leading-[1.25]">{main(r.n)}</span></button>)}</div></div>
}

function Semaine({ etat, jour, va }: { etat: Etat; jour: string; va: (j: string) => void }) {
  const auj = iso(), L = Array.from({ length: 7 }, (_, i) => decale(auj, i - 6)), v = L.map((j) => total(etat.jours[j]).prot), c = etat.cible.prot, max = Math.max(c * 1.25, ...v)
  if (!v.some(Boolean)) return null
  return <section className="mt-8"><h2 className="main text-[30px] leading-[1.25]">Mes protéines sur 7 jours</h2>
    <div className="relative mt-3"><svg viewBox="0 0 350 130" className="block w-full overflow-visible" aria-hidden><Crayon cle={v.join() + c + jour} dessin={(rc) => [
      ...L.flatMap((j, i) => v[i] ? [rc.rectangle(i * 50 + 9, 128 - v[i] / max * 122, 32, v[i] / max * 122, { stroke: '#3d3833', strokeWidth: 1.4, roughness: 1, seed: i + 2, fill: j === jour ? '#b63f26' : '#7f9db0', fillStyle: 'hachure', hachureGap: 3.2, fillWeight: 1.5, hachureAngle: -48 })] : []),
      rc.line(0, 128, 350, 128, { stroke: '#3d3833', strokeWidth: 1.4, seed: 3 }), rc.line(0, 128 - c / max * 122, 350, 128 - c / max * 122, { stroke: '#b63f26', strokeWidth: 1.4, seed: 9, strokeLineDash: [6, 5] })]} /></svg>
      <div className="absolute inset-0 grid grid-cols-7">{L.map((j, i) => <button key={j} aria-label={`${date(j).toLocaleDateString('fr-FR', { weekday: 'long' })}, ${fmt(v[i])} g`} onClick={() => { va(j); scrollTo({ top: 0, behavior: 'smooth' }) }} />)}</div></div>
    <div className="grid grid-cols-7 text-center text-[15px] tabular-nums" aria-hidden>{L.map((j, i) => <span key={j} className={j === jour ? 'font-semibold' : ''}>{date(j).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}<br />{v[i] ? fmt(v[i]) : '·'}</span>)}</div>
  </section>
}

function AlaMain({ ajoute }: { ajoute: (r: Omit<R, 'id' | 'h'>) => void }) {
  const envoie = (e: FormEvent<HTMLFormElement>) => { const v = saisi(e); if (!v) return; ajoute({ ...v, dessin: 'assiette' }); e.currentTarget.reset(); scrollTo({ top: 0, behavior: 'smooth' }) }
  return <details className="mt-6 border-t border-trait"><summary className="flex min-h-13 cursor-pointer items-center text-[17px] font-semibold">Ajouter un repas à la main</summary>
    <form onSubmit={envoie} className="pb-5"><Champs /><button className="mt-4 h-12 rounded-[6px] bg-mine px-5 font-medium text-papier">Ajouter</button></form></details>
}
function Reglages({ etat }: { etat: Etat }) {
  const [ok, setOk] = useState(false)
  const envoie = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget), v: Partial<Cible> = {}; for (const k of [...CLES, 'eau', 'eauSport', 'gourde'] as const) if (nb(f, k)) v[k] = nb(f, k); fais({ t: 'cible', v }, { t: 'savoir', v: String(f.get('savoir')).trim() }); setOk(true) }
  return <details className="border-y border-trait"><summary className="flex min-h-13 cursor-pointer items-center text-[17px] font-semibold">Mes cibles, et ce que l’assistant doit savoir</summary>
    <form onSubmit={envoie} onChange={() => setOk(false)} className="pb-5"><p className="text-[16px] leading-snug">Vise les protéines, les calories et les fibres. Les glucides et les lipides sont des repères, pas besoin de tomber juste.</p>
      <div className="mb-2 flex flex-wrap gap-x-5">{([['ski', 'Jusqu’au retour du ski'], ['retour', 'Après le ski']] as const).map(([k, n]) => <button key={k} type="button" className="lien" onClick={() => { fais({ t: 'cible', v: CONSEILS[k] }); setOk(false) }}>{n} : {fmt(CONSEILS[k].kcal)} kcal</button>)}</div>
      <div className="grid grid-cols-2 gap-x-5 gap-y-3">{CLES.map((k) => <Nombre key={k + etat.cible[k]} k={k} v={etat.cible[k]} />)}{([['eau', 'Eau par jour (cl)'], ['eauSport', 'Eau, jour de sport (cl)'], ['gourde', 'Ma gourde (cl)']] as const).map(([k, n]) => <label key={k + etat.cible[k]} className="text-[15px]">{n}<input name={k} inputMode="decimal" autoComplete="off" maxLength={4} defaultValue={etat.cible[k]} className="champ main text-[26px]!" /></label>)}</div>
      <label className="mt-4 block text-[15px]">À savoir : objectif, matériel, gênes, ce que tu n’aimes pas…<textarea name="savoir" rows={4} maxLength={3000} defaultValue={etat.savoir} key={etat.savoir} className="mt-1 w-full rounded-[6px] border-[1.5px] border-mine bg-transparent p-3 leading-6" /></label>
      <button className="mt-3 h-12 rounded-[6px] bg-mine px-5 font-medium text-papier">{ok ? 'Enregistré' : 'Enregistrer'}</button></form></details>
}
