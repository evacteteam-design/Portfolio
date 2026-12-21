/** Every file the island loads, in one place. Folders under public/island mirror these groups. */
export const ZODIAC_NAMES = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"] as const;
export type ZodiacName = (typeof ZODIAC_NAMES)[number];

export const zodiacImage = (name: string) => `/island/zodiac/${name}.webp`;

export const ISLAND_SCORE = "/island/moonlit-island.mp3";
export const DEEP_FIELD = "/island/sky/deep-field.webp";
export const PIP_ATLAS = "/island/sky/pip-atlas.webp";

export const SAIL_ART = {
  sea: "/island/arrival/sea.webp",
  mariner: "/island/arrival/mariner.webp",
  reef: "/island/arrival/reef.webp",
  wraith: "/island/arrival/wraith.webp",
  mantle: "/island/arrival/mantle.webp",
} as const;

export const ARRIVAL_ART = {
  runway: "/island/arrival/runway.webp",
  studio: "/island/arrival/studio.webp",
  workbench: "/island/arrival/workbench.webp",
  stargazer: "/island/arrival/stargazer.webp",
  haven: "/island/arrival/haven.webp",
  stage: "/island/arrival/stage.webp",
  portrait: "/island/arrival/portrait.webp",
  boat: "/island/arrival/boat.webp",
} as const;

export function allAssetUrls(): string[] {
  return [
    ...Object.values(ARRIVAL_ART),
    ...Object.values(SAIL_ART),
    ISLAND_SCORE,
    PIP_ATLAS,
    DEEP_FIELD,
    ...ZODIAC_NAMES.map(zodiacImage),
  ];
}
