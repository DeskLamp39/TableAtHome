import "./Battlefield.css";

function Battlefield({ players, currentPlayerId }) {
  const opponents = players.filter((player) => player.id !== currentPlayerId);
  const currentPlayer = players.find(
    (player) => player.id === currentPlayerId,
  );

  function PlayerPanel({ player, isCurrentPlayer = false }) {
    return (
      <section
        className={`player-panel ${isCurrentPlayer ? "current-player" : ""}`}
      >
        <div className="player-header">
          <div>
            <span className="player-seat">SEAT {player.seat}</span>
            <h2>{player.name}</h2>
          </div>

          {player.isHost && <span className="battlefield-host">HOST</span>}
        </div>

        <div className="life-total">
          <span aria-hidden="true">❤️</span>
          <strong>40</strong>
          <span className="life-label">LIFE</span>
        </div>

        <div className="player-zones">
          <div className="zone-placeholder">
            <span>Library</span>
            <strong>60</strong>
          </div>

          <div className="zone-placeholder">
            <span>Graveyard</span>
            <strong>0</strong>
          </div>

          <div className="zone-placeholder">
            <span>Exile</span>
            <strong>0</strong>
          </div>

          <div className="zone-placeholder">
            <span>Command Zone</span>
            <strong>0</strong>
          </div>
        </div>
      </section>
    );
  }

  return (
    <main className="battlefield-page">
      <header className="battlefield-header">
        <div className="brand">
          <span className="brand-icon">T</span>
          <span>TableAtHome</span>
        </div>

        <span className="game-label">COMMANDER TABLE</span>
      </header>

      <section className="opponents-area">
        {opponents.map((player) => (
          <PlayerPanel key={player.id} player={player} />
        ))}
      </section>

      <section className="main-battlefield">
        <div className="battlefield-title">OPPONENTS&apos; VIEW / SHARED TABLE</div>

        <div className="battlefield-card-area">
          <p>Your battlefield</p>
          <span>Cards you play will appear here.</span>
        </div>
      </section>

      {currentPlayer && (
        <section className="your-player-area">
          <PlayerPanel player={currentPlayer} isCurrentPlayer />

          <div className="your-hand">
            <div className="hand-header">
              <h2>Your Hand</h2>
              <span>0 cards</span>
            </div>

            <div className="hand-placeholder">
              Your drawn cards will appear here.
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

export default Battlefield;
