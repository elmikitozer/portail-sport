export interface Macros { kcal: number; prot: number; fib: number; glu: number; lip: number }
/** Eau et gourde en centilitres. */
export type Cible = Macros & { eau: number; eauSport: number; gourde: number }
export type Plat = Macros & { n: string; dessin: string; note?: string }
export type Repas = Plat & { id: string; h: string }
export interface Exo { id: string; n: string; d: string; c: string; dessin: string; sets?: number; rest?: number; warm?: number; kg?: number; side?: number; work?: number; loop?: number[]; p?: string }
export interface Seance { id: string; date: string; h: string; s: string; ex: Exo[] }
export interface Etat { v: number; jours: Record<string, Repas[]>; cible: Cible; seances: Seance[]; fait: Record<string, 1>; kg: Record<string, string>; notes: Record<string, string>; savoir: string; eau: Record<string, Record<string, number>>; sport: Record<string, boolean>; frigo: string }
export interface Programme { seances: Seance[]; supprimer: string[] }
export type Op =
  | { t: 'repas+'; jour: string; repas: Repas } | { t: 'repas-'; jour: string; id: string }
  | { t: 'fait'; k: string; v: boolean } | { t: 'kg' | 'note'; k: string; v: string } | { t: 'savoir' | 'frigo'; v: string }
  | { t: 'eau+'; jour: string; id: string; cl: number } | { t: 'eau-'; jour: string; id: string } | { t: 'sport'; jour: string; v: boolean }
  | { t: 'cible'; v: Partial<Cible> } | ({ t: 'programme' } & Programme)
export const VIDE: Etat
export const CLES: readonly ['kcal', 'prot', 'fib', 'glu', 'lip']
export function aBouge(e: Etat, jour: string): boolean
export function cibleEau(e: Etat, jour: string): number
export function complete(e: Partial<Etat> | null): Etat
export function applique(e: Etat, op: Op): Etat
export function rejoue(e: Etat, ops: Op[]): Etat
