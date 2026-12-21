// Tabella delle unità: unica fonte per forza, movimento, quantità e aspetto.
import type { UnitType } from './types';

export interface UnitDef {
  name: string;
  glyph: string;
  /** Forza in combattimento; null = la Mina non combatte (regole speciali). */
  strength: number | null;
  move: number;
  count: number;
  canAttack: boolean;
  ability: string;
}

export const UNIT_DEFS: Record<UnitType, UnitDef> = {
  commander: { name: 'Comandante', glyph: '★', strength: 3, move: 1, count: 1, canAttack: true, ability: 'Se viene distrutto, perdi.' },
  titan: { name: 'Titano', glyph: '⬢', strength: 6, move: 1, count: 1, canAttack: true, ability: "È l'unità più forte." },
  trooper: { name: 'Esotruppa', glyph: '▲', strength: 4, move: 2, count: 2, canAttack: true, ability: 'Fanteria d’assalto in esoscheletro: veloce e robusta.' },
  railgun: { name: 'Railgun', glyph: '⌖', strength: 2, move: 1, count: 1, canAttack: true, ability: 'Tiro a distanza 2–3 in linea retta (forza 5).' },
  drone: { name: 'Drone', glyph: '◈', strength: 1, move: 3, count: 2, canAttack: true, ability: 'Sensori: rivela automaticamente i nemici entro 2 caselle.' },
  hacker: { name: 'Hacker', glyph: '⌁', strength: 2, move: 2, count: 1, canAttack: true, ability: 'Disinnesca le Mine. Disturbo: a 2 caselle o meno dalla Radio nemica ne spegne il faro.' },
  mine: { name: 'Mina', glyph: '✕', strength: null, move: 0, count: 2, canAttack: false, ability: "Distrugge chi la attacca, tranne l'Hacker." },
  hologram: { name: 'Ologramma', glyph: '◌', strength: 0, move: 2, count: 2, canAttack: false, ability: 'Esca: se attaccato svanisce.' },
};

export const RAILGUN_SHOT_STRENGTH = 5;
export const COMMAND_POINTS = 3;
export const FIRST_TURN_POINTS = 1; // compensa il vantaggio di muovere per primi
export const MAX_ROUNDS = 40;
export const COVER_BONUS = 1; // forza in più per chi difende nelle Rovine
export const DRONE_SENSOR_RANGE = 2;
