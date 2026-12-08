const test = require("node:test");
const assert = require("node:assert/strict");

const { parseDecklist } = require("./decklistParser");

test("parses a Commander decklist with exact printing information", () => {
  const input = `
Commander
1 Atraxa, Praetors' Voice (ONE) 268

Deck
1 Sol Ring (CMM) 396
`;

  const result = parseDecklist(input);

  assert.equal(result.errors.length, 0);
  assert.equal(result.cards.length, 2);

  assert.deepEqual(result.cards[0], {
    quantity: 1,
    name: "Atraxa, Praetors' Voice",
    setCode: "one",
    collectorNumber: "268",
    finish: "nonfoil",
    isCommander: true,
    section: "commander",
    lineNumber: 3,
  });

  assert.equal(result.cards[1].name, "Sol Ring");
  assert.equal(result.cards[1].section, "mainboard");
});

test("recognizes foil and etched markers", () => {
  const input = `
Deck
1 Sol Ring (CMM) 396 *F*
1 Arcane Signet (CMM) 378 *E*
`;

  const result = parseDecklist(input);

  assert.equal(result.errors.length, 0);
  assert.equal(result.cards[0].finish, "foil");
  assert.equal(result.cards[1].finish, "etched");
});

test("preserves separate printings of the same card", () => {
  const input = `
Deck
1 Sol Ring (CMM) 396
1 Sol Ring (M21) 256
`;

  const result = parseDecklist(input);

  assert.equal(result.cards.length, 2);
  assert.equal(result.cards[0].setCode, "cmm");
  assert.equal(result.cards[1].setCode, "m21");
});

test("supports cards without printing information", () => {
  const input = `
Deck
1 Sol Ring
`;

  const result = parseDecklist(input);

  assert.equal(result.errors.length, 0);
  assert.equal(result.cards[0].name, "Sol Ring");
  assert.equal(result.cards[0].setCode, null);
  assert.equal(result.cards[0].collectorNumber, null);
});

test("recognizes commander markers", () => {
  const input = `
Deck
1 Atraxa, Praetors' Voice *CMDR*
`;

  const result = parseDecklist(input);

  assert.equal(result.errors.length, 0);
  assert.equal(result.cards[0].isCommander, true);
});

test("recognizes sideboard sections", () => {
  const input = `
Deck
1 Sol Ring

Sideboard
1 Counterspell
`;

  const result = parseDecklist(input);

  assert.equal(result.errors.length, 0);
  assert.equal(result.cards[0].section, "mainboard");
  assert.equal(result.cards[1].section, "sideboard");
});

test("ignores blank lines and comments", () => {
  const input = `
# My Commander deck

Deck

// This is a comment
1 Sol Ring
`;

  const result = parseDecklist(input);

  assert.equal(result.errors.length, 0);
  assert.equal(result.cards.length, 1);
});

test("reports invalid card entries", () => {
  const input = `
Deck
This is not a valid card entry
`;

  const result = parseDecklist(input);

  assert.equal(result.cards.length, 0);
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /Line 3/);
});

test("rejects invalid quantities", () => {
  const input = `
Deck
0 Sol Ring
101 Sol Ring
`;

  const result = parseDecklist(input);

  assert.equal(result.cards.length, 0);
  assert.equal(result.errors.length, 2);
  assert.match(result.errors[0], /Invalid card quantity/);
  assert.match(result.errors[1], /Invalid card quantity/);
});

test("reports an empty decklist", () => {
  const result = parseDecklist("   ");

  assert.equal(result.cards.length, 0);
  assert.deepEqual(result.errors, ["The decklist is empty."]);
});
