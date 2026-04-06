const KEY_PROGRESS = 'sudoku_progress';
const KEY_LANG = 'sudoku_lang';
const KEY_SOUND = 'sudoku_sound';

function safeParse(json, fallback) {
  try {
    return JSON.parse(json);
  } catch {
    return fallback;
  }
}

export function getProgress() {
  const raw = localStorage.getItem(KEY_PROGRESS);
  return safeParse(raw || '{}', {});
}

export function saveLevelProgress(levelId, data) {
  const p = getProgress();
  const prev = p[levelId] || {};
  p[levelId] = {
    completed: true,
    stars: Math.max(prev.stars || 0, data.stars || 0),
    bestTime:
      data.time != null
        ? prev.bestTime == null
          ? data.time
          : Math.min(prev.bestTime, data.time)
        : prev.bestTime,
  };
  localStorage.setItem(KEY_PROGRESS, JSON.stringify(p));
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
  return localStorage.getItem(KEY_LANG) || 'en';
}

export function setLang(lang) {
  localStorage.setItem(KEY_LANG, lang);
}

export function getSoundEnabled() {
  const v = localStorage.getItem(KEY_SOUND);
  if (v === null) return true;
  return v === 'true';
}

export function setSoundEnabled(on) {
  localStorage.setItem(KEY_SOUND, String(on));
}

export function resetAllProgress() {
  localStorage.removeItem(KEY_PROGRESS);
}
