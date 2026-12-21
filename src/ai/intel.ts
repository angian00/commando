// Memoria osservativa: cosa un giocatore può dedurre sulle unità nemiche coperte.
// Usa solo ciò che il giocatore vede (posizioni, tipi rivelati o illuminati, unità cadute).
// La usano sia l'AI, per decidere, sia l'interfaccia, per suggerire al giocatore umano.
import type { Coord, GameState, Player, UnitType } from '../engine/types';
import { opponent } from '../engine/types';
import { UNIT_DEFS } from '../engine/units';
import { visibleType } from '../engine/view';
import { distance } from '../engine/hex';

export const ALL_TYPES = Object.keys(UNIT_DEFS) as UnitType[];

interface Track {
  pos: Coord;
  known: UnitType | null;
  candidates: Set<UnitType>;
  /** Il passo più lungo osservato in una singola mossa. */
  maxStep: number;
}

export type Distribution = Map<UnitType, number>;

export class Intel {
  private tracks = new Map<string, Track>();

  constructor(readonly me: Player) {}

  private get enemy(): Player {
    return opponent(this.me);
  }

  /** Aggiorna la memoria confrontando lo stato visibile con quello precedente. */
  observe(s: GameState): void {
    for (const u of s.units) {
      if (u.owner !== this.enemy) continue;
      let t = this.tracks.get(u.id);
      if (!t) {
        t = { pos: u.pos, known: null, candidates: new Set(ALL_TYPES), maxStep: 0 };
        this.tracks.set(u.id, t);
      }
      const d = distance(t.pos, u.pos);
      if (d > 0) {
        // Ha percorso almeno d caselle: esclude i tipi più lenti (e le Mine, che non si muovono).
        t.candidates = new Set([...t.candidates].filter((ty) => UNIT_DEFS[ty].move >= d));
        t.maxStep = Math.max(t.maxStep, d);
        t.pos = u.pos;
      }
      const seen = visibleType(s, u, this.me);
      if (seen) t.known = seen;
      if (t.known) t.candidates = new Set([t.known]);
    }
    for (const id of [...this.tracks.keys()]) if (!s.units.some((u) => u.id === id)) this.tracks.delete(id);
  }

  /** Tipo certo di un'unità nemica, se è stato visto. */
  known(id: string): UnitType | null {
    return this.tracks.get(id)?.known ?? null;
  }

  /** Il passo più lungo visto fare all'unità (0 = non si è mai mossa). */
  maxStep(id: string): number {
    return this.tracks.get(id)?.maxStep ?? 0;
  }

  /** Distribuzione di probabilità sul tipo di un'unità nemica. */
  distribution(s: GameState, id: string): Distribution {
    const t = this.tracks.get(id);
    if (t?.known) return new Map([[t.known, 1]]);
    // Quante unità di ogni tipo devono ancora comparire tra quelle sconosciute.
    const left = new Map(ALL_TYPES.map((ty) => [ty, UNIT_DEFS[ty].count]));
    for (const f of s.fallen) if (f.owner === this.enemy) left.set(f.type, (left.get(f.type) ?? 0) - 1);
    for (const tr of this.tracks.values()) if (tr.known) left.set(tr.known, (left.get(tr.known) ?? 0) - 1);
    const cands = t ? [...t.candidates] : ALL_TYPES;
    let weights = cands.map((ty) => Math.max(0, left.get(ty) ?? 0));
    if (weights.every((w) => w === 0)) weights = cands.map(() => 1);
    const sum = weights.reduce((a, b) => a + b, 0);
    return new Map(cands.map((ty, i) => [ty, weights[i] / sum]).filter(([, p]) => (p as number) > 0) as [UnitType, number][]);
  }
}
