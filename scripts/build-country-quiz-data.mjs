import { writeFileSync, readFileSync } from "node:fs";

const sourceCountries = JSON.parse(
  readFileSync("C:/Users/intac/AppData/Local/Temp/mledoze.json", "utf8"),
);
const sourceBoxes = JSON.parse(
  readFileSync("C:/Users/intac/AppData/Local/Temp/bboxes.json", "utf8"),
);

const FORCE = new Set(["TW", "XK", "PS", "VA", "AQ"]);

const DISPLAY = {
  TR: "Turkey",
};

const BBOX_OVERRIDE = {
  RU: [19.5, 41.2, 170, 77.5],
  FJ: [176.9, -19.2, 180, -16.1],
};

const EXTRA = {
  US: ["USA", "US", "America"],
  GB: ["UK", "Britain", "Great Britain"],
  AE: ["UAE", "Emirates"],
  NL: ["Holland"],
  TR: ["Turkey", "Turkiye", "Türkiye"],
  SZ: ["Swaziland"],
  MM: ["Burma"],
  MK: ["Macedonia"],
  CZ: ["Czech"],
  SK: ["Slovak"],
  VA: ["Vatican", "Holy See"],
  TL: ["East Timor"],
  LA: ["Laos"],
  SY: ["Syria"],
  VN: ["Viet Nam"],
  KR: ["South Korea"],
  KP: ["North Korea", "DPRK"],
  CD: ["DRC", "Congo-Kinshasa"],
  CG: ["Congo-Brazzaville"],
  FM: ["Micronesia"],
  BN: ["Brunei"],
  BO: ["Bolivia"],
  VE: ["Venezuela"],
  MD: ["Moldova"],
  IR: ["Iran"],
  TZ: ["Tanzania"],
  PS: ["Palestine"],
  XK: ["Kosovo"],
  CI: ["Cote d'Ivoire", "Côte d'Ivoire"],
  CV: ["Cabo Verde"],
  DO: ["Dominican"],
  BS: ["The Bahamas"],
  GM: ["The Gambia"],
};

const PREFIXES = [
  "democratic people's republic of ",
  "democratic socialist republic of ",
  "democratic republic of the ",
  "democratic republic of ",
  "federal democratic republic of ",
  "federative republic of ",
  "federal republic of ",
  "people's democratic republic of ",
  "people's republic of ",
  "plurinational state of ",
  "independent and sovereign republic of ",
  "independent state of ",
  "united republic of ",
  "islamic republic of ",
  "arab republic of ",
  "oriental republic of ",
  "bolivarian republic of ",
  "socialist republic of ",
  "co-operative republic of ",
  "most serene republic of ",
  "federated states of ",
  "commonwealth of the ",
  "commonwealth of ",
  "principality of ",
  "grand duchy of ",
  "kingdom of the ",
  "kingdom of ",
  "sultanate of ",
  "state of the ",
  "state of ",
  "republic of the ",
  "republic of ",
  "union of the ",
  "union of ",
  "nation of ",
];

function compact(value) {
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

function round(value) {
  return Math.round(value * 100) / 100;
}

function continentsOf(country) {
  const dual = {
    RU: ["Europe", "Asia"],
    TR: ["Europe", "Asia"],
    KZ: ["Europe", "Asia"],
    EG: ["Africa", "Asia"],
    CY: ["Europe", "Asia"],
    AZ: ["Europe", "Asia"],
    GE: ["Europe", "Asia"],
  };
  if (dual[country.cca2]) return dual[country.cca2];
  if (country.region === "Africa") return ["Africa"];
  if (country.region === "Europe") return ["Europe"];
  if (country.region === "Asia") return ["Asia"];
  if (country.region === "Oceania") return ["Oceania"];
  if (country.region === "Antarctic") return ["Antarctica"];
  if (country.region === "Americas") {
    return country.subregion === "South America"
      ? ["South America"]
      : ["North America"];
  }
  return ["Asia"];
}

function approxBbox(lat, lng, area) {
  const km = Math.sqrt(Math.max(area || 80, 40));
  const pad = km < 80 ? 4 : km < 300 ? 2.2 : 1.4;
  const halfLat = (km * pad) / 111 / 2;
  const halfLng =
    (km * pad) / (111 * Math.max(0.3, Math.cos((lat * Math.PI) / 180))) / 2;
  let west = lng - Math.max(halfLng, 0.2);
  let east = lng + Math.max(halfLng, 0.2);
  west = Math.max(-180, west);
  east = Math.min(180, east);
  const south = Math.max(-85, lat - Math.max(halfLat, 0.2));
  const north = Math.min(85, lat + Math.max(halfLat, 0.2));
  return [round(west), round(south), round(east), round(north)];
}

function bboxFor(country) {
  if (BBOX_OVERRIDE[country.cca2]) {
    return BBOX_OVERRIDE[country.cca2].map(round);
  }
  const raw = sourceBoxes[country.cca2];
  if (raw) {
    const [west, south, east, north] = raw[1];
    const span = east >= west ? east - west : 360 - (west - east);
    if (span < 180 && west < east && south < north) {
      return [west, south, east, north].map(round);
    }
  }
  const [lat, lng] = country.latlng;
  return approxBbox(lat, lng, country.area);
}

function isLatin(value) {
  return /^[\p{Script=Latin}\d\s.'’()\-]+$/u.test(value);
}

function seedsFor(country, name) {
  const seeds = [
    country.name.common,
    country.name.official,
    name,
    ...(country.altSpellings ?? []),
    ...(EXTRA[country.cca2] ?? []),
  ];
  const expanded = [];
  for (const seed of seeds) {
    if (!seed || !isLatin(seed)) continue;
    expanded.push(seed);
    const lower = seed.toLowerCase();
    for (const prefix of PREFIXES) {
      if (lower.startsWith(prefix)) {
        const stripped = seed.slice(prefix.length).trim();
        if (stripped.length >= 4) expanded.push(stripped);
        break;
      }
    }
    if (/\bsaint\b/i.test(seed)) {
      expanded.push(seed.replace(/\bsaint\b/gi, "St"));
      expanded.push(seed.replace(/\bsaint\b/gi, "St."));
    }
    if (/\sand\s/i.test(seed)) {
      const left = seed.split(/\sand\s/i)[0]?.trim();
      if (left && left.length >= 4 && !/^(saint|st\.?|sao|são)$/i.test(left)) {
        expanded.push(left);
      }
    }
  }
  return expanded;
}

const included = sourceCountries.filter(
  (country) =>
    country.independent === true ||
    country.unMember === true ||
    FORCE.has(country.cca2),
);

const draft = included
  .filter((country) => country.latlng?.length === 2 && country.cca2)
  .map((country) => {
    const name = DISPLAY[country.cca2] ?? country.name.common;
    return {
      iso2: country.cca2,
      name,
      continents: continentsOf(country),
      lat: round(country.latlng[0]),
      lng: round(country.latlng[1]),
      bbox: bboxFor(country),
      aliasSeeds: seedsFor(country, name),
    };
  });

const nameOwner = new Map(draft.map((country) => [compact(country.name), country.iso2]));
const claims = new Map();

for (const country of draft) {
  const own = compact(country.name);
  const seen = new Set([own]);
  country.aliases = [];
  for (const seed of country.aliasSeeds) {
    const key = compact(seed);
    if (!key || seen.has(key)) continue;
    if (key.length <= 2 && key !== "us" && key !== "uk") continue;
    seen.add(key);
    country.aliases.push(seed.replace(/\s+/g, " ").trim());
    const list = claims.get(key) ?? [];
    list.push(country.iso2);
    claims.set(key, list);
  }
}

for (const country of draft) {
  country.aliases = country.aliases.filter((alias) => {
    const key = compact(alias);
    const owners = claims.get(key) ?? [];
    const named = nameOwner.get(key);
    if (named) return named === country.iso2;
    return owners.length === 1;
  });
  delete country.aliasSeeds;
}

draft.sort((a, b) => a.name.localeCompare(b.name));

const counts = {};
for (const country of draft) {
  for (const continent of country.continents) {
    counts[continent] = (counts[continent] ?? 0) + 1;
  }
}

const invalid = draft.filter((country) => {
  const [west, south, east, north] = country.bbox;
  return !(west < east && south < north);
});

console.log("countries", draft.length);
console.log("by continent", counts);
console.log("invalid bbox", invalid.map((country) => country.iso2).join(",") || "none");
console.log(
  "samples",
  ["FR", "JP", "SG", "MC", "VA", "RU", "FJ", "US", "KI", "NG", "NE"]
    .map((code) => {
      const country = draft.find((item) => item.iso2 === code);
      return country
        ? `${code} ${country.name} ${JSON.stringify(country.bbox)} aliases=${country.aliases.length}`
        : `${code} MISSING`;
    })
    .join("\n"),
);

const file = `// Generated by scripts/build-country-quiz-data.mjs
// Sources: mledoze/countries names, sandstrom/country-bounding-boxes, with manual boxes for Russia and Fiji.

export const CONTINENTS = [
  "Africa",
  "Antarctica",
  "Asia",
  "Europe",
  "North America",
  "Oceania",
  "South America",
] as const;

export type Continent = (typeof CONTINENTS)[number];

export type Country = {
  iso2: string;
  name: string;
  continents: Continent[];
  lat: number;
  lng: number;
  /** West, south, east, north in degrees. */
  bbox: [number, number, number, number];
  aliases: string[];
};

export const countries: Country[] = ${JSON.stringify(
  draft,
  null,
  2,
)};

const byIso = new Map(countries.map((country) => [country.iso2, country]));

export function countryByIso(iso2: string): Country | undefined {
  return byIso.get(iso2);
}

export function countriesForContinents(
  selected: readonly string[],
): Country[] {
  const chosen = new Set(selected);
  return countries.filter((country) =>
    country.continents.some((continent) => chosen.has(continent)),
  );
}
`;

writeFileSync(
  new URL("../app/projects/country-quiz/countries.ts", import.meta.url),
  file,
);
console.log("wrote countries.ts");
