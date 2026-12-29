import { createHash, timingSafeEqual } from 'node:crypto'

export const json = (d, status = 200) => Response.json(d, { status, headers: { 'cache-control': 'no-store' } })
export const erreur = (status, e) => json({ erreur: e }, status)
const h = (s) => createHash('sha256').update(s).digest()

/** Renvoie une réponse d'erreur si l'accès est refusé, sinon rien. */
export async function verrou(req) {
  const bon = process.env.REPAS_MDP?.trim() ?? ''
  if (bon.length < 12) return erreur(503, 'Le mot de passe du site n’est pas encore réglé dans Vercel (12 caractères au moins).')
  let recu = ''
  try { recu = decodeURIComponent(req.headers.get('x-mdp') ?? '').trim() } catch { /* en-tête illisible */ }
  if (timingSafeEqual(h(recu), h(bon))) return
  await new Promise((r) => setTimeout(r, 1000))
  return erreur(401, 'Mot de passe incorrect.')
}
