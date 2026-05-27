import { displayNameToId, speciesIdToLabel } from './species-map.js';

const FALLBACK_SPECIES = 'robin';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * @param {Date} date
 * @param {Record<string, string[]>} birdsByMonth month index "0"-"11" → display names
 * @param {Record<string, { short: string[], long: string[] }>} manifest
 * @returns {{ speciesId: string, displayName: string, monthName: string, usedFallback: boolean }}
 */
/**
 * Birds for this date's month that have audio samples (for dropdowns).
 * @returns {{ options: { speciesId: string, displayName: string }[], monthName: string, usedFallback: boolean }}
 */
export function listMonthBirdOptions(date, birdsByMonth, manifest) {
  const month = date.getMonth();
  const monthName = MONTH_NAMES[month];
  const monthBirds = birdsByMonth[String(month)] ?? [];
  /** @type {{ speciesId: string, displayName: string }[]} */
  const options = [];

  for (const displayName of monthBirds) {
    const speciesId = displayNameToId(displayName);
    if (manifest[speciesId]?.short?.length && manifest[speciesId]?.long?.length) {
      options.push({
        speciesId,
        displayName: speciesIdToLabel(speciesId),
      });
    }
  }

  if (options.length) {
    return { options, monthName, usedFallback: false };
  }

  const fallbackAvailable =
    manifest[FALLBACK_SPECIES]?.short?.length && manifest[FALLBACK_SPECIES]?.long?.length;
  const speciesId = fallbackAvailable ? FALLBACK_SPECIES : Object.keys(manifest)[0];

  return {
    options: [{ speciesId, displayName: speciesIdToLabel(speciesId) }],
    monthName,
    usedFallback: true,
  };
}

export function pickBird(date, birdsByMonth, manifest) {
  const { options, monthName, usedFallback } = listMonthBirdOptions(
    date,
    birdsByMonth,
    manifest,
  );
  const first = options[0];
  return {
    speciesId: first.speciesId,
    displayName: first.displayName,
    monthName,
    usedFallback,
  };
}

/**
 * Suggest a bird with variation across entries (prefer birds not yet used).
 * @param {string[]} usedSpeciesIds
 */
export function suggestBirdForEntry(date, birdsByMonth, manifest, usedSpeciesIds = []) {
  const { options } = listMonthBirdOptions(date, birdsByMonth, manifest);
  const unused = options.filter((o) => !usedSpeciesIds.includes(o.speciesId));
  const pool = unused.length ? unused : options;
  return pool[usedSpeciesIds.length % pool.length];
}

export { MONTH_NAMES, FALLBACK_SPECIES };
