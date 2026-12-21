// Mappa fissa 15x10 con simmetria rotazionale di 180°: (col, row) ↔ (14 - col, 9 - row).
import type { Coord, Player, Terrain } from './types';
import { key } from './hex';

export const COLS = 15;
export const ROWS = 10;

const HALF: Record<string, Terrain> = {
  '1,4': 'rock',
  '2,5': 'rock',
  '5,3': 'rock',
  '3,6': 'rock',
  '7,4': 'ruins',
  '4,4': 'ruins',
  '9,3': 'ruins',
};

/** Completa la mappa con la casella simmetrica di ogni casella definita. */
const TERRAIN: Record<string, Terrain> = Object.fromEntries(
  Object.entries(HALF).flatMap(([k, t]) => {
    const [c, r] = k.split(',').map(Number);
    return [[k, t], [`${14 - c},${9 - r}`, t]];
  }),
);

export const inBounds = (c: Coord): boolean =>
  c.col >= 0 && c.col < COLS && c.row >= 0 && c.row < ROWS;

export const terrainAt = (c: Coord): Terrain => TERRAIN[key(c)] ?? 'open';

/** Righe di schieramento: il Rosso (AI) in alto, il Blu (umano) in basso. */
export const DEPLOY_ROWS: Record<Player, number[]> = {
  red: [0, 1, 2],
  blue: [7, 8, 9],
};

export const BACK_ROW: Record<Player, number> = { red: 0, blue: 9 };

/** Etichetta della casella come sul bordo del tavoliere, es. "K4". */
export const coordLabel = (c: Coord): string => `${String.fromCharCode(65 + c.col)}${c.row + 1}`;

export function allCoords(): Coord[] {
  const out: Coord[] = [];
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) out.push({ col, row });
  return out;
}
