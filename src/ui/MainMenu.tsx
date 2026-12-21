export function MainMenu({ onStart }: { onStart: () => void }) {
  return (
    <div className="menu">
      <div className="menu-card">
        <h1 className="logo">COMMANDO</h1>
        <p className="tagline">Anno 2087. Il nemico vede dove sei, non cosa sei.</p>
        <button className="btn primary" onClick={onStart}>▶ Nuova partita contro l'AI</button>
        {/* TODO: regole e tutorial in-app */}
        <button className="btn" disabled>? Regole (2 minuti)</button>
      </div>
    </div>
  );
}
