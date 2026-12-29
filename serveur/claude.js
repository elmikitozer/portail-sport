// Ce que les appels à Claude ont en commun : contrôle de la demande, données envoyées, erreurs en clair.
import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { z } from 'zod'
import { PLATS } from '../partage/dessins.js'
import { CLES, cibleEau } from '../partage/ops.js'
import { erreur, verrou } from './commun.js'

export const DATE = /^\d{4}-\d\d-\d\d$/
export const borne = (x, m) => Math.round(Math.min(m, Math.max(0, Number(x) || 0)))
export const PLAT = { nom: z.string().describe('45 caractères au plus'), dessin: z.enum(PLATS), kcal: z.number(), proteines_g: z.number(), fibres_g: z.number(), glucides_g: z.number(), lipides_g: z.number() }
export const plat = (p) => ({ n: p.nom.slice(0, 80) || 'Repas', dessin: p.dessin, kcal: borne(p.kcal, 20000), prot: borne(p.proteines_g, 2000), fib: borne(p.fibres_g, 2000), glu: borne(p.glucides_g, 2000), lip: borne(p.lipides_g, 2000) })

/** Lit et contrôle la demande. Renvoie { non } si elle est refusée. */
export async function ouvre(req) {
  const non = await verrou(req)
  if (non) return { non }
  if (!process.env.ANTHROPIC_API_KEY?.trim()) return { non: erreur(503, 'La clé API n’est pas encore dans Vercel. Tu peux ajouter ton repas à la main.') }
  let b
  try { b = await req.json() } catch { return { non: erreur(400, 'Demande illisible.') } }
  const texte = String(b?.texte ?? '').trim().slice(0, 3000), images = Array.isArray(b?.images) ? b.images : b?.image ? [b.image] : []
  if (!DATE.test(b?.jour ?? '')) return { non: erreur(400, 'Demande illisible.') }
  if (images.length > 4 || images.some((i) => typeof i !== 'string' || !/^[A-Za-z0-9+/]+=*$/.test(i)) || images.join('').length > 42e5) return { non: erreur(400, 'Photo illisible ou trop lourde.') }
  return { b, texte, heure: b.heure ? String(b.heure).slice(0, 10) : '', photo: images.map((data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } })) }
}

function resume(e, jour) {
  const jours = Object.fromEntries(Object.entries(e.jours).sort(([a], [b]) => b.localeCompare(a)).slice(0, 7).map(([j, l]) => [j, l.map(({ id, dessin, note, ...r }) => r)]))
  const seances = e.seances.slice(-14).map((s) => ({ ...s, ressenti: e.notes[s.id], ex: s.ex.map((x) => ({ ...x, cochees: Object.keys(e.fait).filter((k) => k.startsWith(x.id + '.')).length, kg_note: e.kg[x.id] })) }))
  const { eau, eauSport, gourde, ...cible } = e.cible, mange = e.jours[jour] ?? []
  return JSON.stringify({
    aujourdhui: jour, cibles_par_jour: cible, reste_aujourdhui: Object.fromEntries(CLES.map((k) => [k, Math.round(cible[k] - mange.reduce((a, r) => a + r[k], 0))])),
    eau_bue_aujourdhui_cl: Object.values(e.eau[jour] ?? {}).reduce((a, v) => a + v, 0), cible_eau_cl: cibleEau(e, jour), repas_recents: jours, complements_pris_aujourdhui: Object.keys(e.pris[jour] ?? {}), seances, charges_conseillees: e.reperes, a_savoir_sur_la_personne: e.savoir || undefined,
  })
}

/** Pose la question et renvoie la réponse déjà contrôlée, ou lève une erreur. */
export async function interroge({ consigne, etat, jour, messages, effort, sortie }) {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY.trim(), timeout: 110_000, maxRetries: 1 })
  const r = await client.beta.messages.parse({
    model: 'claude-opus-5-6',
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: [{ type: 'text', text: consigne }, { type: 'text', text: 'Données du portail :\n' + resume(etat, jour) }],
    messages,
    output_config: { effort, format: betaZodOutputFormat(sortie) },
  })
  if (r.stop_reason === 'end_turn' && r.parsed_output) return r.parsed_output
  throw Object.assign(new Error('sans résultat : ' + r.stop_reason), { clair: r.stop_reason === 'refusal' ? 'Je ne peux pas répondre à ça.' : 'Pas de réponse exploitable cette fois. Réessaie.' })
}

export function panne(e) {
  console.error('claude', e?.status, e?.name, e?.message?.slice(0, 200))
  if (e?.clair) return erreur(502, e.clair)
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return erreur(502, 'La clé API est refusée. Vérifie-la dans Vercel.')
  if (e instanceof Anthropic.RateLimitError) return erreur(502, 'Limite de l’API atteinte. Réessaie un peu plus tard.')
  if (e?.status === 402 || /credit balance/i.test(e?.message ?? '')) return erreur(502, 'Il n’y a plus de crédit sur ton compte API.')
  if (/parse structured output/i.test(e?.message ?? '')) return erreur(502, 'Pas de réponse exploitable cette fois. Réessaie.')
  return erreur(502, 'L’assistant n’a pas répondu. Réessaie dans un instant.')
}
