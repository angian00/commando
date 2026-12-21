import { describe, expect, it } from 'vitest';
import { createGame } from './setup';
import { applyAction, getLegalActions, resolveCombat } from './rules';
import { chooseAiAction } from '../ai/aiPlayer';
import { mulberry32 } from './rng';
import type { Unit } from './types';
import { distance, neighbors } from './hex';

const unit = (type: Unit['type'], owner: Unit['owner'] = 'blue'): Unit => ({
  id: type, owner, type, pos: { col: 0, row: 0 }, revealed: false, acted: false,
});

describe('hex', () => {
  it('i vicini sono a distanza 1', () => {
    for (const n of neighbors({ col: 4, row: 5 })) expect(distance({ col: 4, row: 5 }, n)).toBe(1);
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
  it("l'Ologramma svanisce senza rivelare l'attaccante", () => {
    expect(resolveCombat(unit('drone'), unit('hologram', 'red'))).toEqual({ attackerDies: false, defenderDies: true, revealAttacker: false });
  });
});

describe('partita', () => {
  it('stato iniziale: 12 unità per lato, Blu inizia con 2 PC', () => {
    const s = createGame(42);
    expect(s.units.filter((u) => u.owner === 'blue')).toHaveLength(12);
    expect(s.units.filter((u) => u.owner === 'red')).toHaveLength(12);
    expect(s.commandPoints).toBe(2);
  });

  it('le partite AI contro AI terminano sempre', () => {
    for (let seed = 1; seed <= 50; seed++) {
      let s = createGame(seed);
      const rnd = mulberry32(seed);
      let guard = 0;
      while (s.phase === 'play' && guard++ < 5000) {
        s = applyAction(s, s.commandPoints > 0 ? chooseAiAction(s, rnd) : { kind: 'endTurn' });
      }
      expect(s.phase).toBe('over');
      expect(getLegalActions(s)).toHaveLength(0);
    }
  });
});
