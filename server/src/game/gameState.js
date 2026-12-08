function createPlayerGameState(playerId) {
  return {
    playerId,
    library: [],
    hand: [],
    battlefield: [],
    graveyard: [],
    exile: [],
    commandZone: [],
    life: 40,
    commanderDamage: {},
  };
}

function createRoomGameState(players) {
  const playerStates = {};

  players.forEach((player) => {
    playerStates[player.id] = createPlayerGameState(player.id);
  });

  return playerStates;
}

function getPlayerGameState(gameState, playerId) {
  return gameState[playerId] || null;
}

module.exports = {
  createPlayerGameState,
  createRoomGameState,
  getPlayerGameState,
};
