// Regole: azioni legali, applicazione delle azioni, combattimento, Riflettore, vittoria.
import type { Action, Coord, GameState, Player, Unit } from './types';
import { opponent } from './types';
import { UNIT_DEFS, RAILGUN_SHOT_STRENGTH, COMMAND_POINTS, MAX_ROUNDS } from './units';
import { COLS, inBounds, terrainAt } from './map';
import { distance, neighbors, sameCoord, straightLineBetween } from './hex';

// ---------------------------------------------------------------- utilità

export const unitAt = (s: GameState, c: Coord): Unit | undefined =>
  s.units.find((u) => sameCoord(u.pos, c));

export const getUnit = (s: GameState, id: string): Unit => {
  const u = s.units.find((x) => x.id === id);
  if (!u) throw new Error(`Unità inesistente: ${id}`);
  return u;
};

export const isLit = (s: GameState, c: Coord): boolean => c.col === s.searchlight.col;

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

function scanCandidates(s: GameState, u: Unit): Unit[] {
  return neighbors(u.pos)
    .map((c) => unitAt(s, c))
    .filter((t): t is Unit => !!t && t.owner !== u.owner && !t.revealed);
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
    if (u.type === 'drone' && scanCandidates(s, u).length > 0) out.push({ kind: 'scan', unitId: u.id });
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
  const d = UNIT_DEFS[def.type].strength ?? 0;
  return { attackerDies: a <= d, defenderDies: a >= d, revealAttacker: true };
}

function removeUnit(s: GameState, u: Unit): void {
  s.units = s.units.filter((x) => x.id !== u.id);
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
        log(s, `Un'unità si sposta in ${action.to.col},${action.to.row}.`);
        if (u.type === 'hacker' && sameCoord(u.pos, s.radios[opponent(u.owner)])) {
          u.revealed = true;
          s.phase = 'over';
          s.winner = u.owner;
          s.winReason = "L'Hacker ha conquistato la Radio nemica.";
        }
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
      const ts = UNIT_DEFS[t.type].strength;
      const hit = ts !== null && RAILGUN_SHOT_STRENGTH > ts;
      log(s, `Il Railgun spara su ${UNIT_DEFS[t.type].name}: ${hit ? 'bersaglio distrutto' : 'nessun effetto'}.`);
      if (hit) removeUnit(s, t);
      u.acted = true;
      break;
    }
    case 'scan': {
      const u = getUnit(s, action.unitId);
      const found = scanCandidates(s, u);
      if (!canAct(s, u) || u.type !== 'drone' || found.length === 0) throw new Error('Scansione non valida.');
      found.forEach((t) => (t.revealed = true));
      log(s, `Un Drone esegue una scansione: ${found.length} unità rivelate.`);
      u.acted = true;
      break;
    }
    case 'endTurn':
      startNextTurn(s);
      return s;
  }

  s.commandPoints -= 1;
  return s;
}

// ---------------------------------------------------------------- turni

function advanceSearchlight(s: GameState): void {
  let col = s.searchlight.col + s.searchlight.dir;
  let dir = s.searchlight.dir;
  if (col < 0 || col >= COLS) {
    dir = (-dir) as 1 | -1;
    col = s.searchlight.col + dir;
  }
  s.searchlight = { col, dir };
}

export function nextSearchlightCol(s: GameState): number {
  const c = s.searchlight.col + s.searchlight.dir;
  return c < 0 || c >= COLS ? s.searchlight.col - s.searchlight.dir : c;
}

function startNextTurn(s: GameState): void {
  const next: Player = opponent(s.current);
  if (next === 'blue') {
    s.round += 1;
    advanceSearchlight(s);
  }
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
