// Phase 1 session persistence: one versioned profile object in
// localStorage, replacing the loose legacy keys (best score, best
// time, selected bike). On first load the profile is seeded from
// those legacy keys (migration), then the profile is the single
// source of truth. All storage access is defensive: if localStorage
// is unavailable (private mode, quota), the profile lives in memory
// for the session and nothing throws.

export const PROFILE_STORAGE_KEY = 'bps-race-day-profile-v1';
export const PROFILE_VERSION = 1;

const LEGACY_KEYS = {
  bestScore: 'bps-race-day-best-score',
  bestTime: 'bps-race-day-best-time-5.3km',
  selectedBike: 'bps-race-day-motorcycle-style'
};

// Must match MOTORCYCLE_STYLES ids in scripts/game.js.
const BIKE_IDS = ['streetfighter', 'circuit-racer', 'adventure-tourer'];

export function defaultProfile() {
  return {
    version: PROFILE_VERSION,
    rider: { name: '', number: '' },
    selectedBike: BIKE_IDS[0],
    settings: { sound: true, gyro: false },
    lifetime: {
      racesStarted: 0,
      racesFinished: 0,
      wins: 0,
      podiums: 0,
      crashes: 0,
      totalDistanceKm: 0,
      totalPlaySeconds: 0,
      bestScore: 0
    },
    bikes: Object.fromEntries(
      BIKE_IDS.map((id) => [id, { bestTime: null, bestScore: 0 }])
    ),
    bestTime: null,
    // Recent finished laps for the home-screen leaderboard:
    // { time (s), bike (style id), position (1-6), date (ISO) }.
    laps: []
  };
}

const MAX_LAPS = 50;

// Keep only plausible lap entries (valid time/bike/position/date),
// newest first, capped — the leaderboard sorts by time itself.
function sanitizeLaps(raw) {
  if (!Array.isArray(raw)) return [];
  const laps = [];
  raw.forEach((entry) => {
    if (!isPlainObject(entry)) return;
    const time = toBestTime(entry.time);
    if (!time || !BIKE_IDS.includes(entry.bike)) return;
    const position = Number(entry.position);
    laps.push({
      time,
      bike: entry.bike,
      position: Number.isInteger(position) && position >= 1 && position <= 6 ? position : 6,
      date: typeof entry.date === 'string' && !Number.isNaN(Date.parse(entry.date))
        ? entry.date
        : new Date().toISOString()
    });
  });
  return laps.slice(0, MAX_LAPS);
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toCount(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
}

function toMeasure(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

// A genuine 5.3 km lap at the 350 km/h cap cannot beat ~50 s;
// discard implausibly fast stored times (half-loop era artefacts).
function toBestTime(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 40 ? number : null;
}

function toText(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

// Merge an untrusted parsed object onto defaults, field by field,
// so a corrupt or hand-edited profile can never break the game.
export function sanitizeProfile(raw) {
  const profile = defaultProfile();
  if (!isPlainObject(raw)) return profile;

  if (isPlainObject(raw.rider)) {
    profile.rider.name = toText(raw.rider.name, 24);
    profile.rider.number = toText(raw.rider.number, 4);
  }
  if (BIKE_IDS.includes(raw.selectedBike)) {
    profile.selectedBike = raw.selectedBike;
  }
  if (isPlainObject(raw.settings)) {
    profile.settings.sound = raw.settings.sound !== false;
    profile.settings.gyro = raw.settings.gyro === true;
  }
  if (isPlainObject(raw.lifetime)) {
    profile.lifetime.racesStarted = toCount(raw.lifetime.racesStarted);
    profile.lifetime.racesFinished = toCount(raw.lifetime.racesFinished);
    profile.lifetime.wins = toCount(raw.lifetime.wins);
    profile.lifetime.podiums = toCount(raw.lifetime.podiums);
    profile.lifetime.crashes = toCount(raw.lifetime.crashes);
    profile.lifetime.totalDistanceKm = toMeasure(raw.lifetime.totalDistanceKm);
    profile.lifetime.totalPlaySeconds = toMeasure(raw.lifetime.totalPlaySeconds);
    profile.lifetime.bestScore = toCount(raw.lifetime.bestScore);
  }
  if (isPlainObject(raw.bikes)) {
    BIKE_IDS.forEach((id) => {
      if (isPlainObject(raw.bikes[id])) {
        profile.bikes[id].bestTime = toBestTime(raw.bikes[id].bestTime);
        profile.bikes[id].bestScore = toCount(raw.bikes[id].bestScore);
      }
    });
  }
  profile.bestTime = toBestTime(raw.bestTime);
  profile.laps = sanitizeLaps(raw.laps);
  return profile;
}

function readLegacyValue(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

// Seed a fresh profile from the pre-Phase-1 loose keys.
function migrateLegacyProfile() {
  const profile = defaultProfile();
  const score = Number(readLegacyValue(LEGACY_KEYS.bestScore));
  if (Number.isSafeInteger(score) && score > 0) {
    profile.lifetime.bestScore = score;
  }
  profile.bestTime = toBestTime(readLegacyValue(LEGACY_KEYS.bestTime));
  const bike = readLegacyValue(LEGACY_KEYS.selectedBike);
  if (BIKE_IDS.includes(bike)) {
    profile.selectedBike = bike;
  }
  return profile;
}

function removeLegacyKeys() {
  try {
    Object.values(LEGACY_KEYS).forEach((key) => window.localStorage.removeItem(key));
  } catch (error) {
    // Non-fatal: stale legacy keys are ignored once a v1 profile exists.
  }
}

let memoryProfile = null;
let storageAvailable = null;

function probeStorage() {
  if (storageAvailable !== null) return storageAvailable;
  try {
    const probeKey = `${PROFILE_STORAGE_KEY}-probe`;
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    storageAvailable = true;
  } catch (error) {
    storageAvailable = false;
  }
  return storageAvailable;
}

export function loadProfile() {
  if (memoryProfile) return memoryProfile;
  if (probeStorage()) {
    try {
      const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw !== null) {
        memoryProfile = sanitizeProfile(JSON.parse(raw));
        return memoryProfile;
      }
    } catch (error) {
      console.error('Unable to read the saved rider profile; starting fresh.', error);
    }
  }
  memoryProfile = migrateLegacyProfile();
  saveProfile(memoryProfile);
  removeLegacyKeys();
  return memoryProfile;
}

export function saveProfile(profile) {
  memoryProfile = profile;
  if (!probeStorage()) return false;
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    return true;
  } catch (error) {
    console.error('Unable to save the rider profile.', error);
    return false;
  }
}

// Mutate + persist in one call. Returns true when the save reached
// storage (false when running on the in-memory fallback).
export function updateProfile(mutator) {
  const profile = loadProfile();
  mutator(profile);
  return saveProfile(profile);
}

export function resetProfile() {
  memoryProfile = defaultProfile();
  saveProfile(memoryProfile);
  return memoryProfile;
}

// Replace the profile wholesale (import). Sanitizes first.
export function replaceProfile(raw) {
  memoryProfile = sanitizeProfile(raw);
  saveProfile(memoryProfile);
  return memoryProfile;
}
