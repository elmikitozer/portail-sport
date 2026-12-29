import { useEffect, useState, type FormEvent } from 'react'
import { Dessin } from '@/crayon'
import { entre, synchro, usePortail, type Refus } from '@/etat'
import { Questions } from '@/Questions'
import { Repas } from '@/Repas'
import { BarreMinuteur, Seance } from '@/Seance'
import { useMinuteur } from '@/minuteur'

const PAGES = [['repas', 'Repas'], ['seance', 'Séance'], ['questions', 'Questions']] as const
export function App() {
  const p = usePortail(), [page, setPage] = useState<string>(PAGES.find(([id]) => '#' + id === location.hash)?.[0] ?? 'repas'), minuteur = !!useMinuteur()
  useEffect(() => { void synchro() }, [])
  if (!p.mdp) return <Porte souci={p.souci} />
  return <>
    <main className="mx-auto max-w-[560px] px-5 pt-[calc(16px+env(safe-area-inset-top,0px))]" style={{ paddingBottom: minuteur ? 200 : 110 }}>
      {p.souci && <p role="status" className="mb-3 text-[16px] text-brique">{p.souci}{p.attente ? ' Tes modifications sont gardées sur cet appareil et partiront toutes seules.' : ''}</p>}
      {p.pret && (page === 'repas' ? <Repas etat={p.etat} /> : page === 'seance' ? <Seance etat={p.etat} /> : <Questions etat={p.etat} />)}
    </main>
    <BarreMinuteur />
    <nav aria-label="Rubriques" className="fixed inset-x-0 bottom-0 z-30 border-t-[1.5px] border-mine bg-papier pb-[env(safe-area-inset-bottom,0px)]"><div className="mx-auto grid max-w-[560px] grid-cols-3">{PAGES.map(([id, n]) => <button key={id} aria-pressed={page === id} onClick={() => { history.replaceState(null, '', '#' + id); setPage(id); scrollTo(0, 0) }} className={`h-[58px] text-[18px] ${page === id ? 'font-semibold underline decoration-2 underline-offset-8' : ''}`}>{n}</button>)}</div></nav>
  </>
}
function Porte({ souci }: { souci: string }) {
  const [e, setE] = useState(souci), [va, setVa] = useState(false)
  const envoie = async (x: FormEvent<HTMLFormElement>) => { x.preventDefault(); const m = String(new FormData(x.currentTarget).get('mdp')).trim(); if (!m || va) return; setVa(true); setE(''); try { await entre(m) } catch (r) { setE((r as Refus).message); setVa(false) } }
  return <main className="mx-auto flex min-h-svh max-w-[380px] flex-col justify-center px-6 pb-[12vh]"><Dessin nom="bowl" w={170} /><h1 className="main mt-4 text-[48px] leading-[1.25]">Carnet de sport</h1>
    <form onSubmit={envoie} className="mt-5"><input type="text" name="u" autoComplete="username" defaultValue="sport" hidden readOnly /><label className="text-[16px]">Mot de passe<input type="password" name="mdp" autoComplete="current-password" className="champ" /></label><button disabled={va} className="mt-5 h-12 w-full rounded-[6px] bg-mine font-medium text-papier disabled:opacity-60">{va ? 'J’ouvre…' : 'Ouvrir'}</button><p role="alert" className="mt-3 min-h-6 text-[16px] text-brique">{e}</p></form></main>
}
