import {
  generateFullSolution,
  makePuzzle,
  getConflicts,
  isSolvedUser,
  makeGivenMask,
} from './engine.js';
import { LEVELS, WORLDS, getLevel, starsFromHintsUsed } from './levels.js';
import {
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

/** @type {HTMLElement | null} */
let boardEl;
let numpadEl;
let gameState = null;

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

function startLevel(levelId) {
  const level = getLevel(levelId);
  if (!isLevelUnlocked(levelId)) return;

  const solution = generateFullSolution(level.size, level.boxRows, level.boxCols);
  if (!solution) return;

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
    undoStack: [],
    hintsUsed: 0,
    hintsLeft: level.hintsPerPuzzle,
    pencil: emptyPencil(level.size),
    pencilMode: false,
  };

  boardEl = $('sudoku-board');
  numpadEl = $('numpad');
  if (!boardEl || !numpadEl) return;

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
  buildNumpad(numpadEl, level.size, (n) => placeNumber(n));
  resizeBoard();
  refreshBoard();

  const label = $('game-level-label');
  if (label) label.textContent = `${t('level')} ${levelId}`;

  updateHintUI();
  syncSoundIcon(isSoundOn());
  const tut = $('tutorial-hint');
  if (tut) {
    tut.hidden = level.hintTier !== 'full';
    applyI18nToDom(tut.parentElement || document);
  }

  showScreen('screen-game');
}

function resizeBoard() {
  if (!gameState || !boardEl) return;
  const px = computeCellPx(gameState.level.size);
  setBoardCellSize(boardEl, px);
}

function updateHintUI() {
  const wrap = $('hint-count-wrap');
  const cnt = $('hint-count');
  const btn = $('btn-hint');
  if (!gameState) return;
  const unlimited = gameState.level.hintsPerPuzzle > 50;
  if (wrap) wrap.hidden = unlimited;
  if (cnt && !unlimited) cnt.textContent = String(Math.max(0, gameState.hintsLeft));
  if (btn) {
    btn.disabled = !unlimited && gameState.hintsLeft <= 0;
  }
}

function refreshBoard() {
  if (!gameState || !boardEl) return;
  const { grid, givenMask, level, selected, pencil } = gameState;
  const conflicts = getConflicts(grid, level.size, level.boxRows, level.boxCols);
  const showCand =
    showCandidatesTier(level.hintTier) && !gameState.pencilMode;
  const candMap =
    showCand && selected
      ? allCandidatesMap(grid, givenMask, level.size, level.boxRows, level.boxCols)
      : showCand
        ? allCandidatesMap(grid, givenMask, level.size, level.boxRows, level.boxCols)
        : null;

  let pulse = null;
  if (pulseEasiestTier(level.hintTier) && !gameState.pencilMode) {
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
}

function pushUndo() {
  if (!gameState) return;
  gameState.undoStack.push({
    grid: gameState.grid.map((row) => row.slice()),
    pencil: gameState.pencil.map((row) =>
      row.map((s) => new Set(s))
    ),
  });
  if (gameState.undoStack.length > 40) gameState.undoStack.shift();
}

function placeNumber(n) {
  if (!gameState || !boardEl) return;
  const { grid, givenMask, solution, level, selected } = gameState;
  if (!selected) {
    sounds.tap();
    return;
  }
  const { r, c } = selected;
  if (givenMask[r][c]) return;

  if (gameState.pencilMode) {
    pushUndo();
    sounds.tap();
    if (grid[r][c] !== 0) return;
    const set = gameState.pencil[r][c];
    if (set.has(n)) set.delete(n);
    else set.add(n);
    refreshBoard();
    return;
  }

  if (grid[r][c] === solution[r][c] && grid[r][c] === n) return;

  if (n !== solution[r][c]) {
    sounds.error();
    shakeCell(boardEl, r, c);
    return;
  }

  pushUndo();
  sounds.place();
  grid[r][c] = n;
  gameState.pencil[r][c].clear();
  popCell(boardEl, r, c);
  refreshBoard();

  if (
    isSolvedUser(grid, solution) &&
    getConflicts(grid, level.size, level.boxRows, level.boxCols).size === 0
  ) {
    onWin();
  }
}

function onWin() {
  if (!gameState) return;
  sounds.complete();
  const level = gameState.level;
  const stars = starsFromHintsUsed(
    gameState.hintsUsed,
    level.hintsPerPuzzle,
    level.hintTier
  );
  saveLevelProgress(gameState.levelId, { stars, time: null });

  const overlay = $('win-overlay');
  const starsEl = $('win-stars');
  const btnNext = $('btn-next-level');
  if (starsEl) {
    starsEl.querySelectorAll('.win-star').forEach((el, i) => {
      const lit = i < stars;
      el.classList.toggle('win-star--lit', lit);
      el.style.transitionDelay = lit ? `${i * 0.12}s` : '0s';
    });
  }
  if (btnNext) {
    btnNext.hidden = gameState.levelId >= LEVELS.length;
  }
  if (overlay) {
    overlay.hidden = false;
    applyI18nToDom(overlay);
    const canvas = $('confetti-canvas');
    if (canvas) {
      canvas.width = overlay.clientWidth;
      canvas.height = overlay.clientHeight;
      runConfetti(canvas);
    }
    setTimeout(() => sounds.star(), 400);
  }
}

function closeWin() {
  const overlay = $('win-overlay');
  if (overlay) overlay.hidden = true;
}

function eraseCell() {
  if (!gameState || !boardEl) return;
  const { grid, givenMask, selected } = gameState;
  if (!selected) return;
  const { r, c } = selected;
  if (givenMask[r][c]) return;
  pushUndo();
  sounds.tap();
  grid[r][c] = 0;
  gameState.pencil[r][c].clear();
  refreshBoard();
}

function doHint() {
  if (!gameState || !boardEl) return;
  const { grid, givenMask, solution, level } = gameState;
  if (level.hintsPerPuzzle <= 50 && gameState.hintsLeft <= 0) return;

  const empties = [];
  for (let r = 0; r < level.size; r++) {
    for (let c = 0; c < level.size; c++) {
      if (!givenMask[r][c] && grid[r][c] === 0) empties.push([r, c]);
    }
  }
  if (!empties.length) return;

  if (level.hintsPerPuzzle <= 50) {
    gameState.hintsLeft--;
    gameState.hintsUsed++;
  } else {
    gameState.hintsUsed++;
  }

  sounds.hint();
  const pick = empties[Math.floor(Math.random() * empties.length)];
  const [r, c] = pick;
  pushUndo();
  grid[r][c] = solution[r][c];
  gameState.pencil[r][c].clear();
  gameState.selected = { r, c };
  popCell(boardEl, r, c);
  updateHintUI();
  refreshBoard();

  if (
    isSolvedUser(grid, solution) &&
    getConflicts(grid, level.size, level.boxRows, level.boxCols).size === 0
  ) {
    onWin();
  }
}

function doUndo() {
  if (!gameState || !gameState.undoStack.length) return;
  sounds.tap();
  const prev = gameState.undoStack.pop();
  gameState.grid = prev.grid;
  gameState.pencil = prev.pencil;
  refreshBoard();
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
    gameState = null;
    showScreen('screen-levels');
    refreshWorldTabs();
    renderLevelCards(currentWorldTab());
  });

  $('btn-home-header')?.addEventListener('click', () => {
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

  $('btn-erase')?.addEventListener('click', () => eraseCell());
  $('btn-hint')?.addEventListener('click', () => doHint());
  $('btn-undo')?.addEventListener('click', () => doUndo());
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

  $('btn-next-level')?.addEventListener('click', () => {
    closeWin();
    refreshWorldTabs();
    if (gameState && gameState.levelId < LEVELS.length) {
      startLevel(gameState.levelId + 1);
    }
  });

  $('btn-replay')?.addEventListener('click', () => {
    closeWin();
    if (gameState) startLevel(gameState.levelId);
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
        updateHintUI();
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
  btn.querySelector('.icon-sound-on')?.toggleAttribute('hidden', !on);
  btn.querySelector('.icon-sound-off')?.toggleAttribute('hidden', on);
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
