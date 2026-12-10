const LETTER = /\p{L}/u;

type TokenKind = "letters" | "spaces" | "hyphens" | "apostrophes" | "mark";

type Token = {
  kind: TokenKind;
  count: number;
  sample: string;
};

function tokenKind(char: string): TokenKind {
  if (LETTER.test(char)) return "letters";
  if (char === " ") return "spaces";
  if (char === "-" || char === "‐" || char === "‑") return "hyphens";
  if (char === "'" || char === "’") return "apostrophes";
  return "mark";
}

function tokensOf(name: string): Token[] {
  const tokens: Token[] = [];
  for (const char of name) {
    const kind = tokenKind(char);
    const last = tokens[tokens.length - 1];
    const sameRun =
      last && last.kind === kind && (kind !== "mark" || last.sample === char);
    if (last && sameRun) {
      last.count += 1;
    } else {
      tokens.push({ kind, count: 1, sample: char });
    }
  }
  return tokens;
}

function tokenLabel(token: Token): string {
  const count = token.count;
  const word = (one: string, many: string) =>
    `${count} ${count === 1 ? one : many}`;
  if (token.kind === "letters") return word("letter", "letters");
  if (token.kind === "spaces") return word("space", "spaces");
  if (token.kind === "hyphens") return word("hyphen", "hyphens");
  if (token.kind === "apostrophes") return word("apostrophe", "apostrophes");
  return word(`"${token.sample}"`, `"${token.sample}"`);
}

export type HintMark =
  | { type: "letter"; value: string }
  | { type: "blank" }
  | { type: "space" }
  | { type: "symbol"; value: string };

/** One mark per letter. Blanks stay separate so they can be counted. */
export function hintMarks(name: string, level: number): HintMark[] {
  if (level < 1) return [];
  const chars = [...name];
  const letterIndexes = chars.flatMap((char, index) =>
    LETTER.test(char) ? [index] : [],
  );
  const first = letterIndexes[0];
  const last = letterIndexes[letterIndexes.length - 1];
  return chars.map((char, index) => {
    if (char === " ") return { type: "space" };
    if (!LETTER.test(char)) return { type: "symbol", value: char };
    if (level >= 2 && index === first) return { type: "letter", value: char };
    if (level >= 3 && index === last && first !== last) {
      return { type: "letter", value: char };
    }
    return { type: "blank" };
  });
}

/** Spoken form of the pattern, for the hint's accessible name. */
export function hintDescription(name: string, level: number): string {
  if (level < 1) return "";
  const structure = tokensOf(name).map(tokenLabel).join(", ");
  if (!structure) return "";
  const letters = [...name].filter((char) => LETTER.test(char));
  const first = letters[0];
  const last = letters[letters.length - 1];
  let text = structure;
  if (level >= 2 && first) text += `. Starts with ${first}.`;
  if (level >= 3 && last && letters.length > 1) text += ` Ends with ${last}.`;
  return text;
}

export function hintUsageLine(recorded: readonly { hints: number }[]): string {
  let lengths = 0;
  let firsts = 0;
  let lasts = 0;
  for (const answer of recorded) {
    if (answer.hints >= 1) lengths += 1;
    if (answer.hints >= 2) firsts += 1;
    if (answer.hints >= 3) lasts += 1;
  }
  if (lengths === 0) return "";
  const parts = [
    `${lengths} ${lengths === 1 ? "letter count" : "letter counts"}`,
  ];
  if (firsts > 0) {
    parts.push(`${firsts} ${firsts === 1 ? "first letter" : "first letters"}`);
  }
  if (lasts > 0) {
    parts.push(`${lasts} ${lasts === 1 ? "last letter" : "last letters"}`);
  }
  return parts.join(", ");
}

/** Deepest hint taken for a country: length, first letter, or last letter. */
export function hintDepthLabel(depth: number): string {
  if (depth >= 3) return "Last letter";
  if (depth >= 2) return "First letter";
  if (depth >= 1) return "Letter count";
  return "";
}
