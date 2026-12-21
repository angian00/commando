// Creazione dello stato iniziale con schieramento automatico.
import type { Coord, GameState, Player, Unit, UnitType } from './types';
import { FIRST_TURN_POINTS } from './units';
import { BACK_ROW, COLS, DEPLOY_ROWS, terrainAt } from './map';
import { mulberry32 } from './rng';
import { distance, sameCoord } from './hex';

function deployCells(player: Player): Coord[] {
  const cells: Coord[] = [];
  for (const row of DEPLOY_ROWS[player])
    for (let col = 0; col < COLS; col++)
      if (terrainAt({ col, row }) === 'open') cells.push({ col, row });
  return cells;
}

/** Estrae a caso una casella tra quelle che soddisfano il filtro (o tra tutte, se nessuna lo soddisfa). */
function pick(free: Coord[], rnd: () => number, ok: (c: Coord) => boolean): Coord {
  const good = free.filter(ok);
  const pool = good.length > 0 ? good : free;
  const c = pool[Math.floor(rnd() * pool.length)];
  free.splice(free.indexOf(c), 1);
  return c;
}

/**
 * Schieramento automatico ragionato, uguale per i due giocatori:
 * Mine accanto alla Radio, Titano di guardia, Comandante nelle retrovie lontano dalla Radio,
 * unità veloci ed esche in prima fila, Railgun in seconda.
 */
function deploy(player: Player, rnd: () => number): { units: Unit[]; radio: Coord } {
  const radio: Coord = { col: 3 + Math.floor(rnd() * (COLS - 6)), row: BACK_ROW[player] };
  const free = deployCells(player).filter((c) => !sameCoord(c, radio));
  // Righe ordinate dalla prima linea alle retrovie.
  const [front, middle, back] = [...DEPLOY_ROWS[player]].sort(
    (a, b) => Math.abs(a - BACK_ROW[player]) > Math.abs(b - BACK_ROW[player]) ? -1 : 1,
  );

  const placed: { type: UnitType; pos: Coord }[] = [];
  const put = (type: UnitType, ok: (c: Coord) => boolean) => placed.push({ type, pos: pick(free, rnd, ok) });

  put('mine', (c) => distance(c, radio) === 1 && c.row !== radio.row);
  put('mine', (c) => distance(c, radio) === 1);
  put('titan', (c) => distance(c, radio) === 2);
  put('commander', (c) => c.row === back && distance(c, radio) >= 4);
  put('railgun', (c) => c.row === middle);
  for (const t of ['drone', 'drone', 'trooper', 'trooper', 'hologram', 'hologram'] as UnitType[]) put(t, (c) => c.row === front);
  put('hacker', (c) => c.row === front || c.row === middle);

  const units = placed.map(({ type, pos }, i) => ({
    id: `${player[0]}${i}`,
    owner: player,
    type,
    pos,
    revealed: false,
    acted: false,
  }));
  return { units, radio };
}

export function createGame(seed: number = Date.now() % 1_000_000): GameState {
  const rnd = mulberry32(seed);
  const blue = deploy('blue', rnd);
  const red = deploy('red', rnd);
  return {
    phase: 'play', // TODO: fase 'setup' con schieramento manuale
    current: 'blue',
    round: 1,
    commandPoints: FIRST_TURN_POINTS,
    units: [...blue.units, ...red.units],
    fallen: [],
    radios: { blue: blue.radio, red: red.radio },
    beacons: { blue: { sector: -1, dir: 1 }, red: { sector: 1, dir: -1 } },
    winner: null,
    winReason: null,
    log: [{ round: 1, player: 'blue', text: 'Operazione iniziata.' }],
    seed,
  };
}
