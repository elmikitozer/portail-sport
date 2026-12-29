// Des idées de repas selon ce qu'il reste à manger, avec la recette quand on dit ce qu'il y a dans le frigo.
import { useEffect, useRef, useState } from 'react'
import { Dessin } from '@/crayon'
import { appelle, fais, fmt, heure, iso, lie, main, type Refus } from '@/etat'
import { Appareil, depot, usePhotos, Vignettes } from '@/Saisie'
import type { Etat, Plat } from '../partage/ops.js'

type Idee = Plat & { pourquoi: string; minutes: number; ingredients: string[]; etapes: string[]; acheter: string[]; fait?: boolean }
interface Lot { jour: string; mot: string; idees: Idee[] }
// Gardées sur l'appareil : la recette reste là si le téléphone se verrouille pendant la cuisine.
const CLE = 'portail-sport-idees'
let garde: Lot | null = null, court = false
try { garde = JSON.parse(localStorage.getItem(CLE) ?? 'null') } catch { /* stockage bloqué */ }

export function Idees({ etat, reste, ajoute }: { etat: Etat; reste: { kcal: number; prot: number; fib: number }; ajoute: (p: Plat) => void }) {
  const [lot, setLot] = useState(garde?.jour === iso() ? garde : null), [frigo, setFrigo] = useState(etat.frigo), [pense, setPense] = useState(court), [souci, setSouci] = useState('')
  const p = usePhotos(), vivant = useRef(true)
  useEffect(() => { vivant.current = true; return () => { vivant.current = false } }, [])
  const pose = (l: Lot) => { garde = l; try { localStorage.setItem(CLE, JSON.stringify(l)) } catch { /* navigation privée */ } if (vivant.current) setLot(l) }
  const note = (v: string) => { if (v !== etat.frigo) fais({ t: 'frigo', v }) }
  async function cherche() {
    if (court) return
    court = true; setPense(true); setSouci(''); note(frigo.trim())
    try {
      const { frigo: vu, ...r } = await appelle<{ mot: string; frigo: string; idees: Idee[] }>('/api/idees', { texte: frigo, images: p.photos.map((x) => x.split(',')[1]), jour: iso(), heure: heure() })
      if (vu) { note(vu); if (vivant.current) { setFrigo(vu); p.setPhotos([]) } }
      pose({ jour: iso(), ...r })
    } catch (e) { if (vivant.current) setSouci((e as Refus).message) }
    court = false; if (vivant.current) setPense(false)
  }
  return <details {...depot(p)} className={`mt-5 border-y ${p.survol ? 'border-dashed border-brique' : 'border-trait'}`} open={!!lot || undefined}><summary className="flex min-h-13 cursor-pointer items-center text-[17px] font-semibold">Je mange quoi ?</summary><div className="pb-5">
    <p className="text-[16px] leading-snug">{reste.kcal > 0 ? `Il te reste ${fmt(reste.kcal)} kcal${reste.prot > 0 ? `${reste.fib > 0 ? ',' : ' et'} ${reste.prot} g de protéines` : ''}${reste.fib > 0 ? ` et ${reste.fib} g de fibres` : ''} aujourd’hui.` : 'Tu as atteint tes calories du jour. Je te proposerai du léger.'}</p>
    <label className="mt-3 block text-[15px]">Dans mon frigo, si tu veux une recette<textarea rows={2} maxLength={1000} value={frigo} onChange={(e) => setFrigo(e.target.value)} onBlur={() => note(frigo.trim())} placeholder="Œufs, courgettes, feta, riz…" className="mt-1 field-sizing-content min-h-18 w-full rounded-[6px] border-[1.5px] border-mine bg-transparent p-3 leading-6 placeholder:text-mine/75" /></label>
    <Vignettes p={p} />
    <div className="mt-2 flex items-center gap-3"><button disabled={pense} onClick={() => void cherche()} className="h-12 flex-1 rounded-[6px] bg-mine px-4 font-medium text-papier disabled:opacity-60">{pense ? 'Je cherche…' : lot ? 'D’autres idées' : 'Proposer des repas'}</button>
      <Appareil p={p} nom="Photo de mon frigo" className="flex h-12 items-center gap-2 rounded-[6px] border-[1.5px] border-mine px-3.5 text-[16px] font-medium">Mon frigo</Appareil></div>
    <div aria-live="polite">{souci && <p className="mt-3 text-[16px] text-brique">{souci}</p>}
      {lot && <><p className="mt-4 text-[17px] leading-snug">{lie(lot.mot)}</p>{lot.idees.map((i, n) => <article key={i.n + n} className="mt-4 border-t border-trait pt-4">
        <div className="flex items-center gap-4"><Dessin nom={i.dessin} w={92} /><div className="min-w-0 flex-1"><h3 className="main text-[27px] leading-[1.2] wrap-break-word">{main(i.n)}</h3><p className="text-[16px]"><b className="font-semibold text-brique">{i.prot} g de protéines</b>, {fmt(i.kcal)} kcal, {i.fib}&nbsp;g de&nbsp;fibres{i.minutes > 0 && `, ${i.minutes} min`}</p></div></div>
        <p className="mt-2 text-[16px] leading-snug">{lie(i.pourquoi)}</p>
        {!!i.acheter.length && <p className="mt-1 text-[16px] leading-snug"><b className="font-semibold">À acheter :</b> {i.acheter.join(', ')}</p>}
        {!!i.etapes.length && <details className="mt-1"><summary className="flex min-h-11 w-fit cursor-pointer items-center text-[16px] underline underline-offset-4">Voir la recette</summary><ul className="mt-1 text-[16px] leading-snug">{i.ingredients.map((x, k) => <li key={k} className="border-t border-trait py-1.5">{lie(x)}</li>)}</ul><ol className="mt-3 list-decimal space-y-2 pl-5 text-[17px] leading-snug">{i.etapes.map((x, k) => <li key={k}>{lie(x)}</li>)}</ol></details>}
        <button disabled={i.fait} onClick={() => { const { n: nom, dessin, kcal, prot, fib, glu, lip } = i; ajoute({ n: nom, dessin, kcal, prot, fib, glu, lip }); pose({ ...lot, idees: lot.idees.map((x, k) => k === n ? { ...x, fait: true } : x) }) }} className="mt-3 h-12 rounded-[6px] border-[1.5px] border-mine px-4 font-medium disabled:border-transparent disabled:px-0">{i.fait ? 'Ajouté à ta journée' : 'Je mange ça'}</button>
      </article>)}</>}</div>
  </div></details>
}
