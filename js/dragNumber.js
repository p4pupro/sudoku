const NUM_CLASSES = [
  '',
  'num--1',
  'num--2',
  'num--3',
  'num--4',
  'num--5',
  'num--6',
  'num--7',
  'num--8',
  'num--9',
];

/**
 * Pointer drag from numpad buttons onto board cells.
 * @param {HTMLElement} numpadEl
 * @param {{ onDrop: (r: number, c: number, n: number) => void, onDragStart?: () => void }} options
 * @returns {() => void} teardown
 */
export function attachNumberDrag(numpadEl, options) {
  const { onDrop, onDragStart } = options;
  let ghost = null;
  let value = null;
  let active = false;

  function cleanupGhost() {
    if (ghost) {
      ghost.remove();
      ghost = null;
    }
    value = null;
    active = false;
  }

  function moveGhost(clientX, clientY) {
    if (!ghost) return;
    ghost.style.left = `${clientX}px`;
    ghost.style.top = `${clientY}px`;
  }

  function onMove(e) {
    if (!active) return;
    e.preventDefault();
    moveGhost(e.clientX, e.clientY);
  }

  function onUp(e) {
    if (!active) return;
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onUp);

    const x = e.clientX;
    const y = e.clientY;
    if (ghost) ghost.style.visibility = 'hidden';
    let target = document.elementFromPoint(x, y);
    if (ghost) ghost.style.visibility = 'visible';

    let cell = target;
    while (cell && !cell.classList?.contains('cell')) {
      cell = cell.parentElement;
    }

    if (cell != null && value != null) {
      const r = +cell.dataset.r;
      const c = +cell.dataset.c;
      if (!Number.isNaN(r) && !Number.isNaN(c)) {
        onDrop(r, c, value);
      }
    }

    cleanupGhost();
  }

  function onDown(e) {
    const btn = e.target.closest('.numpad-btn');
    if (!btn || !numpadEl.contains(btn)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();

    active = true;
    value = +btn.dataset.n;
    if (Number.isNaN(value)) {
      active = false;
      return;
    }

    onDragStart?.();

    ghost = document.createElement('div');
    ghost.className = `drag-ghost ${NUM_CLASSES[value] || ''}`;
    ghost.textContent = String(value);
    ghost.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ghost);
    moveGhost(e.clientX, e.clientY);

    document.addEventListener('pointermove', onMove, { passive: false });
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
  }

  numpadEl.addEventListener('pointerdown', onDown);

  return function teardown() {
    numpadEl.removeEventListener('pointerdown', onDown);
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onUp);
    cleanupGhost();
  };
}
