const KEY_PROGRESS = 'sudoku_progress';
const KEY_LANG = 'sudoku_lang';
const KEY_SOUND = 'sudoku_sound';

let memProgress = {};

function safeParse(json, fallback) {
  try {
    return JSON.parse(json);
  } catch {
    return fallback;
  }
}

export function getProgress() {
  let disk = {};
  try {
    const raw = localStorage.getItem(KEY_PROGRESS);
    disk = safeParse(raw || '{}', {});
  } catch {
    /* localStorage unavailable */
  }
  return Object.assign({}, disk, memProgress);
}

export function saveLevelProgress(levelId, data) {
  const p = getProgress();
  const prev = p[levelId] || {};
  const entry = {
    completed: true,
    stars: Math.max(prev.stars || 0, data.stars || 0),
    bestTime:
      data.time != null
        ? prev.bestTime == null
          ? data.time
          : Math.min(prev.bestTime, data.time)
        : prev.bestTime,
  };
  memProgress[levelId] = entry;
  try {
    p[levelId] = entry;
    localStorage.setItem(KEY_PROGRESS, JSON.stringify(p));
  } catch {
    /* localStorage may be unavailable; in-memory fallback keeps the session working */
  }
}

export function getLevelRecord(levelId) {
  return getProgress()[levelId] || null;
}

export function isLevelUnlocked(levelId) {
  if (levelId <= 1) return true;
  const prev = getLevelRecord(levelId - 1);
  return !!(prev && prev.completed);
}

export function isWorldUnlocked(worldIndex) {
  if (worldIndex === 0) return true;
  if (worldIndex === 1) {
    const r = getLevelRecord(4);
    return !!(r && r.completed);
  }
  if (worldIndex === 2) {
    const r = getLevelRecord(7);
    return !!(r && r.completed);
  }
  return false;
}

export function getLang() {
  try {
    return localStorage.getItem(KEY_LANG) || 'en';
  } catch {
    return 'en';
  }
}

export function setLang(lang) {
  try {
    localStorage.setItem(KEY_LANG, lang);
  } catch {
    /* ignore */
  }
}

export function getSoundEnabled() {
  try {
    const v = localStorage.getItem(KEY_SOUND);
    if (v === null) return true;
    return v === 'true';
  } catch {
    return true;
  }
}

export function setSoundEnabled(on) {
  try {
    localStorage.setItem(KEY_SOUND, String(on));
  } catch {
    /* ignore */
  }
}

export function resetAllProgress() {
  memProgress = {};
  try {
    localStorage.removeItem(KEY_PROGRESS);
  } catch {
    /* ignore */
  }
}
