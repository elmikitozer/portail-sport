import { useState } from 'react'
import { evident, fiche, recherche } from '@/fiches'

// La vidéo n'est demandée à YouTube qu'à l'ouverture. Il refuse de jouer sans adresse d'origine, d'où le referrerPolicy.
export function Fiche({ n, dessin }: { n: string; dessin: string }) {
  const [vu, setVu] = useState(false), f = fiche(n), dehors = { target: '_blank', rel: 'noopener' }
  if (!f) return evident(n, dessin) ? null : <a className="lien inline-flex items-center" href={recherche(n)} {...dehors}>Chercher une vidéo du geste</a>
  return <div><button className="lien" aria-expanded={vu} onClick={() => setVu(!vu)}>{vu ? 'Fermer la fiche' : 'Voir comment faire'}</button>
    {vu && <div className="pb-2">
      {navigator.onLine ? <iframe className="mt-1 aspect-video w-full rounded-[4px] bg-trait" src={`https://www.youtube-nocookie.com/embed/${f.video}?playsinline=1&rel=0&hl=fr`} title={`Vidéo : ${f.titre}`} referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen /> : <p className="mt-1 text-[16px]">Pas de réseau : la vidéo reviendra avec la connexion.</p>}
      <p className="mt-1.5 text-[15px] leading-snug">{f.titre}, par {f.par}{f.en && ' (en anglais)'}</p>
      <div className="flex flex-wrap gap-x-5"><a className="lien inline-flex items-center" href={`https://www.youtube.com/watch?v=${f.video}`} {...dehors}>Ouvrir dans YouTube</a><a className="lien inline-flex items-center" href={recherche(n)} {...dehors}>Une autre vidéo</a></div>
      <ul className="mt-1 list-disc space-y-1.5 pl-5 text-[17px] leading-snug">{f.points.map((p) => <li key={p}>{p}</li>)}</ul>
      <p className="mt-3 text-[17px] leading-snug"><b className="font-semibold text-brique">À éviter :</b> {f.erreur}</p>
      {f.doux && <p className="mt-2 text-[17px] leading-snug"><b className="font-semibold">Pour ménager tes mains :</b> {f.doux}</p>}
    </div>}</div>
}
