// Informazione nascosta: cosa vede un giocatore di un'unità.
import type { GameState, Player, Unit, UnitType } from './types';
import { revealedByBeacon } from './beacon';

/** Il tipo dell'unità come lo vede `viewer`, oppure null se è coperta. */
export function visibleType(s: GameState, u: Unit, viewer: Player): UnitType | null {
  if (u.owner === viewer || u.revealed || s.phase === 'over' || revealedByBeacon(s, u)) return u.type;
  return null;
}

export interface UnitView extends Omit<Unit, 'type'> {
  type: UnitType | null;
}

/** Vista del giocatore: l'AI deve ragionare solo su questa (non bara). */
export function playerView(s: GameState, viewer: Player): UnitView[] {
  return s.units.map((u) => ({ ...u, type: visibleType(s, u, viewer) }));
}
