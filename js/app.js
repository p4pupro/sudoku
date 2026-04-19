import {
  generateFullSolution,
  makePuzzle,
  getConflicts,
  isSolvedUser,
  makeGivenMask,
} from './engine.js';
import { LEVELS, WORLDS, getLevel, starsFromHintsUsed } from './levels.js';
import {
  saveLevelProgress,
  getLevelRecord,
  isLevelUnlocked,
  isWorldUnlocked,
  getSoundEnabled,
  setSoundEnabled,
  resetAllProgress,
} from './storage.js';
import {
  t,
  setLanguage,
  getCurrentLang,
  applyI18nToDom,
  updateLangToggleUI,
} from './i18n.js';
import {
  showCandidatesTier,
  pulseEasiestTier,
  findEasiestEmptyCell,
  allCandidatesMap,
} from './hints.js';
import { sounds, toggleSound, isSoundOn, unlockAudio } from './audio.js';
import { runConfetti } from './confetti.js';
import {
  buildBoard,
  buildNumpad,
  updateBoardDisplay,
  highlightPeers,
  shakeCell,
  popCell,
  setBoardCellSize,
  computeCellPx,
} from './renderer.js';
import { attachNumberDrag } from './dragNumber.js';

let lastClickAt = 0;
document.addEventListener(
  'click',
  (e) => {
    const target = e.target.closest('button, [role="button"]');
    if (!target) return;
    const now = Date.now();
    if (now - lastClickAt < 350) {
      e.stopImmediatePropagation();
      e.preventDefault();
      return;
    }
    lastClickAt = now;
  },
  true
);

let lastTouchEnd = 0;
document.addEventListener(
  'touchend',
  (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 350) {
      e.preventDefault();
    }
    lastTouchEnd = now;
  },
  { passive: false }
);

/** @type {HTMLElement | null} */
let boardEl;
let numpadEl;
let gameState = null;
/** @type {(() => void) | null} */
let detachNumberDrag = null;

function $(id) {
  const el = document.getElementById(id);
  return el;
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => {
    const active = s.id === id;
    s.hidden = !active;
    s.classList.toggle('screen--active', active);
  });
  const homeHeader = $('btn-home-header');
  if (homeHeader) {
    homeHeader.hidden = id === 'screen-home';
  }
}

function emptyPencil(size) {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => new Set())
  );
}

function startLevel(levelId, { skipUnlockCheck = false } = {}) {
  const level = getLevel(levelId);
  if (!skipUnlockCheck && !isLevelUnlocked(levelId)) return false;

  let solution = null;
  for (let i = 0; i < 3 && !solution; i++) {
    solution = generateFullSolution(level.size, level.boxRows, level.boxCols);
  }
  if (!solution) return false;

  const attempts = level.size === 9 && level.emptyMax > 40 ? 250 : 120;
  const { puzzle, solution: sol } = makePuzzle(
    solution,
    level.size,
    level.boxRows,
    level.boxCols,
    level.emptyMin,
    level.emptyMax,
    { strictUnique: true, maxAttempts: attempts }
  );

  const givenMask = makeGivenMask(puzzle);
  const grid = puzzle.map((row) => row.slice());

  gameState = {
    levelId,
    level,
    grid,
    givenMask,
    solution: sol,
    selected: null,
    boardHelpOn: false,
    pencil: emptyPencil(level.size),
    pencilMode: false,
    winShown: false,
  };

  boardEl = $('sudoku-board');
  numpadEl = $('numpad');
  if (!boardEl || !numpadEl) return false;

  if (detachNumberDrag) {
    detachNumberDrag();
    detachNumberDrag = null;
  }

  const onCell = (r, c) => {
    if (gameState.givenMask[r][c]) {
      sounds.tap();
      gameState.selected = { r, c };
      refreshBoard();
      return;
    }
    sounds.tap();
    gameState.selected = { r, c };
    highlightPeers(boardEl, level.size, level.boxRows, level.boxCols, r, c, true);
    refreshBoard();
  };

  buildBoard(boardEl, level.size, level.boxRows, level.boxCols, onCell);
  buildNumpad(numpadEl, level.size);
  detachNumberDrag = attachNumberDrag(numpadEl, {
    onDragStart: () => sounds.tap(),
    onDrop: (r, c, n) => applyNumberAt(r, c, n),
  });
  resizeBoard();
  syncHintButton();
  refreshBoard();

  const label = $('game-level-label');
  if (label) label.textContent = `${t('level')} ${levelId}`;

  syncSoundIcon(isSoundOn());
  const tut = $('tutorial-hint');
  if (tut) {
    tut.hidden = false;
    applyI18nToDom(tut.parentElement || document);
  }

  const pencilBtn = $('btn-pencil');
  if (pencilBtn) pencilBtn.classList.toggle('btn--active', false);

  showScreen('screen-game');
  return true;
}

function resizeBoard() {
  if (!gameState || !boardEl) return;
  const px = computeCellPx(gameState.level.size);
  setBoardCellSize(boardEl, px);
}

function syncHintButton() {
  const btn = $('btn-hint');
  if (btn && gameState) {
    btn.classList.toggle('btn--active', gameState.boardHelpOn);
  }
}

function toggleBoardHelp() {
  if (!gameState) return;
  gameState.boardHelpOn = !gameState.boardHelpOn;
  if (gameState.boardHelpOn) sounds.hint();
  else sounds.tap();
  syncHintButton();
  refreshBoard();
}

function checkWinIfSolved() {
  if (!gameState || gameState.winShown || !boardEl) return;
  const { grid, solution } = gameState;
  if (!isSolvedUser(grid, solution)) return;
  onWin();
}

function refreshBoard() {
  if (!gameState || !boardEl) return;
  const { grid, givenMask, level, selected, pencil } = gameState;
  const conflicts = getConflicts(grid, level.size, level.boxRows, level.boxCols);
  const help =
    gameState.boardHelpOn && !gameState.pencilMode;
  const showCand = help && showCandidatesTier(level.hintTier);
  const candMap = showCand
    ? allCandidatesMap(grid, givenMask, level.size, level.boxRows, level.boxCols)
    : null;

  let pulse = null;
  if (help && pulseEasiestTier(level.hintTier)) {
    const ez = findEasiestEmptyCell(
      grid,
      givenMask,
      level.size,
      level.boxRows,
      level.boxCols
    );
    if (ez) pulse = { r: ez.r, c: ez.c };
  }

  updateBoardDisplay(
    boardEl,
    grid,
    givenMask,
    pencil,
    level.size,
    selected,
    conflicts,
    candMap,
    showCand,
    pulse
  );

  if (selected) {
    highlightPeers(
      boardEl,
      level.size,
      level.boxRows,
      level.boxCols,
      selected.r,
      selected.c,
      true
    );
  } else {
    highlightPeers(boardEl, level.size, level.boxRows, level.boxCols, 0, 0, false);
  }

  checkWinIfSolved();
}

function applyNumberAt(r, c, n) {
  if (!gameState || !boardEl) return;
  const { grid, givenMask, solution, level } = gameState;
  if (givenMask[r][c]) return;

  if (gameState.pencilMode) {
    sounds.tap();
    if (grid[r][c] !== 0) return;
    const set = gameState.pencil[r][c];
    if (set.has(n)) set.delete(n);
    else set.add(n);
    refreshBoard();
    return;
  }

  if (grid[r][c] === solution[r][c] && grid[r][c] === n) {
    gameState.selected = { r, c };
    highlightPeers(boardEl, level.size, level.boxRows, level.boxCols, r, c, true);
    refreshBoard();
    return;
  }

  if (n !== solution[r][c]) {
    sounds.error();
    shakeCell(boardEl, r, c);
    return;
  }

  sounds.place();
  grid[r][c] = n;
  gameState.pencil[r][c].clear();
  gameState.selected = { r, c };
  highlightPeers(boardEl, level.size, level.boxRows, level.boxCols, r, c, true);
  popCell(boardEl, r, c);
  refreshBoard();
}

let winTimer = null;

function cancelWinTimer() {
  if (winTimer) {
    clearTimeout(winTimer);
    winTimer = null;
  }
  const overlay = $('win-overlay');
  if (overlay) overlay.hidden = true;
}

function onWin() {
  if (!gameState || gameState.winShown) return;
  gameState.winShown = true;

  const levelId = gameState.levelId;
  const level = gameState.level;
  const stars = starsFromHintsUsed(0, level.hintsPerPuzzle, level.hintTier);

  saveLevelProgress(levelId, { stars, time: null });

  try { sounds.complete(); } catch (_) { /* ignore */ }
  setTimeout(() => { try { sounds.star(); } catch (_) { /* ignore */ } }, 400);

  const overlay = $('win-overlay');
  if (overlay) {
    const textEl = $('win-text');
    if (textEl) {
      textEl.style.animation = 'none';
      void textEl.offsetWidth;
      textEl.style.animation = '';
    }
    overlay.hidden = false;
    applyI18nToDom(overlay);
    const canvas = $('confetti-canvas');
    if (canvas) {
      canvas.width = overlay.clientWidth;
      canvas.height = overlay.clientHeight;
      try { runConfetti(canvas); } catch (_) { /* ignore */ }
    }
  }

  if (winTimer) clearTimeout(winTimer);
  winTimer = setTimeout(() => {
    winTimer = null;
    if (overlay) overlay.hidden = true;
    try {
      const nextId = levelId + 1;
      const hasNext = LEVELS.some((l) => l.id === nextId);
      if (hasNext) {
        if (!startLevel(nextId, { skipUnlockCheck: true })) {
          if (!startLevel(nextId, { skipUnlockCheck: true })) {
            refreshWorldTabs();
            showScreen('screen-levels');
            renderLevelCards(currentWorldTab());
          }
        }
      } else {
        startLevel(levelId, { skipUnlockCheck: true });
      }
    } catch (_) {
      refreshWorldTabs();
      showScreen('screen-levels');
      renderLevelCards(currentWorldTab());
    }
  }, 3200);
}

function refreshWorldTabs() {
  document.querySelectorAll('.world-tab').forEach((tab) => {
    const w = +tab.getAttribute('data-world');
    const ok = isWorldUnlocked(w);
    tab.disabled = !ok;
    tab.classList.toggle('world-tab--disabled', !ok);
  });
}

function renderLevelCards(worldIndex) {
  const container = $('level-cards');
  if (!container) return;
  container.innerHTML = '';
  const range = WORLDS[worldIndex].levelRange;
  const lockedWorld = !isWorldUnlocked(worldIndex);

  for (let i = range[0]; i <= range[1]; i++) {
    const level = LEVELS[i];
    const id = level.id;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'level-card';

    const unlocked = !lockedWorld && isLevelUnlocked(id);
    card.disabled = !unlocked;
    if (!unlocked) card.classList.add('level-card--locked');

    const rec = getLevelRecord(id);
    const stars = rec?.stars || 0;

    card.innerHTML = `
      <span class="level-card__num">${t('level')} ${id}</span>
      <span class="level-card__stars" aria-hidden="true">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
    `;
    if (!unlocked) {
      card.innerHTML += `<span class="level-card__lock">${t('level_locked')}</span>`;
    }

    card.addEventListener('click', () => {
      if (!unlocked) return;
      unlockAudio();
      startLevel(id);
    });
    container.appendChild(card);
  }
}

function bindUI() {
  $('btn-play')?.addEventListener('click', () => {
    unlockAudio();
    showScreen('screen-levels');
    refreshWorldTabs();
    renderLevelCards(0);
    document.querySelectorAll('.world-tab').forEach((t, i) => {
      t.classList.toggle('world-tab--active', i === 0);
      t.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    });
  });

  $('btn-settings')?.addEventListener('click', () => {
    showScreen('screen-settings');
    const cb = $('setting-sound');
    if (cb) cb.checked = getSoundEnabled();
  });

  $('btn-back-levels')?.addEventListener('click', () => showScreen('screen-home'));
  $('btn-back-settings')?.addEventListener('click', () => showScreen('screen-home'));
  $('btn-back-game')?.addEventListener('click', () => {
    cancelWinTimer();
    if (detachNumberDrag) {
      detachNumberDrag();
      detachNumberDrag = null;
    }
    gameState = null;
    showScreen('screen-levels');
    refreshWorldTabs();
    renderLevelCards(currentWorldTab());
  });

  $('btn-home-header')?.addEventListener('click', () => {
    cancelWinTimer();
    if (detachNumberDrag) {
      detachNumberDrag();
      detachNumberDrag = null;
    }
    gameState = null;
    showScreen('screen-home');
  });

  document.querySelectorAll('.world-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const w = +tab.getAttribute('data-world');
      if (!isWorldUnlocked(w)) {
        sounds.tap();
        return;
      }
      document.querySelectorAll('.world-tab').forEach((x) => {
        const active = x === tab;
        x.classList.toggle('world-tab--active', active);
        x.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      renderLevelCards(w);
    });
  });

  $('btn-hint')?.addEventListener('click', () => toggleBoardHelp());
  $('btn-pencil')?.addEventListener('click', () => {
    if (!gameState) return;
    gameState.pencilMode = !gameState.pencilMode;
    const b = $('btn-pencil');
    if (b) b.classList.toggle('btn--active', gameState.pencilMode);
    sounds.tap();
    refreshBoard();
  });

  $('btn-sound')?.addEventListener('click', () => {
    const on = toggleSound();
    syncSoundIcon(on);
    setSoundEnabled(on);
  });

  $('setting-sound')?.addEventListener('change', (e) => {
    const on = e.target.checked;
    setSoundEnabled(on);
    syncSoundIcon(on);
  });

  $('btn-reset-progress')?.addEventListener('click', () => {
    if (confirm(t('confirm_reset'))) {
      resetAllProgress();
      sounds.tap();
    }
  });

  document.getElementById('lang-toggle')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.lang-toggle__btn');
    if (!btn) return;
    const lang = btn.getAttribute('data-lang');
    if (lang === 'en' || lang === 'es') {
      setLanguage(lang);
      updateLangToggleUI();
      applyI18nToDom(document);
      if (gameState) {
        const label = $('game-level-label');
        if (label) label.textContent = `${t('level')} ${gameState.levelId}`;
      }
    }
  });

  window.addEventListener('resize', () => resizeBoard());
}

function currentWorldTab() {
  const tab = document.querySelector('.world-tab--active');
  if (!tab) return 0;
  return +tab.getAttribute('data-world');
}

function syncSoundIcon(on) {
  const btn = $('btn-sound');
  if (!btn) return;
  btn.querySelector('.icon-sound-on')?.classList.toggle('sound-icon--hidden', !on);
  btn.querySelector('.icon-sound-off')?.classList.toggle('sound-icon--hidden', on);
}

function init() {
  setLanguage(getCurrentLang());
  applyI18nToDom(document);
  updateLangToggleUI();
  syncSoundIcon(isSoundOn());
  bindUI();
  showScreen('screen-home');
  refreshWorldTabs();
}

init();
