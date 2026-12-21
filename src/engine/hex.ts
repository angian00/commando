// Matematica esagonale per coordinate offset odd-r (esagoni a punta in su).
import type { Coord } from './types';

export const key = (c: Coord): string => `${c.col},${c.row}`;
export const sameCoord = (a: Coord, b: Coord): boolean => a.col === b.col && a.row === b.row;

const DIRS_EVEN = [[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]];
const DIRS_ODD = [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]];

/** I 6 vicini, senza controllo dei bordi. */
export function neighbors(c: Coord): Coord[] {
  const dirs = c.row & 1 ? DIRS_ODD : DIRS_EVEN;
  return dirs.map(([dc, dr]) => ({ col: c.col + dc, row: c.row + dr }));
}

interface Cube { x: number; y: number; z: number }

function toCube(c: Coord): Cube {
  const x = c.col - (c.row - (c.row & 1)) / 2;
  const z = c.row;
  return { x, y: -x - z, z };
}

function fromCube(h: Cube): Coord {
  return { col: h.x + (h.z - (h.z & 1)) / 2, row: h.z };
}

export function distance(a: Coord, b: Coord): number {
  const ca = toCube(a);
  const cb = toCube(b);
  return Math.max(Math.abs(ca.x - cb.x), Math.abs(ca.y - cb.y), Math.abs(ca.z - cb.z));
}

/**
 * Se b è in linea retta da a (lungo una delle 6 direzioni) restituisce le caselle
 * intermedie (esclusi gli estremi), altrimenti null. Serve per il tiro del Railgun.
 */
export function straightLineBetween(a: Coord, b: Coord): Coord[] | null {
  const ca = toCube(a);
  const cb = toCube(b);
  const dx = cb.x - ca.x, dy = cb.y - ca.y, dz = cb.z - ca.z;
  if (dx !== 0 && dy !== 0 && dz !== 0) return null;
  const n = distance(a, b);
  const out: Coord[] = [];
  for (let i = 1; i < n; i++) {
    out.push(fromCube({ x: ca.x + (dx / n) * i, y: ca.y + (dy / n) * i, z: ca.z + (dz / n) * i }));
  }
  return out;
}

/** Centro in pixel della casella (per il rendering SVG). */
export function toPixel(c: Coord, size: number): { x: number; y: number } {
  return {
    x: size * Math.sqrt(3) * (c.col + 0.5 * (c.row & 1)),
    y: size * 1.5 * c.row,
  };
}

/** Vertici di un esagono a punta in su centrato in (cx, cy). */
export function hexCorners(cx: number, cy: number, size: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + size * Math.cos(a)).toFixed(2)},${(cy + size * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}
