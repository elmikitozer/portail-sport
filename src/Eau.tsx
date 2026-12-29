import { useState } from 'react'
import { Crayon } from '@/crayon'
import { fais, neuf, nombre } from '@/etat'
import { aBouge, cibleEau, type Etat } from '../partage/ops.js'

const litres = (cl: number) => (cl / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' L'
// L'identifiant commence par l'heure de l'ajout.
const quand = (id: string) => { const d = new Date(parseInt(id.slice(0, 8), 36)); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}` }
export function Eau({ etat, jour }: { etat: Etat; jour: string }) {
  const bu = etat.eau[jour] ?? {}, ids = Object.keys(bu), total = ids.reduce((a, k) => a + bu[k], 0)
  const [liste, setListe] = useState(false), [ote, setOte] = useState<[string, number] | null>(null)
  const sport = aBouge(etat, jour), cible = cibleEau(etat, jour), h = 74 * Math.min(1, total / cible), boit = (cl: number) => fais({ t: 'eau+', jour, id: neuf(), cl: Math.min(500, cl) })
  return <section aria-label="Eau" className="mt-7"><div className="flex items-center gap-5"><svg viewBox="0 0 62 112" className="w-[76px] shrink-0 overflow-visible" aria-hidden><Crayon cle={h.toFixed(1)} dessin={(rc) => [
    ...(h > 1 ? [rc.path(`M9 ${103 - h}L53 ${103 - h}L53 98Q53 103 48 103L14 103Q9 103 9 98Z`, { stroke: 'none', fill: '#7f9db0', fillStyle: 'hachure', hachureGap: 3, hachureAngle: -40, fillWeight: 1.6, roughness: 1, seed: 4 })] : []),
    rc.path('M22 18L22 24Q7 28 7 40L7 98Q7 105 14 105L48 105Q55 105 55 98L55 40Q55 28 40 24L40 18Z', { stroke: '#3d3833', strokeWidth: 1.5, roughness: 1, seed: 6 }), rc.rectangle(19, 6, 24, 12, { stroke: '#3d3833', strokeWidth: 1.5, roughness: 1, seed: 8, fill: '#b63f26', fillStyle: 'hachure', hachureGap: 2.8, fillWeight: 1.4 })]} /></svg>
    <div className="min-w-0 flex-1"><p aria-live="polite" className="main text-[31px] leading-[1.25]">{total ? `${litres(total)} d'eau` : "Pas encore d'eau"}</p><p className="text-[16px]">{total >= cible ? 'Objectif atteint' : `sur ${litres(cible)}`}{sport && ', jour de sport'}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">{([['Un verre', 25], ['Une gourde', etat.cible.gourde]] as const).map(([n, cl]) => <button key={n} aria-label={`Ajouter ${n.toLowerCase()} de ${cl} cl`} onClick={() => boit(cl)} className="h-12 rounded-[6px] border-[1.5px] border-mine px-3.5 text-[16px] font-medium">{n}</button>)}{!!ids.length && <button className="lien" aria-expanded={liste} onClick={() => setListe(!liste)}>{liste ? 'Fermer' : 'Modifier'}</button>}</div>
      <label className="mt-1 flex min-h-11 w-fit cursor-pointer items-center gap-2.5 text-[16px]"><input type="checkbox" checked={sport} onChange={(e) => fais({ t: 'sport', jour, v: e.target.checked })} className="size-5 accent-brique" />J’ai fait du sport</label></div></div>
    {ote && <p role="status" className="mt-2 text-[16px]">{ote[1]} cl supprimés. <button className="lien" onClick={() => { fais({ t: 'eau+', jour, id: ote[0], cl: ote[1] }); setOte(null) }}>Annuler</button></p>}
    {liste && <ul className="mt-2 border-t border-trait">{ids.map((id) => <li key={id} className="border-b border-trait"><form className="flex h-14 items-center gap-3 text-[16px]" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement)?.blur() }}><span className="flex-1">{quand(id)}</span><input key={bu[id]} name="cl" aria-label={`Quantité en cl, ${quand(id)}`} inputMode="decimal" autoComplete="off" maxLength={3} defaultValue={bu[id]} onBlur={(e) => { const f = new FormData(e.currentTarget.form!), cl = Math.min(500, nombre(f, 'cl')); if (cl && cl !== bu[id]) fais({ t: 'eau+', jour, id, cl }); else e.currentTarget.value = String(bu[id]) }} className="main h-11 w-16 border-b-[1.5px] border-mine bg-transparent text-center text-[27px]!" />cl<button type="button" className="lien ml-2 text-brique" aria-label={`Supprimer ${bu[id]} cl, ${quand(id)}`} onClick={() => { fais({ t: 'eau-', jour, id }); setOte([id, bu[id]]) }}>Supprimer</button></form></li>)}</ul>}
  </section>
}
