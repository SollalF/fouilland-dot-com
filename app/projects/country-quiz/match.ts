import type { Country } from "./countries";

/** Fold accents, punctuation, and a leading "the" so guesses compare evenly. */
export function compact(value: string): string {
  const spaced = value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^the\s+/, "");
  return spaced.replace(/[^a-z0-9]/g, "");
}

/**
 * Edit distance that treats an adjacent transposition (frnace / france) as one change.
 * Returns the real gap when the lengths already differ by more than two.
 */
export function editDistance(a: string, b: string): number {
  const gap = Math.abs(a.length - b.length);
  if (gap > 2) return gap;

  const rows = a.length + 1;
  const cols = b.length + 1;
  const table: number[][] = Array.from({ length: rows }, () =>
    Array<number>(cols).fill(0),
  );

  for (let i = 0; i < rows; i += 1) table[i][0] = i;
  for (let j = 0; j < cols; j += 1) table[0][j] = j;

  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(
        table[i - 1][j] + 1,
        table[i][j - 1] + 1,
        table[i - 1][j - 1] + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, table[i - 2][j - 2] + 1);
      }
      table[i][j] = best;
    }
  }

  return table[a.length][b.length];
}

function targetsOf(country: Country): string[] {
  return [country.name, ...country.aliases];
}

type NearestMatch = {
  iso2: string;
  dist: number;
  length: number;
};

function nearestMatch(
  guess: string,
  all: readonly Country[],
): NearestMatch | null {
  const compacted = compact(guess);
  if (compacted.length < 2) return null;

  let bestDist = Number.POSITIVE_INFINITY;
  let bestLength = 0;
  const winners: string[] = [];

  for (const candidate of all) {
    let dist = Number.POSITIVE_INFINITY;
    let length = 0;
    for (const target of targetsOf(candidate)) {
      const compactedTarget = compact(target);
      if (!compactedTarget) continue;
      const current = editDistance(compacted, compactedTarget);
      if (current < dist) {
        dist = current;
        length = compactedTarget.length;
      }
    }
    if (!Number.isFinite(dist)) continue;
    if (dist < bestDist) {
      bestDist = dist;
      bestLength = length;
      winners.length = 0;
      winners.push(candidate.iso2);
    } else if (dist === bestDist) {
      winners.push(candidate.iso2);
    }
  }

  if (winners.length !== 1) return null;
  return { iso2: winners[0], dist: bestDist, length: bestLength };
}

function withinLimit(dist: number, length: number) {
  if (dist === 0) return true;
  const limit = length <= 8 ? 1 : 2;
  return dist <= limit && dist / length <= 0.34;
}

/** The country this guess names, when it is a close unique match. */
export function findMatchingCountry(
  guess: string,
  all: readonly Country[],
): Country | null {
  const hit = nearestMatch(guess, all);
  if (!hit || !withinLimit(hit.dist, hit.length)) return null;
  return all.find((country) => country.iso2 === hit.iso2) ?? null;
}

/**
 * Accept the guess when this country is the unique closest name in the whole list,
 * and the typo is small relative to that name.
 */
export function matchesCountry(
  guess: string,
  country: Country,
  all: readonly Country[],
): boolean {
  const hit = nearestMatch(guess, all);
  if (!hit || hit.iso2 !== country.iso2) return false;
  return withinLimit(hit.dist, hit.length);
}
