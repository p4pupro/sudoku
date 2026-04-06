import { getLang, setLang } from './storage.js';

const STRINGS = {
  en: {
    tagline: 'Learn step by step — from tiny squares to big puzzles!',
    play: 'Play',
    settings: 'Settings',
    choose_level: 'Choose a level',
    world_beginner: 'Beginner',
    world_explorer: 'Explorer',
    world_champion: 'Champion',
    level_locked: 'Locked',
    hints_left: 'Hints',
    erase: 'Erase',
    hint: 'Hint',
    undo: 'Undo',
    pencil: 'Notes',
    tutorial_drag: 'Drag a number into a square!',
    tutorial_tap: 'Tap a square, then pick a number!',
    sound_effects: 'Sound effects',
    reset_progress: 'Reset progress',
    you_did_it: 'You did it!',
    great_job: 'Great job!',
    next_level: 'Next level',
    replay: 'Replay',
    confirm_reset: 'Reset all stars and progress?',
    level: 'Level',
  },
  es: {
    tagline: '¡Aprende paso a paso — de cuadrados chicos a puzzles grandes!',
    play: 'Jugar',
    settings: 'Ajustes',
    choose_level: 'Elige un nivel',
    world_beginner: 'Principiante',
    world_explorer: 'Explorador',
    world_champion: 'Campeón',
    level_locked: 'Bloqueado',
    hints_left: 'Pistas',
    erase: 'Borrar',
    hint: 'Pista',
    undo: 'Deshacer',
    pencil: 'Notas',
    tutorial_drag: '¡Arrastra un número al cuadrado!',
    tutorial_tap: '¡Toca un cuadrado y luego elige un número!',
    sound_effects: 'Sonidos',
    reset_progress: 'Borrar progreso',
    you_did_it: '¡Lo lograste!',
    great_job: '¡Muy bien!',
    next_level: 'Siguiente nivel',
    replay: 'Repetir',
    confirm_reset: '¿Borrar todas las estrellas y el progreso?',
    level: 'Nivel',
  },
};

let currentLang = getLang();

export function t(key) {
  const pack = STRINGS[currentLang] || STRINGS.en;
  return pack[key] ?? STRINGS.en[key] ?? key;
}

export function getCurrentLang() {
  return currentLang;
}

export function setLanguage(lang) {
  if (lang !== 'en' && lang !== 'es') return;
  currentLang = lang;
  setLang(lang);
}

export function applyI18nToDom(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
}

export function updateLangToggleUI() {
  document.querySelectorAll('.lang-toggle__btn').forEach((btn) => {
    const l = btn.getAttribute('data-lang');
    const active = l === currentLang;
    btn.classList.toggle('lang-toggle__btn--active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}
