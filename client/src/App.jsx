import { useEffect, useState } from "react";
import socket from "./services/socket";
import "./App.css";

function App() {
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");

  useEffect(() => {
    socket.on("connect", () => {
      setConnectionStatus("Connected to TableAtHome server");
    });

    socket.on("disconnect", () => {
      setConnectionStatus("Disconnected from server");
    });

    socket.on("connect_error", (error) => {
      console.error("Connection error:", error.message);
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

  return (
    <main className="app">
      <h1>TableAtHome</h1>
      <p>Your digital Commander tabletop.</p>
      <div className="connection-status" role="status" aria-live="polite">
        <span>Status:</span>
        <strong>{connectionStatus}</strong>
      </div>
    </main>
  );
}

export default App;
