const SECTION_NAMES = {
  commander: "commander",
  deck: "mainboard",
  mainboard: "mainboard",
  sideboard: "sideboard",
  maybeboard: "maybeboard",
  considering: "considering",
  tokens: "tokens",
};

function parseDecklist(decklistText) {
  if (typeof decklistText !== "string" || !decklistText.trim()) {
    return {
      cards: [],
      errors: ["The decklist is empty."],
    };
  }

  const cards = [];
  const errors = [];

  let currentSection = "mainboard";

  const lines = decklistText.split(/\r?\n/);

  lines.forEach((originalLine, index) => {
    let line = originalLine.trim();

    const lineNumber = index + 1;

    // Ignore empty lines and comments.
    if (!line || line.startsWith("#") || line.startsWith("//")) {
      return;
    }

    // Detect deck section headers.
    const sectionMatch = line.match(/^([a-z]+)(?:\s*\(\d+\))?:?$/i);

    if (sectionMatch) {
      const sectionName = sectionMatch[1].toLowerCase();

      if (SECTION_NAMES[sectionName]) {
        currentSection = SECTION_NAMES[sectionName];
        return;
      }
    }

    // Read quantity and card name.
    const quantityMatch = line.match(/^(\d+)\s+(.+)$/);

    if (!quantityMatch) {
      errors.push(`Line ${lineNumber}: Invalid card entry.`);
      return;
    }

    const quantity = Number(quantityMatch[1]);

    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100) {
      errors.push(`Line ${lineNumber}: Invalid card quantity.`);
      return;
    }

    let cardDetails = quantityMatch[2].trim();

    // Identify foil and etched markers.
    let finish = "nonfoil";

    if (/\*E\*/i.test(cardDetails)) {
      finish = "etched";
    } else if (/\*F\*/i.test(cardDetails)) {
      finish = "foil";
    }

    // Identify commander marker.
    const isCommander = /\*CMDR\*/i.test(cardDetails);

    // Remove Moxfield printing markers.
    cardDetails = cardDetails.replace(/\s+\*(?:F|E|CMDR)\*/gi, "").trim();

    let name = cardDetails;
    let setCode = null;
    let collectorNumber = null;

    // Extract exact printing information.
    const printingMatch = cardDetails.match(
      /^(.+)\s+\(([A-Za-z0-9]+)\)\s+([^\s]+)$/,
    );

    if (printingMatch) {
      name = printingMatch[1].trim();
      setCode = printingMatch[2].toLowerCase();
      collectorNumber = printingMatch[3];
    }

    if (!name) {
      errors.push(`Line ${lineNumber}: Missing card name.`);
      return;
    }

    // Add the parsed card.
    cards.push({
      quantity,
      name,
      setCode,
      collectorNumber,
      finish,
      isCommander: isCommander || currentSection === "commander",
      section: currentSection,
      lineNumber,
    });
  });

  return {
    cards,
    errors,
  };
}

module.exports = {
  parseDecklist,
};
