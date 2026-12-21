// Tipi fondamentali del motore di gioco: nessuna dipendenza da React o dal DOM.

export type Player = 'blue' | 'red';

export type UnitType =
  | 'commander'
  | 'titan'
  | 'trooper'
  | 'railgun'
  | 'drone'
  | 'hacker'
  | 'mine'
  | 'hologram';

/** Coordinate offset "odd-r": esagoni a punta in su, righe dispari spostate a destra. */
export interface Coord {
  col: number;
  row: number;
}

export interface Unit {
  id: string;
  owner: Player;
  type: UnitType;
  pos: Coord;
  /** Rivelata in modo permanente (combattimento, tiro, scansione); la luce dei fari rivela solo finché dura. */
  revealed: boolean;
  /** Ha già agito in questo turno. */
  acted: boolean;
}

export type Terrain = 'open' | 'rock' | 'ruins';

/** Faro di una base: settore illuminato (-1 sinistra, 0 centro, 1 destra) e verso di rotazione. */
export interface Beacon {
  sector: -1 | 0 | 1;
  dir: 1 | -1;
}

export interface LogEntry {
  round: number;
  player: Player;
  text: string;
}

export interface GameState {
  phase: 'setup' | 'play' | 'over';
  current: Player;
  round: number;
  commandPoints: number;
  units: Unit[];
  /** Unità distrutte, nell'ordine: informazione pubblica, perché il combattimento le rivela. */
  fallen: Unit[];
  radios: Record<Player, Coord>;
  beacons: Record<Player, Beacon>;
  winner: Player | 'draw' | null;
  winReason: string | null;
  log: LogEntry[];
  seed: number;
}

export type Action =
  | { kind: 'move'; unitId: string; to: Coord }
  | { kind: 'shoot'; unitId: string; target: Coord }
  | { kind: 'scan'; unitId: string }
  | { kind: 'endTurn' };

export const opponent = (p: Player): Player => (p === 'blue' ? 'red' : 'blue');
