// Creazione dello stato iniziale con schieramento automatico.
import type { Coord, GameState, Player, Unit, UnitType } from './types';
import { UNIT_DEFS, FIRST_TURN_POINTS } from './units';
import { BACK_ROW, COLS, DEPLOY_ROWS, terrainAt } from './map';
import { mulberry32, shuffle } from './rng';
import { sameCoord } from './hex';

function deployCells(player: Player): Coord[] {
  const cells: Coord[] = [];
  for (const row of DEPLOY_ROWS[player])
    for (let col = 0; col < COLS; col++)
      if (terrainAt({ col, row }) === 'open') cells.push({ col, row });
  return cells;
}

function deploy(player: Player, rnd: () => number): { units: Unit[]; radio: Coord } {
  // La Radio va nell'ultima fila, in una colonna centrale.
  const radio: Coord = { col: 3 + Math.floor(rnd() * (COLS - 6)), row: BACK_ROW[player] };
  const free = shuffle(deployCells(player).filter((c) => !sameCoord(c, radio)), rnd);

  const types: UnitType[] = [];
  for (const [t, def] of Object.entries(UNIT_DEFS)) for (let i = 0; i < def.count; i++) types.push(t as UnitType);

  // TODO: schieramento più furbo (Mine vicino alla Radio, Comandante nelle retrovie).
  const units = types.map((type, i) => ({
    id: `${player[0]}${i}`,
    owner: player,
    type,
    pos: free[i],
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
