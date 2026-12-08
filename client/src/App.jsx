import { useCallback, useEffect, useState } from "react";
import socket from "./services/socket";
import GameLobby from "./components/GameLobby";
import Battlefield from "./components/Battlefield";
import "./App.css";

function App() {
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [playerName, setPlayerName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [room, setRoom] = useState(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [gamePlayers, setGamePlayers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    socket.on("connect", () => {
      setConnectionStatus("Online");
    });

    socket.on("disconnect", () => {
      setConnectionStatus("Offline");
      setRoom(null);
      setGameStarted(false);
      setGamePlayers([]);
      setError("Disconnected from the server.");
    });

    socket.on("connect_error", (err) => {
      console.error("Connection error:", err.message);
      setConnectionStatus("Connection failed");
    });

    socket.connect();

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("connect_error");
      socket.disconnect();
    };
  }, []);

  const handleStartGame = useCallback((gameData) => {
    setGamePlayers(gameData.players);
    setGameStarted(true);
  }, []);

  function createGame() {
    setError("");

    if (!playerName.trim()) {
      setError("Please enter your player name.");
      return;
    }

    if (!socket.connected) {
      setError("Not connected to the server.");
      return;
    }

    socket.emit("create-room", { playerName }, (response) => {
      if (response.success) {
        setRoom(response.room);
      } else {
        setError(response.message);
      }
    });
  }

  function joinGame() {
    setError("");

    if (!playerName.trim()) {
      setError("Please enter your player name.");
      return;
    }

    if (!roomCode.trim()) {
      setError("Please enter a room invite code.");
      return;
    }

    if (!socket.connected) {
      setError("Not connected to the server.");
      return;
    }

    socket.emit(
      "join-room",
      { playerName, code: roomCode },
      (response) => {
        if (response.success) {
          setRoom(response.room);
        } else {
          setError(response.message);
        }
      },
    );
  }

  if (gameStarted) {
    return (
      <Battlefield players={gamePlayers} currentPlayerId={socket.id} />
    );
  }

  if (room) {
    return (
      <GameLobby
        room={room}
        onLeave={() => {
          setRoom(null);
          setGameStarted(false);
          setGamePlayers([]);
        }}
        onStartGame={handleStartGame}
      />
    );
  }

  return (
    <main className="home-page">
      <header className="top-bar">
        <a className="brand" href="/">
          <span className="brand-icon">T</span>
          <span>TableAtHome</span>
        </a>

        <div className="server-status">
          <span
            className={`status-dot ${connectionStatus === "Online" ? "online" : ""}`}
          ></span>
          Server: {connectionStatus}
        </div>
      </header>

      <section className="hero">
        <p className="eyebrow">YOUR TABLE. YOUR GAME.</p>
        <h1>
          Gather your party.
          <br />
          <span>Play your game.</span>
        </h1>
        <p className="hero-description">
          Your digital Commander tabletop. Bring your decks, invite your
          friends, and play together from anywhere.
        </p>
      </section>

      <section className="player-entry">
        <label htmlFor="playerName">Your Player Name</label>
        <input
          id="playerName"
          type="text"
          maxLength={20}
          placeholder="Enter your name"
          value={playerName}
          onChange={(event) => setPlayerName(event.target.value)}
        />
      </section>

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      <section className="main-actions">
        <article className="action-card create-card">
          <div className="card-icon">+</div>
          <p className="card-label">START A GAME</p>
          <h2>Create a Game</h2>
          <p className="card-description">
            Start a new Commander table and invite up to three other players.
          </p>
          <button className="primary-button" onClick={createGame}>
            Create Game
          </button>
        </article>

        <article className="action-card join-card">
          <div className="card-icon">↗</div>
          <p className="card-label">JOIN YOUR FRIENDS</p>
          <h2>Join a Game</h2>
          <p className="card-description">
            Have an invite code? Join an existing table and take your seat.
          </p>
          <input
            className="room-code-input"
            type="text"
            maxLength={6}
            aria-label="Room invite code"
            placeholder="Enter invite code"
            value={roomCode}
            onChange={(event) => setRoomCode(event.target.value.toUpperCase())}
          />
          <button className="secondary-button" onClick={joinGame}>
            Join Game
          </button>
        </article>
      </section>

      <section className="deck-section">
        <div>
          <p className="card-label">YOUR COLLECTION</p>
          <h2>Manage your decks</h2>
          <p>
            Import a deck or build one from scratch. Your next game starts
            here.
          </p>
        </div>

        <button className="deck-button" disabled>
          Deck Builder
          <span>Coming soon</span>
        </button>
      </section>

      <footer className="footer">
        <span>TableAtHome</span>
        <span>A place at the table for everyone.</span>
      </footer>
    </main>
  );
}

export default App;
