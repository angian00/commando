// Fari delle basi: ogni Radio illumina un settore di 60° fino a BEACON_RANGE caselle.
// A ogni turno il settore ruota (sinistra → centro → destra → centro → …).
// La luce rivela solo le unità avversarie; un Hacker nemico vicino alla Radio spegne il faro.
import type { Beacon, Coord, GameState, Player, Unit } from './types';
import { opponent } from './types';
import { distance, toPixel } from './hex';

export const BEACON_RANGE = 4;
export const SECTOR_WIDTH_DEG = 60;

/** Direzione verso il campo nemico, in gradi (asse y verso il basso): il Blu guarda in alto. */
export const FACING_DEG: Record<Player, number> = { blue: -90, red: 90 };

export const sectorCenterDeg = (owner: Player, sector: Beacon['sector']): number =>
  FACING_DEG[owner] + sector * SECTOR_WIDTH_DEG;

/** La casella `c` è nel cono di luce del faro posto in `origin`? */
export function inBeam(origin: Coord, owner: Player, sector: Beacon['sector'], c: Coord): boolean {
  const d = distance(origin, c);
  if (d < 1 || d > BEACON_RANGE) return false;
  const a = toPixel(origin, 1);
  const b = toPixel(c, 1);
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const diff = ((angle - sectorCenterDeg(owner, sector) + 540) % 360) - 180;
  return Math.abs(diff) <= SECTOR_WIDTH_DEG / 2 + 1e-6; // i bordi del cono sono inclusi
}

/** Settore successivo: rimbalza tra -1 e 1. */
export function nextBeacon(b: Beacon): Beacon {
  const sector = b.sector + b.dir;
  if (sector < -1 || sector > 1) return { sector: (b.sector - b.dir) as Beacon['sector'], dir: (-b.dir) as 1 | -1 };
  return { sector: sector as Beacon['sector'], dir: b.dir };
}

/** Distanza entro cui l'Hacker nemico disturba un faro (misurata dalla Radio). */
export const JAM_RANGE = 2;

/** Il faro di `owner` è spento perché un Hacker nemico è vicino alla sua Radio? */
export function isJammed(s: GameState, owner: Player): boolean {
  return s.units.some((u) => u.owner !== owner && u.type === 'hacker' && distance(u.pos, s.radios[owner]) <= JAM_RANGE);
}

/** La casella è nella luce del faro di `owner` (ora, o al prossimo turno con `next`)? */
export function litBy(s: GameState, c: Coord, owner: Player, next = false): boolean {
  if (isJammed(s, owner)) return false;
  const b = next ? nextBeacon(s.beacons[owner]) : s.beacons[owner];
  return inBeam(s.radios[owner], owner, b.sector, c);
}

/** Casella illuminata da almeno uno dei due fari: serve alla grafica. */
export function isLit(s: GameState, c: Coord, next = false): boolean {
  return litBy(s, c, 'blue', next) || litBy(s, c, 'red', next);
}

/** Un faro rivela solo le unità avversarie: le proprie restano coperte. */
export function revealedByBeacon(s: GameState, u: Unit): boolean {
  return litBy(s, u.pos, opponent(u.owner));
}

/** L'unità è visibile all'avversario in questo momento (rivelata per sempre, o nella luce)? */
export function exposedToEnemy(s: GameState, u: Unit): boolean {
  return u.revealed || revealedByBeacon(s, u);
}
