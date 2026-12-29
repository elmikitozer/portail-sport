// Toutes les données tiennent dans un fichier JSON privé (Vercel Blob). L'ETag évite que deux appareils s'écrasent.
import { get, head, put, BlobNotFoundError, BlobPreconditionFailedError } from '@vercel/blob'
import { complete, rejoue } from '../partage/ops.js'
import { DEPART } from './depart.js'

const NOM = 'etat.json'
export async function lis() {
  const r = await get(NOM, { access: 'private', useCache: false })
  if (!r) return { etat: complete({ seances: DEPART }) }
  if (r.statusCode !== 200) throw new Error('lecture ' + r.statusCode)
  return { etat: complete(await new Response(r.stream).json()) }
}
// L'ETag à comparer vient de head(). Celui du téléchargement change quand le fichier est compressé, et l'écriture serait toujours refusée.
// On le prend avant de lire : si un autre appareil écrit entre les deux, l'écriture échoue et on recommence.
const signature = () => head(NOM).then((h) => h.etag, (e) => { if (e instanceof BlobNotFoundError) return; throw e })
export async function modifie(ops) {
  for (let essai = 0; ; essai++) {
    const etag = await signature(), { etat } = await lis(), suite = rejoue(etat, ops)
    try {
      await put(NOM, JSON.stringify(suite), { access: 'private', contentType: 'application/json', cacheControlMaxAge: 60, ...(etag ? { ifMatch: etag } : { allowOverwrite: false }) })
      return suite
    } catch (e) {
      // Un autre appareil a écrit entre-temps, on relit et on rejoue.
      const conflit = e instanceof BlobPreconditionFailedError || (!etag && /already exists/i.test(e?.message ?? ''))
      if (!conflit || essai >= 4) throw e
      await new Promise((r) => setTimeout(r, 80 * (essai + 1)))
    }
  }
}
