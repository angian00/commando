import { useEffect } from 'react';
import type { Player, UnitType } from '../engine/types';
import { COMMAND_POINTS, COVER_BONUS, DRONE_SENSOR_RANGE, FIRST_TURN_POINTS, RAILGUN_SHOT_STRENGTH, UNIT_DEFS } from '../engine/units';
import { COLS, ROWS } from '../engine/map';
import { BEACON_RANGE, JAM_RANGE } from '../engine/beacon';
import { TokenDefs, UnitToken } from './UnitToken';
import { RadioMarker } from './RadioMarker';

/** Segnalino in piccolo, per illustrare le regole. */
export function MiniToken({ type, owner = 'blue', size = 44 }: { type: UnitType | null; owner?: Player; size?: number }) {
  return (
    <svg className="mini-token" viewBox="-40 -40 80 80" width={size} height={size}>
      <defs><TokenDefs /></defs>
      <UnitToken x={0} y={0} size={40} owner={owner} type={type} selected={false} acted={false} />
    </svg>
  );
}

export function MiniRadio({ owner = 'red', size = 44 }: { owner?: Player; size?: number }) {
  return (
    <svg className="mini-token" viewBox="-40 -40 80 80" width={size} height={size}>
      <defs><TokenDefs /></defs>
      <RadioMarker owner={owner} size={40} />
    </svg>
  );
}

function ExposedSample() {
  return (
    <svg className="mini-token" viewBox="-40 -40 80 80" width={44} height={44}>
      <defs><TokenDefs /></defs>
      <UnitToken x={0} y={0} size={40} owner="blue" type="trooper" selected={false} acted={false} exposed />
    </svg>
  );
}

const ORDER: UnitType[] = ['commander', 'titan', 'trooper', 'railgun', 'drone', 'hacker', 'mine', 'hologram'];

/** Regole complete, in un pannello sopra lo schermo. Esc o clic sul fondo per chiudere. */
export function RulesModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <article className="rules" onClick={(e) => e.stopPropagation()}>
        <button className="rules-close" onClick={onClose} aria-label="Chiudi">✕</button>
        <h1 className="stencil">Regole di ingaggio</h1>
        <p className="rules-intro">
          Anno 2087. Due squadre si contendono il settore. Il nemico vede <b>dove</b> sono le tue unità, ma non{' '}
          <b>cosa</b> sono. Tu giochi il <span className="tag blue">Blu</span>, il computer il{' '}
          <span className="tag red">Rosso</span>.
        </p>

        <section>
          <h2>1 · Obiettivo</h2>
          <div className="rules-row">
            <MiniToken type="commander" owner="red" />
            <p><b>Eliminazione</b>: distruggi il Comandante nemico.</p>
          </div>
          <div className="rules-row">
            <MiniRadio owner="red" />
            <p>
              <b>Uplink</b>: porta una tua unità sulla Radio nemica e tienila lì fino all'inizio del tuo turno
              successivo.
            </p>
          </div>
          <p className="note">Perdi anche se nel tuo turno non hai più nessuna azione possibile.</p>
        </section>

        <section>
          <h2>2 · Il turno</h2>
          <p>
            Ogni turno hai <b>{COMMAND_POINTS} Punti Comando</b> (il Blu, al primo turno, {FIRST_TURN_POINTS}). Ogni azione costa
            1 PC e <b>ogni unità agisce una sola volta</b> per turno. Poi premi <b>Fine turno</b>.
          </p>
          <ul>
            <li><b>Muovi / Attacca</b>: fino al movimento dell'unità, solo su caselle libere. Entrare in una casella nemica è un attacco.</li>
            <li><b>Tiro</b> (Railgun): colpisce a distanza 2–3, in linea retta e senza ostacoli, con forza {RAILGUN_SHOT_STRENGTH}.</li>
          </ul>
        </section>

        <section>
          <h2>3 · Coperte e rivelate</h2>
          <div className="rules-row">
            <MiniToken type={null} owner="red" />
            <MiniToken type="titan" owner="red" />
            <ExposedSample />
            <p>
              Le unità nemiche sono <b>coperte</b>. Diventano visibili per sempre quando combattono, sparano o arrivano
              a {DRONE_SENSOR_RANGE} caselle da un tuo Drone, e per il tempo in cui restano nella luce di un faro. Le tue unità
              che il nemico vede in quel momento hanno l'<b>occhio</b> rosso. Sulle unità nemiche coperte un'etichetta
              come <b>3?</b> dice quanti tipi restano possibili in base a come si sono mosse: passa il mouse per i dettagli.
            </p>
          </div>
        </section>

        <section>
          <h2>4 · Combattimento</h2>
          <ul>
            <li>Vince la <b>forza</b> più alta, e il perdente viene distrutto. Se vince l'attaccante, occupa la casella.</li>
            <li><b>Parità</b>: vengono distrutte entrambe le unità.</li>
            <li><b>Mina</b>: distrugge chi la attacca, tranne l'Hacker, che la disinnesca.</li>
            <li><b>Ologramma</b>: svanisce, e l'attaccante resta coperto.</li>
            <li><b>Rovine</b>: chi difende da dentro le Rovine ha <b>+{COVER_BONUS}</b> di forza, anche contro il Railgun.</li>
          </ul>
        </section>

        <section>
          <h2>5 · I fari delle basi</h2>
          <p>
            Ogni Radio ha un faro che illumina un cono di 60° fino a <b>{BEACON_RANGE} caselle</b> e rivela le unità
            <b> nemiche</b> che ci finiscono dentro, finché restano nella luce. A ogni turno i fari ruotano da soli:
            sinistra, centro, destra, centro… La rotazione è prevedibile: guarda da che parte va. Un{' '}
            <b>Hacker</b> nemico a {JAM_RANGE} caselle o meno dalla Radio spegne il faro.
          </p>
        </section>

        <section>
          <h2>6 · Terreno</h2>
          <ul>
            <li><b>Rocce</b>: non si attraversano e bloccano il tiro.</li>
            <li><b>Rovine</b>: si attraversano e danno <b>copertura</b> (+{COVER_BONUS} in difesa), ma bloccano il tiro.</li>
            <li>Tavoliere di {COLS} × {ROWS} caselle; ognuno schiera nelle 3 file più vicine a sé.</li>
          </ul>
        </section>

        <section>
          <h2>7 · Le unità</h2>
          <table className="units-table">
            <thead>
              <tr><th /><th>Unità</th><th>N.</th><th>Forza</th><th>Mov.</th><th>Abilità</th></tr>
            </thead>
            <tbody>
              {ORDER.map((t) => {
                const d = UNIT_DEFS[t];
                return (
                  <tr key={t}>
                    <td><MiniToken type={t} size={38} /></td>
                    <td><b>{d.name}</b></td>
                    <td>{d.count}</td>
                    <td>{d.strength ?? '—'}</td>
                    <td>{d.move}</td>
                    <td>{d.ability}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section>
          <h2>Comandi</h2>
          <p>
            Clicca una tua unità, poi una casella evidenziata: <span className="hl-sample move" /> movimento,{' '}
            <span className="hl-sample attack" /> attacco, <span className="hl-sample shoot" /> tiro. Passa il mouse su
            un'unità per vederne la scheda (o cosa se ne può dedurre), e sulle Rocce e le Rovine per ricordarne l'effetto.
          </p>
        </section>
      </article>
    </div>
  );
}
