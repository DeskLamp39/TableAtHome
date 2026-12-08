const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
require("dotenv").config();

const {
  createRoom,
  joinRoom,
  getRoomByPlayer,
  leaveRoom,
} = require("./rooms/roomManager");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to TableAtHome!",
    status: "Backend is running",
  });
});

function validatePlayerName(name) {
  if (typeof name !== "string") {
    return null;
  }

  const trimmedName = name.trim();

  if (trimmedName.length < 1 || trimmedName.length > 20) {
    return null;
  }

  return trimmedName;
}

function broadcastRoomUpdate(room) {
  io.to(room.code).emit("room-updated", {
    code: room.code,
    players: room.players,
    hostId: room.hostId,
    createdAt: room.createdAt,
  });
}

io.on("connection", (socket) => {
  console.log(`Player connected: ${socket.id}`);

  socket.on("create-room", (data = {}, callback) => {
    const playerName = validatePlayerName(data.playerName);

    if (!playerName) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "Enter a name between 1 and 20 characters.",
        });
      }
      return;
    }

    if (getRoomByPlayer(socket.id)) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "You are already in a game room.",
        });
      }
      return;
    }

    const room = createRoom(socket.id, playerName);
    socket.join(room.code);
    broadcastRoomUpdate(room);

    if (typeof callback === "function") {
      callback({
        success: true,
        room: {
          code: room.code,
          players: room.players,
          hostId: room.hostId,
          createdAt: room.createdAt,
        },
      });
    }

    console.log(`${playerName} created room ${room.code}`);
  });

  socket.on("join-room", (data = {}, callback) => {
    const playerName = validatePlayerName(data.playerName);
    const code = typeof data.code === "string" ? data.code : "";

    if (!playerName) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "Enter a name between 1 and 20 characters.",
        });
      }
      return;
    }

    if (getRoomByPlayer(socket.id)) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "You are already in a game room.",
        });
      }
      return;
    }

    if (!code.trim()) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "Enter a room invite code.",
        });
      }
      return;
    }

    const result = joinRoom(code, socket.id, playerName);

    if (!result.success) {
      if (typeof callback === "function") {
        callback(result);
      }
      return;
    }

    const room = result.room;
    socket.join(room.code);
    broadcastRoomUpdate(room);

    if (typeof callback === "function") {
      callback({
        success: true,
        room: {
          code: room.code,
          players: room.players,
          hostId: room.hostId,
          createdAt: room.createdAt,
        },
      });
    }

    console.log(`${playerName} joined room ${room.code}`);
  });

  // Start the game (host only).
  socket.on("start-game", (callback) => {
    const room = getRoomByPlayer(socket.id);

    if (!room) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "You are not in a game room.",
        });
      }
      return;
    }

    if (room.hostId !== socket.id) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "Only the host can start the game.",
        });
      }
      return;
    }

    if (room.players.length !== 4) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "Four players are required to start.",
        });
      }
      return;
    }

    room.gameStarted = true;

    io.to(room.code).emit("game-started", {
      code: room.code,
      players: room.players,
    });

    if (typeof callback === "function") {
      callback({ success: true });
    }

    console.log(`Game started in room ${room.code}`);
  });

  // Change a player's life total.
  socket.on("change-life", (data = {}, callback) => {
    const room = getRoomByPlayer(socket.id);

    if (!room) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "You are not in a game room.",
        });
      }
      return;
    }

    if (!room.gameStarted) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "The game has not started.",
        });
      }
      return;
    }

    const player = room.players.find((item) => item.id === socket.id);

    if (!player) {
      return;
    }

    if (
      typeof data.amount !== "number" ||
      !Number.isInteger(data.amount) ||
      data.amount < -1000 ||
      data.amount > 1000
    ) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "Invalid life total change.",
        });
      }
      return;
    }

    player.life += data.amount;

    io.to(room.code).emit("life-updated", {
      playerId: player.id,
      life: player.life,
    });

    if (typeof callback === "function") {
      callback({
        success: true,
        life: player.life,
      });
    }
  });

  // Reset a player's life total.
  socket.on("reset-life", (callback) => {
    const room = getRoomByPlayer(socket.id);

    if (!room || !room.gameStarted) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "No active game found.",
        });
      }
      return;
    }

    const player = room.players.find((item) => item.id === socket.id);

    if (!player) {
      return;
    }

    player.life = 40;

    io.to(room.code).emit("life-updated", {
      playerId: player.id,
      life: player.life,
    });

    if (typeof callback === "function") {
      callback({
        success: true,
        life: player.life,
      });
    }
  });

  // Change commander damage received from an opponent.
  socket.on("change-commander-damage", (data = {}, callback) => {
    const room = getRoomByPlayer(socket.id);

    if (!room || !room.gameStarted) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "No active game found.",
        });
      }
      return;
    }

    const receivingPlayer = room.players.find(
      (player) => player.id === socket.id,
    );

    const attackingPlayer = room.players.find(
      (player) => player.id === data.attackingPlayerId,
    );

    if (
      !receivingPlayer ||
      !attackingPlayer ||
      attackingPlayer.id === receivingPlayer.id
    ) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "Invalid attacking player.",
        });
      }
      return;
    }

    if (
      typeof data.amount !== "number" ||
      !Number.isInteger(data.amount) ||
      data.amount < -1000 ||
      data.amount > 1000
    ) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "Invalid damage amount.",
        });
      }
      return;
    }

    const currentDamage =
      receivingPlayer.commanderDamage[attackingPlayer.id] || 0;
    const newDamage = Math.max(0, currentDamage + data.amount);

    receivingPlayer.commanderDamage[attackingPlayer.id] = newDamage;

    io.to(room.code).emit("commander-damage-updated", {
      receivingPlayerId: receivingPlayer.id,
      attackingPlayerId: attackingPlayer.id,
      damage: newDamage,
    });

    if (typeof callback === "function") {
      callback({
        success: true,
        damage: newDamage,
      });
    }
  });

  socket.on("leave-room", (callback) => {
    const room = leaveRoom(socket.id);

    if (!room) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "You are not currently in a room.",
        });
      }
      return;
    }

    socket.leave(room.code);

    if (!room.deleted) {
      broadcastRoomUpdate(room);
    }

    if (typeof callback === "function") {
      callback({
        success: true,
        message: "You left the room.",
      });
    }

    console.log(`Player ${socket.id} left room ${room.code}`);
  });

  socket.on("disconnect", () => {
    const room = leaveRoom(socket.id);

    if (room && !room.deleted) {
      broadcastRoomUpdate(room);
    }

    console.log(`Player disconnected: ${socket.id}`);
  });
});

server.listen(PORT, () => {
  console.log(`TableAtHome server running on port ${PORT}`);
});
