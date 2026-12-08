import { useEffect, useState } from "react";
import socket from "../services/socket";
import "./GameLobby.css";

function GameLobby({ room, onLeave, onStartGame }) {
  const [players, setPlayers] = useState(room.players);
  const [error, setError] = useState("");

  useEffect(() => {
    function handleRoomUpdate(updatedRoom) {
      if (updatedRoom.code === room.code) {
        setPlayers(updatedRoom.players);
      }
    }

    function handleGameStarted(gameData) {
      if (gameData.code === room.code) {
        onStartGame(gameData);
      }
    }

    socket.on("room-updated", handleRoomUpdate);
    socket.on("game-started", handleGameStarted);

    return () => {
      socket.off("room-updated", handleRoomUpdate);
      socket.off("game-started", handleGameStarted);
    };
  }, [room.code, onStartGame]);

  function leaveRoom() {
    socket.emit("leave-room", (response) => {
      if (response.success) {
        onLeave();
      } else {
        setError(response.message);
      }
    });
  }

  function startGame() {
    setError("");

    socket.emit("start-game", (response) => {
      if (!response.success) {
        setError(response.message);
      }
    });
  }

  const isHost = players.some(
    (player) => player.id === socket.id && player.isHost,
  );

  return (
    <main className="lobby-page">
      <header className="top-bar">
        <a className="brand" href="/">
          <span className="brand-icon">T</span>
          <span>TableAtHome</span>
        </a>
      </header>

      <section className="lobby-content">
        <p className="eyebrow">GAME LOBBY</p>
        <h1>Waiting for players</h1>

        <div className="invite-code">
          <p>ROOM INVITE CODE</p>
          <strong>{room.code}</strong>

          <button
            className="copy-code-button"
            onClick={() => navigator.clipboard.writeText(room.code)}
          >
            Copy Invite Code
          </button>
        </div>

        <h2>Players ({players.length}/4)</h2>

        <div className="player-list">
          {[1, 2, 3, 4].map((seat) => {
            const player = players.find((item) => item.seat === seat);

            return (
              <div className="player-slot" key={seat}>
                <span className="seat-number">{seat}</span>

                {player ? (
                  <div className="player-info">
                    <strong>{player.name}</strong>
                    {player.isHost && (
                      <span className="host-label">HOST</span>
                    )}
                  </div>
                ) : (
                  <span className="empty-seat">Waiting for player...</span>
                )}
              </div>
            );
          })}
        </div>

        {error && <p className="error-message">{error}</p>}

        <p className="lobby-message">Share the invite code with your friends.</p>

        {isHost && (
          <button
            className="primary-button start-game-button"
            onClick={startGame}
            disabled={players.length !== 4}
          >
            {players.length === 4
              ? "Start Game"
              : `Waiting for ${4 - players.length} more player(s)`}
          </button>
        )}

        {!isHost && (
          <p className="lobby-message">Waiting for the host to start the game.</p>
        )}

        <button
          className="secondary-button leave-button"
          onClick={leaveRoom}
        >
          Leave Game
        </button>
      </section>
    </main>
  );
}

export default GameLobby;
