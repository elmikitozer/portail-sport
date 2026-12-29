// Les macros du jour, compactes : protéines et calories d'abord, puis l'objectif de fibres. Glucides et lipides sont de simples repères.
import { Crayon } from '@/crayon'
import { fmt, lie } from '@/etat'
import { NOMS } from '@/noms'
import type { Macros as M } from '../partage/ops.js'

const Barre = ({ v, c, l, teinte }: { v: number; c: number; l: number; teinte: string }) => { const w = (l - 4) * Math.min(1, c ? v / c : 0); return <svg viewBox={`0 0 ${l} 14`} className="mt-1 block w-full overflow-visible" aria-hidden><Crayon cle={w.toFixed(1) + teinte} dessin={(rc) => [
  ...(w > 2 ? [rc.rectangle(2, 2, w, 10, { stroke: 'none', fill: teinte, fillStyle: 'hachure', hachureGap: 2.8, fillWeight: 1.5, hachureAngle: -48, roughness: .9, seed: 4 })] : []),
  rc.rectangle(2, 2, l - 4, 10, { stroke: '#3d3833', strokeWidth: 1.2, roughness: .8, seed: 6 })]} /></svg> }

export function Macros({ t, cible, passe }: { t: M; cible: M; passe: boolean }) {
  const reste = (k: 'prot' | 'kcal' | 'fib', u: string) => { const r = Math.round(cible[k] - t[k]); return r > 0 ? `${passe ? 'il manquait' : 'encore'} ${fmt(r)} ${u}` : k !== 'kcal' ? `${k === 'prot' ? 'protéines' : 'fibres'}, c'est tout bon !` : r ? `${fmt(-r)} kcal au-dessus` : 'calories atteintes' }
  return <dl className="mt-2 tabular-nums">
    {([['prot', 'g de protéines', '#b63f26'], ['kcal', 'kcal', '#d9a441'], ['fib', 'g de fibres', '#8a9a5b']] as const).map(([k, u, c]) => <div key={k} className="mt-1.5"><div className="flex items-baseline gap-3"><dt className={`main min-w-0 flex-1 leading-[1.25] ${k === 'fib' ? 'text-[24px]' : 'text-[29px]'} ${k === 'prot' ? 'text-brique' : ''}`}>{reste(k, u)}</dt><dd className="shrink-0 text-[16px]">{lie(`${fmt(t[k])} sur ${fmt(cible[k])} ${k === 'kcal' ? 'kcal' : 'g'}`)}</dd></div><Barre v={t[k]} c={cible[k]} l={350} teinte={c} /></div>)}
    <div className="mt-2 grid grid-cols-2 gap-4 text-[15px] leading-tight">{(['glu', 'lip'] as const).map((k) => { const r = Math.round(cible[k] - t[k]); return <div key={k}><dt className="inline">{NOMS[k]} </dt><dd className="inline"><b className="font-semibold">{fmt(t[k])} g</b><span className="block">{r > 0 ? `${passe ? 'il manquait' : 'encore'} environ ${fmt(r)} g` : `repère de ${fmt(cible[k])} g atteint`}</span></dd></div> })}</div>
  </dl>
}
