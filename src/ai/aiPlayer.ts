// AI di livello 1 (scheletro): azioni legali casuali, con preferenza per gli attacchi.
// TODO: valutazione euristica, belief tracking sulle unità coperte (vedi docs/ARCHITETTURA.md).
import type { Action, GameState } from '../engine/types';
import { getLegalActions, unitAt } from '../engine/rules';

export function chooseAiAction(s: GameState, rnd: () => number = Math.random): Action {
  const actions = getLegalActions(s).filter((a) => a.kind !== 'endTurn');
  if (actions.length === 0) return { kind: 'endTurn' };
  const attacks = actions.filter((a) => a.kind === 'move' && unitAt(s, a.to));
  const pool = attacks.length > 0 && rnd() < 0.5 ? attacks : actions;
  return pool[Math.floor(rnd() * pool.length)];
}
