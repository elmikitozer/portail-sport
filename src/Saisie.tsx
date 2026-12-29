// La case où l'on écrit à Claude, avec des photos : bouton, glisser-déposer n'importe où dans la page, ou collage.
import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from 'react'
import { ArrowUp, Camera, X } from 'lucide-react'
import { reduit } from '@/etat'

const MAX = 4
const images = (d: DataTransfer | null) => [...(d?.files ?? [])].filter((f) => f.type.startsWith('image/') || /\.hei[cf]$/i.test(f.name))
const porte = (d: DataTransfer | null) => !!d?.types.includes('Files')

export function usePhotos() {
  const [photos, setPhotos] = useState<string[]>([]), [souci, setSouci] = useState(''), [survol, setSurvol] = useState(false), n = useRef(0)
  n.current = photos.length
  async function prend(l: File[]) {
    setSouci(''); setSurvol(false)
    if (!l.length) return setSouci('Ce n’est pas une image.')
    const libres = Math.max(0, MAX - n.current)
    if (l.length > libres) setSouci(`${MAX} photos au maximum.`)
    for (const f of l.slice(0, libres)) try { const p = await reduit(f); setPhotos((a) => [...a, p].slice(0, MAX)) } catch { setSouci('Je n’arrive pas à lire cette photo. Essaie une capture d’écran.') }
  }
  return { photos, setPhotos, souci, survol, setSurvol, prend }
}
type Photos = ReturnType<typeof usePhotos>
/** À poser sur un bloc qui prend les images pour lui, au lieu de les laisser à la case de la page. */
export const depot = (p: Photos) => ({
  onDragOver: (e: DragEvent) => { if (porte(e.dataTransfer)) { e.preventDefault(); e.stopPropagation(); p.setSurvol(true) } },
  onDragLeave: (e: DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) p.setSurvol(false) },
  onDrop: (e: DragEvent) => { if (porte(e.dataTransfer)) { e.preventDefault(); e.stopPropagation(); void p.prend(images(e.dataTransfer)) } },
  onPaste: (e: ClipboardEvent) => { const l = images(e.clipboardData); if (l.length) { e.preventDefault(); e.stopPropagation(); void p.prend(l) } },
})

export const Vignettes = ({ p }: { p: Photos }) => <>
  {!!p.photos.length && <div className="flex flex-wrap gap-1 p-1">{p.photos.map((x, i) => <div key={i} className="relative w-fit"><img src={x} alt="Photo à envoyer" className="h-24 max-w-40 rounded-[4px] object-cover" /><button type="button" aria-label={`Retirer la photo ${i + 1}`} onClick={() => p.setPhotos((a) => a.filter((_, j) => j !== i))} className="absolute top-0 right-0 grid size-11 place-items-center"><span className="grid size-7 place-items-center rounded-full bg-mine text-papier"><X className="size-4" /></span></button></div>)}</div>}
  {p.souci && <p role="alert" className="px-2 py-1 text-[15px] text-brique">{p.souci}</p>}
</>
export function Appareil({ p, nom, children, className }: { p: Photos; nom: string; children?: string; className: string }) {
  const r = useRef<HTMLInputElement>(null)
  return <><button type="button" aria-label={children ? undefined : nom} onClick={() => r.current?.click()} className={className}><Camera className="size-5" />{children}</button><input ref={r} aria-label={`${nom}, fichier`} type="file" accept="image/*" multiple hidden onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; if (l.length) void p.prend(l) }} /></>
}

/** `envoie` répond faux en cas d'échec : le texte et les photos reviennent alors dans la case. */
export function Saisie({ invite, pense, envoie, vise }: { invite: string; pense: boolean; envoie: (q: string, photos: string[]) => Promise<boolean>; vise?: number }) {
  const p = usePhotos(), [txt, setTxt] = useState(''), zone = useRef<HTMLTextAreaElement>(null), vivant = useRef(true), prend = useRef(p.prend)
  prend.current = p.prend
  useEffect(() => {
    vivant.current = true
    const sur = (e: globalThis.DragEvent) => { if (porte(e.dataTransfer)) { e.preventDefault(); p.setSurvol(true) } }
    const hors = (e: globalThis.DragEvent) => { if (!e.relatedTarget) p.setSurvol(false) }
    const lache = (e: globalThis.DragEvent) => { if (porte(e.dataTransfer)) { e.preventDefault(); void prend.current(images(e.dataTransfer)) } }
    const colle = (e: globalThis.ClipboardEvent) => { const l = images(e.clipboardData); if (l.length) { e.preventDefault(); void prend.current(l) } }
    addEventListener('dragover', sur); addEventListener('dragleave', hors); addEventListener('drop', lache); addEventListener('paste', colle)
    return () => { vivant.current = false; removeEventListener('dragover', sur); removeEventListener('dragleave', hors); removeEventListener('drop', lache); removeEventListener('paste', colle) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (vise) zone.current?.focus() }, [vise])
  async function part() {
    const q = txt.trim(), l = p.photos
    if (pense || (!q && !l.length)) return
    setTxt(''); p.setPhotos([])
    if (!await envoie(q, l) && vivant.current) { setTxt((t) => t || q); p.setPhotos((a) => a.length ? a : l) }
  }
  return <form onSubmit={(e) => { e.preventDefault(); void part() }} className={`mt-4 rounded-[6px] border-[1.5px] p-1 ${p.survol ? 'border-dashed border-brique' : 'border-mine'}`}>
    {p.survol && <p className="px-2 pt-1 text-[16px] text-brique">Lâche ta photo ici</p>}
    <Vignettes p={p} />
    <div className="flex items-end">
      <Appareil p={p} nom="Ajouter une photo" className="grid size-11 shrink-0 place-items-center" />
      <textarea ref={zone} rows={1} aria-label={invite} placeholder={invite} value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void part() } }} className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 leading-6 outline-none placeholder:text-mine/75" />
      <button aria-label="Envoyer" disabled={pense} className="grid size-11 shrink-0 place-items-center rounded-[3px] bg-mine text-papier disabled:opacity-60"><ArrowUp className="size-5" /></button>
    </div>
  </form>
}
