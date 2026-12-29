import { Assistant } from '@/Assistant'
import { fmt, iso } from '@/etat'
import type { Etat } from '../partage/ops.js'

export const Questions = ({ etat }: { etat: Etat }) => <>
  <h1 className="main text-[48px] leading-[1.25]">Une question ?</h1>
  <p className="mt-1 text-[17px] leading-snug">Je connais tes repas, tes cibles et ton programme.</p>
  <Assistant page="questions" jour={iso()} invite="Pose ta question…" idees={[`${fmt(etat.cible.kcal)} kcal par jour, c’est trop pour moi ?`, 'Comment m’affiner sans perdre de muscle ?', 'Je mange assez de protéines ?']} />
</>
