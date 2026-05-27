/** Display name → processed folder id (from memorial_processor.py). */
const BIRD_MAPPING = {
  songthrush: 'throstle',
  bluetit: 'blueTit',
  greattit: 'greatTit',
  coaltit: 'coalTit',
  dartfordwarbler: 'dartfordWarbler',
  lesserredpoll: 'lesserRedpoll',
  mistlethrush: 'mistleThrush',
  greatgreyshrike: 'greatgreyshrike',
  cornbunting: 'cornbunting',
  cirlbunting: 'cirlBunting',
};

/**
 * @param {string} displayName e.g. "Song Thrush", "Blue Tit"
 * @returns {string} folder id e.g. throstle, blueTit
 */
export function displayNameToId(displayName) {
  let id = displayName.toLowerCase().replace(/\s+/g, '').replace(/-/g, '');
  return BIRD_MAPPING[id] ?? id;
}

/** Human-readable label for a folder id. */
const DISPLAY_LABELS = {
  throstle: 'Song Thrush',
  blueTit: 'Blue Tit',
  greatTit: 'Great Tit',
  coalTit: 'Coal Tit',
  dartfordWarbler: 'Dartford Warbler',
  lesserRedpoll: 'Lesser Redpoll',
  mistleThrush: 'Mistle Thrush',
  greatgreyshrike: 'Great Grey Shrike',
  cirlBunting: 'Cirl Bunting',
};

/**
 * @param {string} speciesId
 * @returns {string}
 */
export function speciesIdToLabel(speciesId) {
  if (DISPLAY_LABELS[speciesId]) return DISPLAY_LABELS[speciesId];
  return speciesId.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
}
