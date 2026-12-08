import { useEffect, useState } from "react";
import socket from "../services/socket";
import "./Battlefield.css";

function Battlefield({ players, currentPlayerId }) {
  const [playerLives, setPlayerLives] = useState(() =>
    Object.fromEntries(players.map((player) => [player.id, player.life ?? 40])),
  );

  useEffect(() => {
    function handleLifeUpdate(data) {
      setPlayerLives((currentLives) => ({
        ...currentLives,
        [data.playerId]: data.life,
      }));
    }

    socket.on("life-updated", handleLifeUpdate);

    return () => {
      socket.off("life-updated", handleLifeUpdate);
    };
  }, []);

  function changeLife(amount) {
    socket.emit("change-life", { amount }, (response) => {
      if (!response?.success) {
        console.error(response?.message ?? "Could not change life total.");
      }
    });
  }

  function resetLife() {
    socket.emit("reset-life", (response) => {
      if (!response?.success) {
        console.error(response?.message ?? "Could not reset life total.");
      }
    });
  }

  const opponents = players.filter((player) => player.id !== currentPlayerId);
  const currentPlayer = players.find(
    (player) => player.id === currentPlayerId,
  );

  function PlayerPanel({ player, isCurrentPlayer = false }) {
    const life = playerLives[player.id] ?? player.life ?? 40;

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
          <strong>{life}</strong>
          <span className="life-label">LIFE</span>
        </div>

        {isCurrentPlayer && (
          <div className="life-controls">
            <button aria-label="Decrease life by 1" onClick={() => changeLife(-1)}>
              −
            </button>
            <button aria-label="Increase life by 1" onClick={() => changeLife(1)}>
              +
            </button>
            <button className="reset-life-button" onClick={resetLife}>
              Reset to 40
            </button>
          </div>
        )}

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
