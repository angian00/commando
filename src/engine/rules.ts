// Regole: azioni legali, applicazione delle azioni, combattimento, fari, vittoria.
import type { Action, Coord, GameState, Player, Unit } from './types';
import { opponent } from './types';
import { UNIT_DEFS, RAILGUN_SHOT_STRENGTH, COMMAND_POINTS, MAX_ROUNDS, COVER_BONUS, DRONE_SENSOR_RANGE } from './units';
import { inBounds, terrainAt } from './map';
import { nextBeacon } from './beacon';
import { distance, neighbors, sameCoord, straightLineBetween } from './hex';

// ---------------------------------------------------------------- utilità

export const unitAt = (s: GameState, c: Coord): Unit | undefined =>
  s.units.find((u) => sameCoord(u.pos, c));

export const getUnit = (s: GameState, id: string): Unit => {
  const u = s.units.find((x) => x.id === id);
  if (!u) throw new Error(`Unità inesistente: ${id}`);
  return u;
};


function canAct(s: GameState, u: Unit): boolean {
  return s.phase === 'play' && u.owner === s.current && !u.acted && s.commandPoints > 0;
}

function log(s: GameState, text: string): void {
  s.log.push({ round: s.round, player: s.current, text });
}

// ---------------------------------------------------------------- azioni legali

export interface MoveTargets {
  moves: Coord[];
  attacks: Coord[];
}

/** BFS sulle caselle libere fino al valore di movimento dell'unità. */
export function moveTargets(s: GameState, u: Unit): MoveTargets {
  const def = UNIT_DEFS[u.type];
  const moves: Coord[] = [];
  const attacks: Coord[] = [];
  if (def.move === 0) return { moves, attacks };

  const ownRadio = s.radios[u.owner];
  const enemyRadio = s.radios[opponent(u.owner)];
  const seen = new Set<string>([`${u.pos.col},${u.pos.row}`]);
  let frontier: Coord[] = [u.pos];

  for (let step = 0; step < def.move; step++) {
    const next: Coord[] = [];
    for (const c of frontier) {
      for (const n of neighbors(c)) {
        const k = `${n.col},${n.row}`;
        if (seen.has(k) || !inBounds(n) || terrainAt(n) === 'rock' || sameCoord(n, ownRadio)) continue;
        seen.add(k);
        const occ = unitAt(s, n);
        if (occ) {
          if (occ.owner !== u.owner && def.canAttack) attacks.push(n);
          continue; // non si passa attraverso le unità
        }
        moves.push(n);
        if (!sameCoord(n, enemyRadio)) next.push(n); // la Radio è un punto d'arrivo
      }
    }
    frontier = next;
  }
  return { moves, attacks };
}

export function shootTargets(s: GameState, u: Unit): Coord[] {
  if (u.type !== 'railgun') return [];
  return s.units
    .filter((t) => t.owner !== u.owner)
    .filter((t) => {
      const d = distance(u.pos, t.pos);
      if (d < 2 || d > 3) return false;
      const line = straightLineBetween(u.pos, t.pos);
      return line !== null && line.every((c) => terrainAt(c) === 'open' && !unitAt(s, c));
    })
    .map((t) => t.pos);
}

/** Forza in difesa di un'unità: le Rovine danno copertura. `null` per la Mina, che non combatte. */
export function defenseStrength(u: Unit): number | null {
  const base = UNIT_DEFS[u.type].strength;
  if (base === null) return null;
  return base + (terrainAt(u.pos) === 'ruins' ? COVER_BONUS : 0);
}

/**
 * Sensori dei Droni: ogni unità nemica entro DRONE_SENSOR_RANGE da un Drone viene rivelata per sempre.
 * Si applica dopo ogni azione, quindi vale sia se il Drone si avvicina sia se è il nemico ad avvicinarsi.
 */
function droneSensors(s: GameState): void {
  for (const d of s.units) {
    if (d.type !== 'drone') continue;
    const found = s.units.filter(
      (t) => t.owner !== d.owner && !t.revealed && distance(t.pos, d.pos) <= DRONE_SENSOR_RANGE,
    );
    if (found.length === 0) continue;
    found.forEach((t) => (t.revealed = true));
    s.log.push({
      round: s.round,
      player: d.owner,
      text: `Un Drone rileva ${found.length === 1 ? "un'unità nemica" : `${found.length} unità nemiche`}.`,
    });
  }
}

/** Tutte le azioni legali del giocatore di turno. */
export function getLegalActions(s: GameState): Action[] {
  if (s.phase !== 'play') return [];
  const out: Action[] = [];
  for (const u of s.units) {
    if (!canAct(s, u)) continue;
    const { moves, attacks } = moveTargets(s, u);
    for (const to of [...moves, ...attacks]) out.push({ kind: 'move', unitId: u.id, to });
    for (const target of shootTargets(s, u)) out.push({ kind: 'shoot', unitId: u.id, target });
  }
  out.push({ kind: 'endTurn' });
  return out;
}

// ---------------------------------------------------------------- combattimento

export interface CombatResult {
  attackerDies: boolean;
  defenderDies: boolean;
  revealAttacker: boolean;
}

export function resolveCombat(att: Unit, def: Unit): CombatResult {
  if (def.type === 'mine') {
    return att.type === 'hacker'
      ? { attackerDies: false, defenderDies: true, revealAttacker: true }
      : { attackerDies: true, defenderDies: false, revealAttacker: true };
  }
  if (def.type === 'hologram') return { attackerDies: false, defenderDies: true, revealAttacker: false };
  const a = UNIT_DEFS[att.type].strength ?? 0;
  const d = defenseStrength(def) ?? 0;
  return { attackerDies: a <= d, defenderDies: a >= d, revealAttacker: true };
}

function removeUnit(s: GameState, u: Unit): void {
  s.units = s.units.filter((x) => x.id !== u.id);
  s.fallen.push({ ...u, revealed: true });
  if (u.type === 'commander') {
    s.phase = 'over';
    s.winner = opponent(u.owner);
    s.winReason = `Il Comandante ${u.owner === 'blue' ? 'Blu' : 'Rosso'} è stato eliminato.`;
  }
}

// ---------------------------------------------------------------- applyAction

/** Funzione pura: restituisce un nuovo stato. Le azioni illegali lanciano un'eccezione. */
export function applyAction(prev: GameState, action: Action): GameState {
  const s: GameState = structuredClone(prev);
  if (s.phase !== 'play') throw new Error('La partita non è in corso.');

  switch (action.kind) {
    case 'move': {
      const u = getUnit(s, action.unitId);
      if (!canAct(s, u)) throw new Error('Questa unità non può agire.');
      const { moves, attacks } = moveTargets(s, u);
      const name = UNIT_DEFS[u.type].name;
      if (moves.some((c) => sameCoord(c, action.to))) {
        u.pos = action.to;
        log(s, `Un'unità si sposta.`);
      } else if (attacks.some((c) => sameCoord(c, action.to))) {
        const def = unitAt(s, action.to)!;
        const r = resolveCombat(u, def);
        def.revealed = true;
        if (r.revealAttacker) u.revealed = true;
        log(s, `${r.revealAttacker ? name : "Un'unità"} attacca ${UNIT_DEFS[def.type].name}: ${
          r.attackerDies && r.defenderDies ? 'distrutte entrambe' : r.attackerDies ? "l'attaccante cade" : 'il difensore cade'
        }.`);
        if (r.defenderDies) removeUnit(s, def);
        if (r.attackerDies) removeUnit(s, u);
        else if (r.defenderDies && !sameCoord(action.to, s.radios[u.owner])) u.pos = action.to;
      } else {
        throw new Error('Destinazione non valida.');
      }
      u.acted = true;
      break;
    }
    case 'shoot': {
      const u = getUnit(s, action.unitId);
      if (!canAct(s, u) || !shootTargets(s, u).some((c) => sameCoord(c, action.target)))
        throw new Error('Tiro non valido.');
      const t = unitAt(s, action.target)!;
      u.revealed = true;
      t.revealed = true;
      const ts = defenseStrength(t);
      const hit = ts !== null && RAILGUN_SHOT_STRENGTH > ts;
      log(s, `Il Railgun spara su ${UNIT_DEFS[t.type].name}: ${hit ? 'bersaglio distrutto' : 'nessun effetto'}.`);
      if (hit) removeUnit(s, t);
      u.acted = true;
      break;
    }
    case 'endTurn':
      startNextTurn(s);
      droneSensors(s);
      return s;
  }

  s.commandPoints -= 1;
  droneSensors(s);
  return s;
}

// ---------------------------------------------------------------- turni

function startNextTurn(s: GameState): void {
  const next: Player = opponent(s.current);
  if (next === 'blue') s.round += 1;
  // I fari ruotano a ogni turno, di entrambi i giocatori.
  s.beacons = { blue: nextBeacon(s.beacons.blue), red: nextBeacon(s.beacons.red) };
  s.current = next;
  s.commandPoints = COMMAND_POINTS;
  s.units.forEach((u) => (u.acted = false));

  // Uplink: un'unità sopravvissuta un turno intero sulla Radio nemica.
  const enemyRadio = s.radios[opponent(next)];
  const uplinker = s.units.find((u) => u.owner === next && sameCoord(u.pos, enemyRadio));
  if (uplinker) {
    s.phase = 'over';
    s.winner = next;
    s.winReason = 'Uplink completato: la Radio nemica è stata conquistata.';
    return;
  }
  if (s.round > MAX_ROUNDS) {
    s.phase = 'over';
    s.winner = 'draw';
    s.winReason = 'Tempo scaduto.';
    return;
  }
  if (getLegalActions(s).length === 1) {
    s.phase = 'over';
    s.winner = opponent(next);
    s.winReason = 'Nessuna azione possibile.';
  }
}
