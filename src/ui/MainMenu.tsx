import type { UnitType } from '../engine/types';
import { MiniRadio, MiniToken } from './Rules';

const PARADE: UnitType[] = ['drone', 'trooper', 'commander', 'titan', 'railgun', 'hacker'];

export function MainMenu({ onStart, onRules }: { onStart: () => void; onRules: () => void }) {
  return (
    <div className="menu">
      <div className="menu-card">
        <p className="classified">Operazione · Settore 2087 · Riservato</p>
        <h1 className="logo stencil">COMMANDO</h1>
        <p className="tagline">Il nemico vede dove sei, non cosa sei.</p>

        <div className="parade">
          {PARADE.map((t) => <MiniToken key={t} type={t} size={62} />)}
          <span className="vs">VS</span>
          <MiniToken type={null} owner="red" size={62} />
          <MiniToken type={null} owner="red" size={62} />
          <MiniRadio owner="red" size={62} />
        </div>

        <ul className="briefing">
          <li><b>Obiettivo</b>: elimina il Comandante nemico o conquista la sua Radio.</li>
          <li><b>3 Punti Comando</b> per turno: ogni unità muove, attacca o usa la sua abilità.</li>
          <li><b>Unità coperte</b>: le scopri combattendo, coi sensori dei Droni o nella luce dei fari. Da come si muovono puoi dedurre cosa sono.</li>
          <li><b>Rovine</b>: chi vi difende ha +1 di forza. Le Rocce non si attraversano.</li>
          <li><b>I fari delle basi</b> ruotano a ogni turno e illuminano fino a 4 caselle: avvicinarsi alla Radio nemica ha un prezzo.</li>
        </ul>

        <div className="menu-actions">
          <button className="btn primary" onClick={onStart}>▶ Nuova partita contro l'AI</button>
          <button className="btn" onClick={onRules}>Regole complete</button>
        </div>
      </div>
    </div>
  );
}
