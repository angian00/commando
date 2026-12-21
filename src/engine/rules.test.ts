import { describe, expect, it } from 'vitest';
import { createGame } from './setup';
import { applyAction, defenseStrength, getLegalActions, resolveCombat } from './rules';
import { AiBrain, randomAction } from '../ai/brain';
import { mulberry32 } from './rng';
import type { Unit } from './types';
import { distance, neighbors, sameCoord } from './hex';
import { Intel } from '../ai/intel';
import { BEACON_RANGE, inBeam, isJammed, nextBeacon, revealedByBeacon } from './beacon';
import { visibleType } from './view';
import { soundsFor } from '../ui/sound';

const unit = (type: Unit['type'], owner: Unit['owner'] = 'blue'): Unit => ({
  id: type, owner, type, pos: { col: 0, row: 0 }, revealed: false, acted: false,
});

describe('hex', () => {
  it('i vicini sono a distanza 1', () => {
    for (const n of neighbors({ col: 4, row: 5 })) expect(distance({ col: 4, row: 5 }, n)).toBe(1);
  });
});

describe('fari', () => {
  const radio = { col: 7, row: 9 };
  it('il settore centrale illumina dritto davanti alla base, fino alla portata', () => {
    expect(inBeam(radio, 'blue', 0, { col: 7, row: 7 })).toBe(true);
    expect(inBeam(radio, 'blue', 0, { col: 7, row: 9 - BEACON_RANGE })).toBe(true);
    expect(inBeam(radio, 'blue', 0, { col: 7, row: 9 - BEACON_RANGE - 1 })).toBe(false);
  });
  it('i settori laterali illuminano di lato e non al centro', () => {
    expect(inBeam(radio, 'blue', -1, { col: 5, row: 9 })).toBe(true);
    expect(inBeam(radio, 'blue', 1, { col: 9, row: 9 })).toBe(true);
    expect(inBeam(radio, 'blue', -1, { col: 7, row: 7 })).toBe(false);
  });
  it('la Radio stessa non è illuminata', () => {
    expect(inBeam(radio, 'blue', 0, radio)).toBe(false);
  });
  it('la rotazione rimbalza tra sinistra e destra', () => {
    const seq = [{ sector: -1, dir: 1 } as const];
    for (let i = 0; i < 4; i++) seq.push(nextBeacon(seq[seq.length - 1]) as never);
    expect(seq.map((b) => b.sector)).toEqual([-1, 0, 1, 0, -1]);
  });
});

describe('luce e disturbo', () => {
  // Stato minimo: faro rosso puntato dritto verso il campo blu.
  const base = () => {
    const s = createGame(3);
    s.beacons = { blue: { sector: 0, dir: 1 }, red: { sector: 0, dir: 1 } };
    const r = s.radios.red;
    const lit = { col: r.col, row: r.row + 2 };
    s.units = s.units.filter((u) => u.pos.row >= 7 || u.owner === 'red');
    s.units = s.units.filter((u) => !(u.pos.col === lit.col && u.pos.row === lit.row));
    return { s, lit };
  };
  it('il faro rivela le unità nemiche ma non le proprie', () => {
    const { s, lit } = base();
    const blue = s.units.find((u) => u.owner === 'blue' && u.type === 'trooper')!;
    blue.pos = lit;
    expect(revealedByBeacon(s, blue)).toBe(true);
    expect(visibleType(s, blue, 'red')).toBe('trooper');
    const red = s.units.find((u) => u.owner === 'red' && u.type === 'trooper')!;
    blue.pos = { col: 0, row: 9 };
    red.pos = lit;
    expect(revealedByBeacon(s, red)).toBe(false);
  });
  it("l'Hacker vicino alla Radio nemica spegne il faro", () => {
    const { s, lit } = base();
    const hacker = s.units.find((u) => u.owner === 'blue' && u.type === 'hacker')!;
    const trooper = s.units.find((u) => u.owner === 'blue' && u.type === 'trooper')!;
    trooper.pos = lit;
    expect(isJammed(s, 'red')).toBe(false);
    hacker.pos = { col: s.radios.red.col + 1, row: s.radios.red.row + 1 };
    expect(isJammed(s, 'red')).toBe(true);
    expect(revealedByBeacon(s, trooper)).toBe(false);
  });
});

describe('sensori del Drone', () => {
  it('rivelano un nemico che arriva a 2 caselle dal Drone', () => {
    let s = createGame(5);
    const drone = s.units.find((u) => u.owner === 'blue' && u.type === 'drone')!;
    const enemy = s.units.find((u) => u.owner === 'red' && u.type === 'trooper')!;
    // Mette il nemico a 3 caselle dal Drone, poi avvicina il Drone di una casella.
    drone.pos = { col: 7, row: 6 };
    enemy.pos = { col: 7, row: 3 };
    s.units = s.units.filter((u) => u === drone || u === enemy || u.type === 'commander');
    expect(enemy.revealed).toBe(false);
    s = applyAction(s, { kind: 'move', unitId: drone.id, to: { col: 7, row: 5 } });
    expect(s.units.find((u) => u.id === enemy.id)!.revealed).toBe(true);
  });
});

describe('combattimento', () => {
  it('il più forte vince', () => {
    expect(resolveCombat(unit('titan'), unit('trooper', 'red'))).toMatchObject({ attackerDies: false, defenderDies: true });
  });
  it('parità: distrutte entrambe', () => {
    expect(resolveCombat(unit('trooper'), unit('trooper', 'red'))).toMatchObject({ attackerDies: true, defenderDies: true });
  });
  it("la Mina distrugge tutti tranne l'Hacker", () => {
    expect(resolveCombat(unit('titan'), unit('mine', 'red')).attackerDies).toBe(true);
    expect(resolveCombat(unit('hacker'), unit('mine', 'red')).defenderDies).toBe(true);
  });
  it('le Rovine danno +1 a chi difende', () => {
    const inRuins = { ...unit('trooper', 'red'), pos: { col: 7, row: 4 } }; // 7,4 sono Rovine
    expect(resolveCombat(unit('trooper'), inRuins)).toMatchObject({ attackerDies: true, defenderDies: false });
    expect(defenseStrength(inRuins)).toBe(5);
    expect(defenseStrength(unit('trooper', 'red'))).toBe(4);
  });
  it("l'Ologramma svanisce senza rivelare l'attaccante", () => {
    expect(resolveCombat(unit('drone'), unit('hologram', 'red'))).toEqual({ attackerDies: false, defenderDies: true, revealAttacker: false });
  });
});

describe('partita', () => {
  it('stato iniziale: 12 unità per lato, Blu inizia con 1 PC e lo schieramento è ragionato', () => {
    const s = createGame(42);
    expect(s.units.filter((u) => u.owner === 'blue')).toHaveLength(12);
    expect(s.units.filter((u) => u.owner === 'red')).toHaveLength(12);
    expect(s.commandPoints).toBe(1);
    for (const p of ['blue', 'red'] as const) {
      const mines = s.units.filter((u) => u.owner === p && u.type === 'mine');
      expect(mines.every((m) => distance(m.pos, s.radios[p]) === 1)).toBe(true);
      const cmd = s.units.find((u) => u.owner === p && u.type === 'commander')!;
      expect(distance(cmd.pos, s.radios[p])).toBeGreaterThanOrEqual(4);
    }
  });

  it('le partite casuali terminano sempre', () => {
    for (let seed = 1; seed <= 50; seed++) {
      let s = createGame(seed);
      const rnd = mulberry32(seed);
      let guard = 0;
      while (s.phase === 'play' && guard++ < 5000) {
        s = applyAction(s, s.commandPoints > 0 ? randomAction(s, rnd) : { kind: 'endTurn' });
      }
      expect(s.phase).toBe('over');
      expect(getLegalActions(s)).toHaveLength(0);
    }
  });

  it("l'AI batte nettamente un avversario casuale", () => {
    let wins = 0;
    const N = 40;
    for (let seed = 1; seed <= N; seed++) {
      let s = createGame(seed);
      const rnd = mulberry32(seed);
      const ai = new AiBrain('red', rnd);
      let guard = 0;
      while (s.phase === 'play' && guard++ < 5000) {
        ai.observe(s);
        const a = s.commandPoints === 0 ? { kind: 'endTurn' as const } : s.current === 'red' ? ai.choose(s) : randomAction(s, rnd);
        s = applyAction(s, a);
      }
      if (s.winner === 'red') wins++;
    }
    console.log(`AI contro casuale: ${wins}/${N} vittorie`);
    expect(wins / N).toBeGreaterThanOrEqual(0.8);
  });
});

describe('effetti sonori', () => {
  it('spostamento semplice: un solo suono di mossa', () => {
    const s = createGame(3);
    const a = getLegalActions(s).find(
      (x) => x.kind === 'move' && !s.units.some((u) => u.pos.col === x.to.col && u.pos.row === x.to.row),
    )!;
    const next = applyAction(s, a);
    expect(soundsFor(s, next, a, 'blue')[0]).toBe('move');
  });
  it('fine partita: solo vittoria o sconfitta', () => {
    const s = createGame(3);
    const over = { ...s, phase: 'over' as const, winner: 'blue' as const };
    expect(soundsFor(s, over, { kind: 'endTurn' }, 'blue')).toEqual(['victory']);
    expect(soundsFor(s, over, { kind: 'endTurn' }, 'red')).toEqual(['defeat']);
  });
});

describe('deduzioni (Intel)', () => {
  it('un passo di 3 caselle rivela un Drone', () => {
    let s = createGame(5);
    const intel = new Intel('red');
    intel.observe(s);
    const drone = s.units.find((u) => u.owner === 'blue' && u.type === 'drone')!;
    const to = getLegalActions(s).find(
      (a) => a.kind === 'move' && a.unitId === drone.id && distance(a.to, drone.pos) === 3 && !s.units.some((u) => sameCoord(u.pos, a.to)),
    );
    if (!to) return; // schieramento senza spazio: niente da verificare
    s = applyAction(s, to);
    intel.observe(s);
    expect([...intel.distribution(s, drone.id).keys()]).toEqual(['drone']);
  });
});
