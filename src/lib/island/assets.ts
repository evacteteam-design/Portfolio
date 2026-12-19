/** Every file the island loads, in one place. Folders under public/island mirror these groups. */
const MODELS = "/island/models";

export const MODEL = {
  characters: {
    traveller: `${MODELS}/characters/traveller.glb`,
    pip: `${MODELS}/characters/pip.glb`,
  },
  creatures: {
    crab: `${MODELS}/creatures/crab.glb`,
    fish: `${MODELS}/creatures/fish.glb`,
    turtle: `${MODELS}/creatures/turtle.glb`,
    gull: `${MODELS}/creatures/gull.glb`,
    octopus: `${MODELS}/creatures/octopus.glb`,
  },
  flora: {
    grass: `${MODELS}/flora/grass.glb`,
    flowers: `${MODELS}/flora/flowers.glb`,
    fern: `${MODELS}/flora/fern.glb`,
    bush: `${MODELS}/flora/bush.glb`,
    grassNear: `${MODELS}/flora/grass-near.glb`,
    flowersNear: `${MODELS}/flora/flowers-near.glb`,
    fernNear: `${MODELS}/flora/fern-near.glb`,
    bushNear: `${MODELS}/flora/bush-near.glb`,
    palm: `${MODELS}/flora/palm.glb`,
    fruit: `${MODELS}/flora/fruit.glb`,
    rock: `${MODELS}/flora/rock.glb`,
    shell: `${MODELS}/flora/shell.glb`,
  },
  world: {
    /** The whole island: grass plateau, slope and sand, built by scripts/models/build-island.mjs. */
    island: `${MODELS}/world/island.glb`,
  },
  vehicles: {
    /** The boat that sails in during the arrival. */
    boat: `${MODELS}/vehicles/boat.glb`,
    /** A lighter copy tied up at the pier. */
    boatMoored: `${MODELS}/vehicles/boat-moored.glb`,
  },
} as const;

export const FURNITURE_NAMES = ["bed", "book", "bookshelf", "cat", "chest", "clock", "desk", "lamp", "laptop", "mug", "telescope", "workbench"] as const;
export type FurnitureName = (typeof FURNITURE_NAMES)[number];

export const furnitureModel = (name: string) => `${MODELS}/house/furniture/${name}.glb`;

export const ZODIAC_NAMES = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"] as const;
export type ZodiacName = (typeof ZODIAC_NAMES)[number];

export const zodiacImage = (name: string) => `/island/zodiac/${name}.webp`;

export const TWILIGHT_COVER = "/island/drift-twilight.webp";
export const ISLAND_SCORE = "/island/moonlit-island.mp3";
export const SKY_PANORAMA = "/island/sky/twilight.webp";
export const COVER_IMAGE = "/island/cover.webp";
export const CURSOR = {
  compass: "/island/cursors/compass.svg",
  discover: "/island/cursors/discover.svg",
  eyepiece: "/island/cursors/eyepiece.svg",
} as const;
export const DEEP_FIELD = "/island/sky/deep-field.webp";
export const PIP_ATLAS = "/island/sky/pip-atlas.webp";

/** Every file listed above, for tests that check nothing points at a missing asset. */
export function allAssetUrls(): string[] {
  return [
    ...Object.values(MODEL).flatMap((group) => Object.values(group)),
    ...FURNITURE_NAMES.map(furnitureModel),
    ...ZODIAC_NAMES.map(zodiacImage),
    TWILIGHT_COVER,
    SKY_PANORAMA,
    ISLAND_SCORE,
    COVER_IMAGE,
    ...Object.values(CURSOR),
    PIP_ATLAS,
    DEEP_FIELD,
  ];
}
