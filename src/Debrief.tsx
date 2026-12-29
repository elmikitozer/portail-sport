// Le bilan de fin de séance : Claude lit le ressenti, les séries et les charges, et propose la suite. Un appui l'applique.
import { useEffect, useRef, useState } from 'react'
import { appelle, date, envoieTout, fais, iso, lie, type Refus } from '@/etat'
import type { Etat, Programme, Repere, Seance } from '../partage/ops.js'

interface Avis { mot: string; alerte: string; changements: { n: string; quoi: string; raison: string; kg?: number }[]; programme: Programme | null; fait?: boolean }
// Gardé sur l'appareil : la proposition reste là si le téléphone se verrouille.
const CLE = 'portail-sport-bilans'
let avis: Record<string, Avis> = {}, court = ''
try { avis = JSON.parse(localStorage.getItem(CLE) ?? '{}') ?? {} } catch { /* stockage bloqué */ }

export function Debrief({ s, etat }: { s: Seance; etat: Etat }) {
  const [a, setA] = useState<Avis | undefined>(avis[s.id]), [pense, setPense] = useState(court === s.id), [souci, setSouci] = useState(''), vivant = useRef(true)
  useEffect(() => { vivant.current = true; return () => { vivant.current = false } }, [])
  const pose = (x: Avis) => { avis = { ...avis, [s.id]: x }; try { localStorage.setItem(CLE, JSON.stringify(avis)) } catch { /* navigation privée */ } if (vivant.current) setA(x) }
  const note = (etat.notes[s.id] ?? '').trim(), commence = s.ex.some((e) => Object.keys(etat.fait).some((k) => k.startsWith(e.id + '.')))
  async function cherche() {
    if (court) return
    if (!note && !commence) return setSouci('Coche tes séries ou écris ton ressenti d’abord.')
    court = s.id; setPense(true); setSouci('')
    try { await envoieTout(); pose(await appelle<Avis>('/api/bilan', { seance: s.id, texte: note, jour: iso() })) } catch (e) { if (vivant.current) setSouci((e as Refus).message) }
    court = ''; if (vivant.current) setPense(false)
  }
  function applique() {
    if (!a) return
    const v: Record<string, Repere> = {}, jour = s.date || iso()
    for (const c of a.changements) if (c.kg !== undefined) v[c.n] = { kg: c.kg, mot: c.quoi, raison: c.raison, jour }
    if (Object.keys(v).length) fais({ t: 'reperes', v })
    if (a.programme) fais({ t: 'programme', ...a.programme })
    pose({ ...a, fait: true })
  }
  const touchees = a?.programme?.seances.map((x) => x.date ? date(x.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' }) : x.h) ?? []
  return <section aria-label="Bilan de la séance" className="mt-3">
    <button disabled={pense} onClick={() => void cherche()} className={`h-12 rounded-[6px] px-5 font-medium disabled:opacity-60 ${a ? 'border-[1.5px] border-mine' : 'bg-mine text-papier'}`}>{pense ? 'Je lis ta séance…' : a ? 'Refaire le bilan' : 'Adapter la suite avec Claude'}</button>
    <div aria-live="polite" className="text-[17px] leading-snug">{souci && <p className="mt-3 text-brique">{souci}</p>}
      {a && !pense && <div className="mt-4">
        {a.alerte && <p className="mb-3 border-l-[3px] border-brique pl-3 font-medium text-brique">{lie(a.alerte)}</p>}
        <p>{lie(a.mot)}</p>
        {!!a.changements.length && <ul className="mt-3">{a.changements.map((c, i) => <li key={i} className="border-t border-trait py-2.5"><b className="font-semibold">{c.n} :</b> <span className="text-brique">{lie(c.quoi)}</span><br /><span className="text-[16px]">{lie(c.raison)}</span></li>)}</ul>}
        {(!!a.changements.length || a.programme) && <div className="border-t border-trait pt-3"><p className="text-[16px]">{touchees.length ? `Change ${touchees.join(' et ')}. ` : ''}{a.changements.some((c) => c.kg !== undefined) && 'Les charges s’afficheront quand l’exercice reviendra.'}</p>
          <button disabled={a.fait} onClick={applique} className="mt-2 h-12 rounded-[6px] bg-mine px-5 font-medium text-papier disabled:bg-transparent disabled:px-0 disabled:text-mine">{a.fait ? 'Appliqué' : 'Appliquer'}</button></div>}
      </div>}</div>
  </section>
}
