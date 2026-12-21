// Fari delle basi: ogni Radio illumina un settore di 60° fino a BEACON_RANGE caselle.
// A ogni turno il settore ruota (sinistra → centro → destra → centro → …).
import type { Beacon, Coord, GameState, Player } from './types';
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

/** Casella illuminata da almeno uno dei due fari (ora, o al prossimo turno con `next`). */
export function isLit(s: GameState, c: Coord, next = false): boolean {
  return (['blue', 'red'] as Player[]).some((p) => {
    const b = next ? nextBeacon(s.beacons[p]) : s.beacons[p];
    return inBeam(s.radios[p], p, b.sector, c);
  });
}
