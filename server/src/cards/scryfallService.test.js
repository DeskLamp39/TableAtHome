const test = require("node:test");
const assert = require("node:assert/strict");

const { resolveDecklistCards } = require("./scryfallService");

function createScryfallCard(overrides = {}) {
  return {
    id: "test-scryfall-id",
    oracle_id: "test-oracle-id",
    name: "Sol Ring",
    set: "cmm",
    set_name: "Commander Masters",
    collector_number: "396",
    rarity: "uncommon",
    mana_cost: "{1}",
    type_line: "Artifact",
    oracle_text: "{T}: Add {C}{C}.",
    image_uris: {
      normal: "https://example.com/sol-ring.jpg",
    },
    ...overrides,
  };
}

function createResponse(data) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      data,
      not_found: [],
    }),
  };
}

test("resolves an exact set and collector number", async () => {
  const originalFetch = global.fetch;
  let requestedIdentifiers;

  global.fetch = async (url, options) => {
    requestedIdentifiers = JSON.parse(options.body).identifiers;

    return createResponse([createScryfallCard()]);
  };

  try {
    const input = [
      {
        quantity: 1,
        name: "Sol Ring",
        setCode: "cmm",
        collectorNumber: "396",
        finish: "nonfoil",
        isCommander: false,
        section: "mainboard",
        lineNumber: 2,
      },
    ];

    const result = await resolveDecklistCards(input);

    assert.equal(requestedIdentifiers.length, 1);
    assert.deepEqual(requestedIdentifiers[0], {
      set: "cmm",
      collector_number: "396",
    });

    assert.equal(result.length, 1);
    assert.equal(result[0].resolved, true);
    assert.equal(result[0].scryfallCard.id, "test-scryfall-id");
    assert.equal(result[0].scryfallCard.collectorNumber, "396");
    assert.equal(
      result[0].scryfallCard.imageUris.normal,
      "https://example.com/sol-ring.jpg",
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("resolves a card using its name when printing information is absent", async () => {
  const originalFetch = global.fetch;

  global.fetch = async (url, options) => {
    const body = JSON.parse(options.body);

    assert.deepEqual(body.identifiers, [{ name: "Sol Ring" }]);

    return createResponse([createScryfallCard()]);
  };

  try {
    const input = [
      {
        quantity: 1,
        name: "Sol Ring",
        setCode: null,
        collectorNumber: null,
        finish: "nonfoil",
        isCommander: false,
        section: "mainboard",
        lineNumber: 2,
      },
    ];

    const result = await resolveDecklistCards(input);

    assert.equal(result[0].resolved, true);
    assert.equal(result[0].scryfallCard.name, "Sol Ring");
  } finally {
    global.fetch = originalFetch;
  }
});

test("preserves duplicate entries and their original details", async () => {
  const originalFetch = global.fetch;

  global.fetch = async () => createResponse([createScryfallCard()]);

  try {
    const input = [
      {
        quantity: 1,
        name: "Sol Ring",
        setCode: "cmm",
        collectorNumber: "396",
        finish: "foil",
        isCommander: false,
        section: "mainboard",
        lineNumber: 2,
      },
      {
        quantity: 2,
        name: "Sol Ring",
        setCode: "cmm",
        collectorNumber: "396",
        finish: "nonfoil",
        isCommander: false,
        section: "mainboard",
        lineNumber: 3,
      },
    ];

    const result = await resolveDecklistCards(input);

    assert.equal(result.length, 2);
    assert.equal(result[0].quantity, 1);
    assert.equal(result[0].finish, "foil");
    assert.equal(result[1].quantity, 2);
    assert.equal(result[1].finish, "nonfoil");
    assert.equal(result[0].resolved, true);
    assert.equal(result[1].resolved, true);
  } finally {
    global.fetch = originalFetch;
  }
});

test("splits requests into batches of no more than 75 identifiers", async () => {
  const originalFetch = global.fetch;
  const batchSizes = [];

  global.fetch = async (url, options) => {
    const identifiers = JSON.parse(options.body).identifiers;

    batchSizes.push(identifiers.length);

    const cards = identifiers.map((identifier, index) => {
      const number = identifier.collector_number || String(index + 1);

      return createScryfallCard({
        id: `test-id-${number}`,
        name: identifier.name || `Card ${number}`,
        set: identifier.set || "tst",
        collector_number: number,
      });
    });

    return createResponse(cards);
  };

  try {
    const input = Array.from({ length: 76 }, (_, index) => ({
      quantity: 1,
      name: `Card ${index + 1}`,
      setCode: null,
      collectorNumber: null,
      finish: "nonfoil",
      isCommander: false,
      section: "mainboard",
      lineNumber: index + 1,
    }));

    const result = await resolveDecklistCards(input);

    assert.deepEqual(batchSizes, [75, 1]);
    assert.equal(result.length, 76);
    assert.equal(result.every((card) => card.resolved), true);
  } finally {
    global.fetch = originalFetch;
  }
});

test("returns unresolved entries when Scryfall does not find a card", async () => {
  const originalFetch = global.fetch;

  global.fetch = async () => createResponse([]);

  try {
    const input = [
      {
        quantity: 1,
        name: "Definitely Not A Real Card",
        setCode: null,
        collectorNumber: null,
        finish: "nonfoil",
        isCommander: false,
        section: "mainboard",
        lineNumber: 2,
      },
    ];

    const result = await resolveDecklistCards(input);

    assert.equal(result.length, 1);
    assert.equal(result[0].resolved, false);
    assert.equal(result[0].scryfallCard, null);
    assert.equal(result[0].error, "Card not found by Scryfall.");
  } finally {
    global.fetch = originalFetch;
  }
});
