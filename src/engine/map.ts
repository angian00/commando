// Mappa fissa 9x10 con simmetria rotazionale di 180°.
import type { Coord, Player, Terrain } from './types';
import { key } from './hex';

export const COLS = 9;
export const ROWS = 10;

const TERRAIN: Record<string, Terrain> = {
  '1,4': 'rock',
  '7,5': 'rock',
  '2,5': 'rock',
  '6,4': 'rock',
  '4,4': 'ruins',
  '4,5': 'ruins',
};

export const inBounds = (c: Coord): boolean =>
  c.col >= 0 && c.col < COLS && c.row >= 0 && c.row < ROWS;

export const terrainAt = (c: Coord): Terrain => TERRAIN[key(c)] ?? 'open';

/** Righe di schieramento: il Rosso (AI) in alto, il Blu (umano) in basso. */
export const DEPLOY_ROWS: Record<Player, number[]> = {
  red: [0, 1, 2],
  blue: [7, 8, 9],
};

export const BACK_ROW: Record<Player, number> = { red: 0, blue: 9 };

export function allCoords(): Coord[] {
  const out: Coord[] = [];
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) out.push({ col, row });
  return out;
}
