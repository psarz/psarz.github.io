// Phase 2 cloud client: talks to the self-hosted Race Day server
// (server/app.py). Everything here is best-effort — when the server is
// unreachable the game silently falls back to the local profile.
//
// API base resolution order:
//   1. window.RACE_DAY_API_BASE (set before game.js loads)
//   2. localStorage 'bps-race-day-api-base'
//   3. same origin (when the game itself is served by app.py)
//   4. http://127.0.0.1:8787 (local dev default)

const TOKEN_KEY = 'bps-race-day-cloud-token';
const USER_KEY = 'bps-race-day-cloud-user';
const API_BASE_KEY = 'bps-race-day-api-base';
const DEFAULT_API_BASE = 'http://127.0.0.1:8787';
const REQUEST_TIMEOUT_MS = 8000;

function storageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage unavailable (private mode etc.) — cloud stays disabled.
  }
}

export function getApiBase() {
  if (typeof window !== 'undefined' && window.RACE_DAY_API_BASE) {
    return String(window.RACE_DAY_API_BASE).replace(/\/+$/, '');
  }
  const stored = storageGet(API_BASE_KEY);
  if (stored) return stored.replace(/\/+$/, '');
  if (typeof location !== 'undefined' && location.protocol.startsWith('http')) {
    return location.origin;
  }
  return DEFAULT_API_BASE;
}

export function setApiBase(url) {
  const clean = (url || '').trim().replace(/\/+$/, '');
  storageSet(API_BASE_KEY, clean || null);
}

export function getCloudUser() {
  return storageGet(USER_KEY) || '';
}

export function isSignedIn() {
  return Boolean(storageGet(TOKEN_KEY));
}

function authHeaders() {
  const token = storageGet(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, { method = 'GET', body = null, auth = false } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${getApiBase()}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(auth ? authHeaders() : {})
      },
      body: body ? JSON.stringify(body) : null,
      signal: controller.signal
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || `Server error ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

function storeSession(data) {
  storageSet(TOKEN_KEY, data.token || null);
  storageSet(USER_KEY, data.username || '');
}

export async function register(username, password) {
  const data = await request('/api/register', {
    method: 'POST',
    body: { username, password }
  });
  storeSession(data);
  return data.username;
}

export async function login(username, password) {
  const data = await request('/api/login', {
    method: 'POST',
    body: { username, password }
  });
  storeSession(data);
  return data.username;
}

export async function logout() {
  try {
    await request('/api/logout', { method: 'POST', auth: true });
  } catch {
    // Server unreachable — clear the local session anyway.
  }
  storageSet(TOKEN_KEY, null);
  storageSet(USER_KEY, '');
}

export async function fetchMyProfile() {
  return request('/api/me', { auth: true });
}

export async function pushProfile(profile) {
  return request('/api/profile', {
    method: 'PUT',
    body: { profile },
    auth: true
  });
}

export async function submitLap({ bike, timeMs, position }) {
  return request('/api/laps', {
    method: 'POST',
    body: { bike, timeMs, position },
    auth: true
  });
}

export async function fetchLeaderboard() {
  const data = await request('/api/leaderboard');
  return Array.isArray(data.entries) ? data.entries : [];
}

export async function checkHealth() {
  return request('/api/health');
}
