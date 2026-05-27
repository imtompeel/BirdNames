import { nameToMorse } from './morse.js';
import { listMonthBirdOptions, suggestBirdForEntry, MONTH_NAMES } from './bird-picker.js';
import { speciesIdToLabel } from './species-map.js';
import {
  buildSegmentPlan,
  createSeededRandom,
  loadSpeciesSamples,
  renderPlanToBuffer,
  audioBufferToWavBlob,
  estimateDurationMs,
  MorsePlayer,
} from './audio-engine.js';

import birdsByMonth from '../data/birds-by-month.json';
import speciesManifest from '../data/species-manifest.json';

const entriesList = document.getElementById('entries-list');
const addEntryBtn = document.getElementById('add-entry-btn');
const setBirdsBtn = document.getElementById('set-birds-btn');
const birdAssignment = document.getElementById('bird-assignment');
const birdRows = document.getElementById('bird-rows');
const generateBtn = document.getElementById('generate-btn');
const resultsSection = document.getElementById('results');
const resultsList = document.getElementById('results-list');
const statusEl = document.getElementById('status');

const entryTemplate = document.getElementById('entry-template');
const birdRowTemplate = document.getElementById('bird-row-template');
const resultCardTemplate = document.getElementById('result-card-template');

const sampleCache = new Map();
const player = new MorsePlayer();

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   date: string,
 *   years: number,
 *   speciesId: string | null,
 * }} Entry
 */

/** @type {Entry[]} */
let entries = [];

/** @type {Map<string, { plan: object, wavBlob: Blob, fileName: string }>} */
let generatedByEntryId = new Map();

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('error', isError);
}

function formatDuration(ms) {
  const totalSec = Math.round(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  if (min > 0) return `${min} min ${sec} s`;
  return `${sec} s`;
}

function formatDisplayDate(dateValue) {
  const d = new Date(dateValue + 'T12:00:00');
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function safeFileName(name) {
  return name.trim().replace(/\s+/g, '_').replace(/[^\w\-]/g, '') || 'birdname';
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function createEntryId() {
  return `entry-${crypto.randomUUID()}`;
}

function readEntryFromCard(card) {
  const id = card.dataset.entryId;
  const name = card.querySelector('.entry-name').value.trim();
  const date = card.querySelector('.entry-date').value;
  const years = parseInt(card.querySelector('.entry-years').value, 10);
  const existing = entries.find((e) => e.id === id);
  return {
    id,
    name,
    date,
    years: Number.isNaN(years) || years < 0 ? 0 : years,
    speciesId: existing?.speciesId ?? null,
  };
}

function syncEntriesFromDom() {
  entries = [...entriesList.querySelectorAll('.entry-card')].map(readEntryFromCard);
}

function createEntryCard(initial = {}) {
  const fragment = entryTemplate.content.cloneNode(true);
  const card = fragment.querySelector('.entry-card');
  const id = initial.id ?? createEntryId();
  card.dataset.entryId = id;

  card.querySelector('.entry-name').value = initial.name ?? '';
  card.querySelector('.entry-date').value = initial.date ?? todayIso();
  card.querySelector('.entry-years').value = String(initial.years ?? 80);

  card.querySelector('.remove-entry-btn').addEventListener('click', () => {
    if (entriesList.children.length <= 1) return;
    card.remove();
    syncEntriesFromDom();
    resetBirdAssignment();
  });

  return card;
}

function addEntry(initial = {}) {
  const card = createEntryCard(initial);
  entriesList.appendChild(card);
  syncEntriesFromDom();
  resetBirdAssignment();
}

function resetBirdAssignment() {
  birdAssignment.classList.add('hidden');
  generateBtn.disabled = true;
  resultsSection.classList.add('hidden');
  resultsList.replaceChildren();
  generatedByEntryId.clear();
  for (const entry of entries) {
    entry.speciesId = null;
  }
}

function validateEntries(list) {
  if (!list.length) {
    return 'Add at least one name.';
  }
  for (const entry of list) {
    if (!entry.name) return 'Every entry needs a name.';
    if (!entry.date) return `Please choose a date for ${entry.name || 'each person'}.`;
    const morse = nameToMorse(entry.name);
    if (!morse.replace(/\s/g, '')) {
      return `"${entry.name}" must contain letters A–Z.`;
    }
  }
  return null;
}

function renderBirdAssignment() {
  birdRows.replaceChildren();
  const usedSpecies = [];

  for (const entry of entries) {
    const date = new Date(entry.date + 'T12:00:00');
    const { options, monthName, usedFallback } = listMonthBirdOptions(
      date,
      birdsByMonth,
      speciesManifest,
    );

    if (!entry.speciesId || !options.some((o) => o.speciesId === entry.speciesId)) {
      entry.speciesId = suggestBirdForEntry(
        date,
        birdsByMonth,
        speciesManifest,
        usedSpecies,
      ).speciesId;
    }
    usedSpecies.push(entry.speciesId);

    const fragment = birdRowTemplate.content.cloneNode(true);
    const row = fragment.querySelector('.bird-row');
    row.dataset.entryId = entry.id;

    row.querySelector('.bird-row-name').textContent = entry.name;
    row.querySelector('.bird-row-date').textContent = formatDisplayDate(entry.date);
    const monthEl = row.querySelector('.bird-row-month');
    monthEl.textContent = usedFallback
      ? `No samples for typical ${monthName} birds — limited choice`
      : `Common in ${monthName}`;

    const select = row.querySelector('.bird-select');
    for (const opt of options) {
      const option = document.createElement('option');
      option.value = opt.speciesId;
      option.textContent = opt.displayName;
      select.appendChild(option);
    }
    select.value = entry.speciesId;
    select.addEventListener('change', () => {
      entry.speciesId = select.value;
    });

    birdRows.appendChild(fragment);
  }

  birdAssignment.classList.remove('hidden');
  generateBtn.disabled = false;
  resultsSection.classList.add('hidden');
  setStatus('');
}

function onSetBirds() {
  player.stop();
  syncEntriesFromDom();
  const error = validateEntries(entries);
  if (error) {
    setStatus(error, true);
    return;
  }
  renderBirdAssignment();
  birdAssignment.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function generateOne(entry) {
  const morse = nameToMorse(entry.name);
  const speciesId = entry.speciesId;
  const trailingSilenceSec = entry.years;

  const manifestEntry = speciesManifest[speciesId];
  if (!manifestEntry?.short?.length || !manifestEntry?.long?.length) {
    throw new Error(`No audio samples for ${speciesIdToLabel(speciesId)}`);
  }

  const ctx = new AudioContext();
  const samples = await loadSpeciesSamples(manifestEntry, ctx, sampleCache, speciesId);
  await ctx.close();

  const random = createSeededRandom(entry.name + speciesId);
  const plan = buildSegmentPlan(morse, samples, trailingSilenceSec, random);
  const rendered = await renderPlanToBuffer(plan);
  const wavBlob = audioBufferToWavBlob(rendered);

  return {
    plan,
    wavBlob,
    fileName: `${safeFileName(entry.name)}.wav`,
    morse,
    speciesId,
    durationMs: rendered.duration * 1000,
  };
}

function renderResultCard(entry, data) {
  const fragment = resultCardTemplate.content.cloneNode(true);
  const card = fragment.querySelector('.result-card');
  card.dataset.entryId = entry.id;

  const date = new Date(entry.date + 'T12:00:00');
  const monthName = MONTH_NAMES[date.getMonth()];

  card.querySelector('.result-name').textContent = entry.name;
  card.querySelector('.result-morse').textContent = data.morse;
  card.querySelector('.result-bird').textContent =
    `${speciesIdToLabel(data.speciesId)} — ${monthName}`;
  card.querySelector('.result-duration').textContent = formatDuration(data.durationMs);

  const downloadLink = card.querySelector('.download-result-link');
  downloadLink.href = URL.createObjectURL(data.wavBlob);
  downloadLink.download = data.fileName;

  const playBtn = card.querySelector('.play-result-btn');
  const stopBtn = card.querySelector('.stop-result-btn');

  playBtn.addEventListener('click', async () => {
    player.stop();
    playBtn.disabled = true;
    setStatus(`Playing ${entry.name}…`);
    try {
      await player.play(data.plan);
      setStatus(`Finished playing ${entry.name}.`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Playback failed.', true);
    } finally {
      playBtn.disabled = false;
    }
  });

  stopBtn.addEventListener('click', () => {
    player.stop();
    setStatus('Stopped.');
  });

  return card;
}

async function onGenerate() {
  player.stop();
  syncEntriesFromDom();

  const error = validateEntries(entries);
  if (error) {
    setStatus(error, true);
    return;
  }

  if (!entries.every((e) => e.speciesId)) {
    setStatus('Set birds for every name before generating.', true);
    return;
  }

  generateBtn.disabled = true;
  setBirdsBtn.disabled = true;
  resultsSection.classList.remove('hidden');
  resultsList.replaceChildren();
  generatedByEntryId.clear();
  setStatus('Generating…');

  let done = 0;
  const total = entries.length;

  try {
    for (const entry of entries) {
      setStatus(`Generating ${entry.name} (${done + 1} of ${total})…`);
      const data = await generateOne(entry);
      generatedByEntryId.set(entry.id, {
        plan: data.plan,
        wavBlob: data.wavBlob,
        fileName: data.fileName,
      });
      resultsList.appendChild(renderResultCard(entry, data));
      done++;
    }
    setStatus(
      total === 1
        ? 'Ready. Play or download your bird name.'
        : `Ready. ${total} bird names generated.`,
    );
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (err) {
    console.error(err);
    setStatus(err instanceof Error ? err.message : 'Generation failed.', true);
  } finally {
    generateBtn.disabled = false;
    setBirdsBtn.disabled = false;
  }
}

addEntryBtn.addEventListener('click', () => addEntry());
setBirdsBtn.addEventListener('click', onSetBirds);
generateBtn.addEventListener('click', onGenerate);

entriesList.addEventListener('input', () => {
  resetBirdAssignment();
});

addEntry();
setStatus('');
