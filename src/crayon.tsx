// Le trait de crayon, avec Rough.js.
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import rough from 'roughjs'
import type { RoughSVG } from 'roughjs/bin/svg'
import { EXOS, PLATS, type Forme } from '@/dessins'
import { main } from '@/etat'

const MINE = '#3d3833', BRIQUE = '#b63f26'
export function Crayon({ cle, dessin }: { cle: string; dessin: (rc: RoughSVG) => SVGGElement[] }) {
  const g = useRef<SVGGElement>(null)
  useLayoutEffect(() => { g.current!.replaceChildren(...dessin(rough.svg(g.current!.ownerSVGElement!))) }, [cle]) // eslint-disable-line react-hooks/exhaustive-deps
  return <g ref={g} />
}
export function Dessin({ nom, plein = true, tiret, w }: { nom: string; plein?: boolean; tiret?: boolean; w: number | string }) {
  const f: Forme[] = PLATS[nom] ?? EXOS[nom] ?? PLATS.assiette
  return <svg viewBox="0 0 124 118" style={{ width: w }} className="block shrink-0 overflow-visible" aria-hidden><Crayon cle={nom + plein + tiret} dessin={(rc) => (tiret ? f.slice(0, 2) : f).map(([d, c], i) => rc.path(d, { stroke: tiret ? BRIQUE : MINE, strokeWidth: 1.5, roughness: 1.1, seed: i + 3, strokeLineDash: tiret ? [5, 5] : undefined, fill: plein && !tiret ? c : undefined, fillStyle: 'hachure', hachureGap: 2.6, hachureAngle: -38 + i * 17, fillWeight: 1.5 }))} /></svg>
}
export function Case({ on, children, onClick, label, large }: { large: number; on: boolean; children: ReactNode; onClick: () => void; label: string }) {
  return <button aria-label={label} aria-pressed={on} onClick={onClick} className="relative grid h-13 min-w-13 flex-1 place-items-center"><svg viewBox={`0 0 ${large} 52`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden><Crayon cle={on + "" + large} dessin={(rc) => [rc.rectangle(2, 2, large - 4, 48, { stroke: MINE, strokeWidth: 1.4, roughness: 1.1, seed: 5, fill: on ? BRIQUE : undefined, fillStyle: 'zigzag', hachureGap: 4, fillWeight: 1.8 })]} /></svg><span className="main relative rounded-full bg-papier px-2 text-[23px] leading-[1.25]">{typeof children === 'string' ? main(children) : children}</span></button>
}
