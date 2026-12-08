import { useEffect, useState } from "react";
import socket from "../services/socket";
import "./GameLobby.css";

function GameLobby({ room, onLeave }) {
  const [players, setPlayers] = useState(room.players);

  useEffect(() => {
    function handleRoomUpdate(updatedRoom) {
      if (updatedRoom.code === room.code) {
        setPlayers(updatedRoom.players);
      }
    }

    socket.on("room-updated", handleRoomUpdate);

    return () => {
      socket.off("room-updated", handleRoomUpdate);
    };
  }, [room.code]);

  function leaveRoom() {
    socket.emit("leave-room", (response) => {
      if (response?.success) {
        onLeave();
      }
    });
  }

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

        <p className="lobby-message">
          Share the invite code with your friends.
        </p>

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
