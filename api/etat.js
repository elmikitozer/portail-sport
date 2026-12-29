import { z } from 'zod'
import { erreur, json, verrou } from '../serveur/commun.js'
import { lis, modifie } from '../serveur/stockage.js'

const n = z.number().min(0).max(20000), id = z.string().min(1).max(60), jour = z.string().regex(/^\d{4}-\d\d-\d\d$/)
const macros = { kcal: n, prot: n, fib: n, glu: n, lip: n }
const petit = z.number().int().min(0).max(7200).optional()
const exo = z.object({ id, n: z.string().max(80), d: z.string().max(40), c: z.string().max(600), dessin: z.string().max(20), sets: z.number().int().min(1).max(12).optional(), rest: petit, warm: petit, kg: petit, side: petit, work: petit, loop: z.array(z.number().int().min(1).max(3600)).length(3).optional(), circuit: z.array(z.object({ l: z.string().min(1).max(40), s: z.number().int().min(1).max(3600) })).min(2).max(8).optional(), p: z.string().max(300).optional() })
const Ops = z.array(z.discriminatedUnion('t', [
  z.object({ t: z.literal('repas+'), jour, repas: z.object({ id, h: z.string().max(12), n: z.string().min(1).max(80), dessin: z.string().max(20), note: z.string().max(600).optional(), ...macros }) }),
  z.object({ t: z.literal('repas-'), jour, id }),
  z.object({ t: z.literal('fait'), k: z.string().max(70), v: z.boolean() }),
  z.object({ t: z.literal('kg'), k: id, v: z.string().max(8) }),
  z.object({ t: z.literal('note'), k: id, v: z.string().max(2000) }),
  z.object({ t: z.literal('eau+'), jour, id, cl: z.number().int().min(1).max(500) }),
  z.object({ t: z.literal('eau-'), jour, id }),
  z.object({ t: z.literal('sport'), jour, v: z.boolean() }),
  z.object({ t: z.literal('pris'), jour, k: z.enum(['creatine', 'carnitine']), v: z.boolean() }),
  z.object({ t: z.literal('reperes'), v: z.record(z.string().min(1).max(80), z.object({ kg: z.number().min(0).max(500), mot: z.string().max(160), raison: z.string().max(300), jour })) }),
  z.object({ t: z.literal('frigo'), v: z.string().max(1000) }),
  z.object({ t: z.literal('savoir'), v: z.string().max(3000) }),
  z.object({ t: z.literal('cible'), v: z.object({ ...macros, eau: n, eauSport: n, gourde: n }).partial() }),
  z.object({ t: z.literal('programme'), seances: z.array(z.object({ id, date: jour.or(z.literal('')), h: z.string().max(80), s: z.string().max(400), ex: z.array(exo).max(25) })).max(14), supprimer: z.array(id).max(40) }),
])).min(1).max(300)

async function abri(f) {
  try { return json({ etat: await f() }) } catch (e) { console.error('etat', e?.name, e?.message); return erreur(502, 'L’enregistrement en ligne ne répond pas. Réessaie dans un instant.') }
}
export async function GET(req) {
  return (await verrou(req)) ?? abri(async () => (await lis()).etat)
}
export async function POST(req) {
  const non = await verrou(req)
  if (non) return non
  let b
  try { b = await req.json() } catch { return erreur(400, 'Demande illisible.') }
  const ops = Ops.safeParse(b?.ops)
  if (!ops.success) { console.error('ops', ops.error.issues[0]); return erreur(422, 'Modification refusée.') }
  return abri(() => modifie(ops.data))
}
