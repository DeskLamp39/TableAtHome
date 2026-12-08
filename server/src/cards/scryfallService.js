const SCRYFALL_COLLECTION_URL = "https://api.scryfall.com/cards/collection";

const MAX_IDENTIFIERS_PER_REQUEST = 75;
const REQUEST_DELAY_MS = 100;

function normalizeName(name) {
  return name.trim().toLowerCase();
}

function getIdentifierKey(card) {
  if (card.setCode && card.collectorNumber) {
    return `printing:${card.setCode.toLowerCase()}:${card.collectorNumber}`;
  }

  return `name:${normalizeName(card.name)}`;
}

function getScryfallIdentifier(card) {
  if (card.setCode && card.collectorNumber) {
    return {
      set: card.setCode.toLowerCase(),
      collector_number: card.collectorNumber,
    };
  }

  return {
    name: card.name,
  };
}

function getResolvedCardKey(card) {
  if (card.set && card.collector_number) {
    return `printing:${card.set.toLowerCase()}:${card.collector_number}`;
  }

  return `name:${normalizeName(card.name)}`;
}

function wait(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

async function fetchCollection(identifiers) {
  const response = await fetch(SCRYFALL_COLLECTION_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent": "TableAtHome/0.1.0",
    },
    body: JSON.stringify({ identifiers }),
  });

  if (!response.ok) {
    let details = "";

    try {
      const errorData = await response.json();
      details = errorData.details || errorData.message || "";
    } catch {
      // The response did not contain readable JSON.
    }

    throw new Error(
      `Scryfall request failed (${response.status})` +
        (details ? `: ${details}` : ""),
    );
  }

  return response.json();
}

function createCardResult(decklistCard, scryfallCard) {
  if (!scryfallCard) {
    return {
      ...decklistCard,
      resolved: false,
      scryfallCard: null,
      error: "Card not found by Scryfall.",
    };
  }

  return {
    ...decklistCard,
    resolved: true,
    scryfallCard: {
      id: scryfallCard.id,
      oracleId: scryfallCard.oracle_id,
      name: scryfallCard.name,
      setCode: scryfallCard.set,
      setName: scryfallCard.set_name,
      collectorNumber: scryfallCard.collector_number,
      rarity: scryfallCard.rarity,
      manaCost: scryfallCard.mana_cost || null,
      typeLine: scryfallCard.type_line || null,
      oracleText: scryfallCard.oracle_text || null,
      imageUris: scryfallCard.image_uris || null,
      cardFaces: scryfallCard.card_faces
        ? scryfallCard.card_faces.map((face) => ({
            name: face.name,
            manaCost: face.mana_cost || null,
            typeLine: face.type_line || null,
            oracleText: face.oracle_text || null,
            imageUris: face.image_uris || null,
          }))
        : null,
    },
  };
}

async function resolveDecklistCards(decklistCards) {
  if (!Array.isArray(decklistCards)) {
    throw new TypeError("Decklist cards must be an array.");
  }

  if (decklistCards.length === 0) {
    return [];
  }

  // Create one lookup per unique printing or card name.
  const uniqueCards = new Map();

  for (const card of decklistCards) {
    if (!card.name) {
      continue;
    }

    const key = getIdentifierKey(card);

    if (!uniqueCards.has(key)) {
      uniqueCards.set(key, {
        key,
        identifier: getScryfallIdentifier(card),
      });
    }
  }

  const lookups = Array.from(uniqueCards.values());
  const resolvedCards = new Map();

  // Scryfall accepts no more than 75 identifiers per request.
  for (let i = 0; i < lookups.length; i += MAX_IDENTIFIERS_PER_REQUEST) {
    if (i > 0) {
      await wait(REQUEST_DELAY_MS);
    }

    const batch = lookups.slice(i, i + MAX_IDENTIFIERS_PER_REQUEST);

    const result = await fetchCollection(
      batch.map((lookup) => lookup.identifier),
    );

    for (const card of result.data || []) {
      resolvedCards.set(getResolvedCardKey(card), card);

      const nameKey = `name:${normalizeName(card.name)}`;

      if (!resolvedCards.has(nameKey)) {
        resolvedCards.set(nameKey, card);
      }
    }
  }

  // Restore the original decklist entries, including duplicates.
  return decklistCards.map((decklistCard) => {
    const key = getIdentifierKey(decklistCard);
    const scryfallCard = resolvedCards.get(key);

    return createCardResult(decklistCard, scryfallCard);
  });
}

module.exports = {
  resolveDecklistCards,
};
