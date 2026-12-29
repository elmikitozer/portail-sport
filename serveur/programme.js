// Un programme écrit par Claude : sa forme, ses règles, et sa traduction vers les données du portail.
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { EXOS } from '../partage/dessins.js'
import { borne, DATE } from './claude.js'

const Exercice = z.object({
  id: z.string().describe('Garde l’id d’un exercice existant. Vide pour un nouvel exercice.'),
  nom: z.string(), dose: z.string().describe('Par exemple « 3 × 10 » ou « 12 min »'),
  consigne: z.string().describe('Une ou deux phrases utiles pendant l’effort'),
  option_douce: z.string().describe('Variante si ça gêne, ou vide'),
  dessin: z.enum(EXOS),
  series: z.number().int().describe('0 si l’exercice se fait d’un bloc'),
  serie_legere: z.boolean().describe('Une série légère avant les autres'),
  repos_s: z.number().int().describe('0 si aucun'), effort_s: z.number().int().describe('Durée d’une série chronométrée, sinon 0'),
  gauche_droite: z.boolean().describe('Vrai si chaque côté a sa propre série à cocher'),
  charge: z.enum(['aucune', 'totale', 'par_haltere']),
  intervalles: z.array(z.number().int()).describe('[secondes d’effort, secondes faciles, tours] pour un fractionné, sinon vide'),
  enchaine: z.array(z.object({ nom: z.string(), secondes: z.number().int() })).describe('Efforts chronométrés faits d’affilée, sans pause, dans un même tour : par exemple planche, latérale droite, latérale gauche. « series » donne alors le nombre de tours et « repos_s » le repos entre deux tours, 0 pour tout enchaîner. Sinon vide.'),
})
export const Programme = z.object({
  seances: z.array(z.object({ id: z.string().describe('Id de la séance à remplacer. Vide pour une nouvelle séance.'), date: z.string().describe('AAAA-MM-JJ, ou vide'), titre: z.string(), resume: z.string(), exercices: z.array(Exercice) })),
  supprimer: z.array(z.string()).describe('Ids de séances à retirer'),
})
export const REGLES = `- Quand la personne demande un changement, remplis « programme » avec les séances changées ou nouvelles, en entier. Les séances que tu ne cites pas restent telles quelles. Pour remplacer ou retirer une séance, utilise son id.
- Ne supprime pas et ne réécris pas une séance déjà faite, sauf demande claire.
- Garde exactement le même nom pour un exercice qui revient : les charges sont suivies par nom. « charges_conseillees » donne la charge à viser la prochaine fois, avec la raison.
- Appuie-toi sur les charges, les séries cochées et les ressentis. Progresse doucement après une longue pause : garde trois répétitions en réserve, et n'augmente jamais un exercice qui a fait mal.
- Une séance annoncée comme légère reste légère : ne l'alourdis pas, ni en charge ni en volume.
- Pour des efforts à enchaîner sans pause, comme un gainage planche, latérale droite, latérale gauche, utilise « enchaine » dans un seul exercice. Gainage sur les avant-bras.
- Tiens compte de ce que la personne dit de sa santé. En cas de douleur vive, ou qui dure, conseille d'arrêter l'exercice et de voir un médecin ou un kiné, et n'insiste pas.`

export function programme(p, etat) {
  const seances = p.seances.filter((s) => s.exercices.length).map((s) => {
    const avant = etat.seances.find((x) => x.id === s.id)
    return { id: avant?.id ?? 's' + randomUUID().slice(0, 8), date: DATE.test(s.date) ? s.date : '', h: s.titre.slice(0, 80), s: s.resume.slice(0, 400), ex: s.exercices.slice(0, 25).map((x) => {
      const [a, b, c] = x.intervalles, boucle = x.intervalles.length === 3 && a > 0 && b > 0 && c > 0
      const suite = x.enchaine.filter((e) => e.nom.trim() && e.secondes > 0).slice(0, 8).map((e) => ({ l: e.nom.trim().slice(0, 40), s: borne(e.secondes, 3600) })), tours = !boucle && suite.length > 1
      return JSON.parse(JSON.stringify({
        id: avant?.ex.some((y) => y.id === x.id) ? x.id : 'e' + randomUUID().slice(0, 8), n: x.nom.slice(0, 80), d: x.dose.slice(0, 40), c: x.consigne.slice(0, 600), p: x.option_douce.slice(0, 300) || undefined, dessin: x.dessin,
        sets: !boucle && x.series > 0 ? Math.min(12, x.series) : tours ? 1 : undefined, warm: x.serie_legere && !tours ? 1 : undefined, rest: borne(x.repos_s, 900) || undefined, work: (!boucle && !tours && borne(x.effort_s, 7200)) || undefined,
        side: x.gauche_droite && !tours ? 1 : undefined, kg: { totale: 1, par_haltere: 2 }[x.charge], loop: boucle ? [borne(a, 3600), borne(b, 3600), borne(c, 60)] : undefined, circuit: tours ? suite : undefined,
      }))
    }) }
  })
  const supprimer = p.supprimer.filter((i) => etat.seances.some((s) => s.id === i) && !seances.some((s) => s.id === i))
  return seances.length || supprimer.length ? { seances: seances.slice(0, 14), supprimer } : null
}
