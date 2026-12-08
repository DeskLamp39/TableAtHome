const rooms = new Map();

const MAX_PLAYERS = 4;
const ROOM_CODE_LENGTH = 6;
const ROOM_CODE_CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// Generate a unique room code.
function generateRoomCode() {
  let code;

  do {
    code = "";

    for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
      const randomIndex = Math.floor(
        Math.random() * ROOM_CODE_CHARACTERS.length,
      );

      code += ROOM_CODE_CHARACTERS[randomIndex];
    }
  } while (rooms.has(code));

  return code;
}

// Create a new game room.
function createRoom(socketId, playerName) {
  const code = generateRoomCode();

  const player = {
    id: socketId,
    name: playerName,
    seat: 1,
    isHost: true,
    life: 40,
    commanderDamage: {},
  };

  const room = {
    code,
    hostId: socketId,
    players: [player],
    createdAt: new Date().toISOString(),
  };

  rooms.set(code, room);

  return room;
}

// Add a player to an existing room.
function joinRoom(code, socketId, playerName) {
  const normalizedCode = code.trim().toUpperCase();
  const room = rooms.get(normalizedCode);

  if (!room) {
    return {
      success: false,
      message: "Room not found.",
    };
  }

  if (room.players.length >= MAX_PLAYERS) {
    return {
      success: false,
      message: "This room is full.",
    };
  }

  const existingPlayer = room.players.find(
    (player) => player.id === socketId,
  );

  if (existingPlayer) {
    return {
      success: true,
      room,
    };
  }

  const occupiedSeats = room.players.map((player) => player.seat);
  let availableSeat = 1;

  while (occupiedSeats.includes(availableSeat)) {
    availableSeat++;
  }

  const player = {
    id: socketId,
    name: playerName,
    seat: availableSeat,
    isHost: false,
    life: 40,
    commanderDamage: {},
  };

  room.players.push(player);

  return {
    success: true,
    room,
  };
}

// Find a room by its invite code.
function getRoom(code) {
  return rooms.get(code.trim().toUpperCase()) || null;
}

// Find the room containing a specific player.
function getRoomByPlayer(socketId) {
  for (const room of rooms.values()) {
    const player = room.players.find((player) => player.id === socketId);

    if (player) {
      return room;
    }
  }

  return null;
}

// Remove a player from a room.
function leaveRoom(socketId) {
  const room = getRoomByPlayer(socketId);

  if (!room) {
    return null;
  }

  room.players = room.players.filter((player) => player.id !== socketId);

  // Delete empty rooms.
  if (room.players.length === 0) {
    rooms.delete(room.code);
    return {
      code: room.code,
      deleted: true,
      players: [],
    };
  }

  // Transfer host privileges if the host leaves.
  if (room.hostId === socketId) {
    const newHost = room.players[0];

    room.hostId = newHost.id;
    newHost.isHost = true;
  }

  return room;
}

// Export room management functions.
module.exports = {
  createRoom,
  joinRoom,
  getRoom,
  getRoomByPlayer,
  leaveRoom,
};
