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

export function computeCellPx(size) {
  const vw = Math.min(window.innerWidth - 24, 560);
  const max = size === 4 ? 92 : size === 6 ? 72 : 52;
  const min = size === 4 ? 56 : size === 6 ? 44 : 34;
  const raw = Math.floor((vw - 8) / size);
  return Math.max(min, Math.min(max, raw));
}

export function buildBoard(container, size, boxRows, boxCols, onCellPointer) {
  container.innerHTML = '';
  container.dataset.size = String(size);
  container.style.setProperty('--s', String(size));
  container.style.setProperty('--box-rows', String(boxRows));
  container.style.setProperty('--box-cols', String(boxCols));
  container.className = 'sudoku-board';
  container.style.gridTemplateColumns = `repeat(${size}, var(--cell, 44px))`;
  container.style.gridTemplateRows = `repeat(${size}, var(--cell, 44px))`;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.r = String(r);
      cell.dataset.c = String(c);
      cell.setAttribute('role', 'gridcell');
      const thickT = r % boxRows === 0 ? ' cell--thick-t' : '';
      const thickL = c % boxCols === 0 ? ' cell--thick-l' : '';
      cell.className = `cell${thickT}${thickL}`;

      const val = document.createElement('span');
      val.className = 'cell-value';
      val.setAttribute('aria-hidden', 'true');

      const cand = document.createElement('div');
      cand.className = 'cell-candidates';

      cell.appendChild(val);
      cell.appendChild(cand);
      cell.addEventListener('click', () => onCellPointer(r, c));
      cell.addEventListener(
        'keydown',
        (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onCellPointer(r, c);
          }
        }
      );
      cell.tabIndex = 0;
      container.appendChild(cell);
    }
  }
}

export function setBoardCellSize(container, px) {
  container.style.setProperty('--cell', `${px}px`);
}

export function buildNumpad(container, size, onPick) {
  container.innerHTML = '';
  for (let n = 1; n <= size; n++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `numpad-btn ${NUM_CLASSES[n]}`;
    b.textContent = String(n);
    b.dataset.n = String(n);
    b.addEventListener('click', () => onPick(n));
    container.appendChild(b);
  }
}

function cellEl(container, r, c) {
  return container.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
}

export function updateBoardDisplay(
  container,
  grid,
  givenMask,
  pencil,
  size,
  selected,
  conflicts,
  candidateMap,
  showCand,
  pulseCell
) {
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const el = cellEl(container, r, c);
      if (!el) continue;
      const valEl = el.querySelector('.cell-value');
      const candEl = el.querySelector('.cell-candidates');
      const v = grid[r][c];
      const given = !!givenMask[r][c];

      el.classList.toggle('cell--given', given);
      el.classList.toggle('cell--selected', selected && selected.r === r && selected.c === c);
      el.classList.toggle('cell--conflict', conflicts.has(`${r},${c}`));
      el.classList.toggle('cell--pulse', pulseCell && pulseCell.r === r && pulseCell.c === c);

      valEl.className = 'cell-value';
      candEl.innerHTML = '';
      candEl.hidden = true;

      if (v !== 0) {
        valEl.textContent = String(v);
        valEl.classList.add(NUM_CLASSES[v] || '');
      } else {
        valEl.textContent = '';
        const hasPencil = pencil && pencil[r] && pencil[r][c] && pencil[r][c].size;
        if (hasPencil) {
          candEl.hidden = false;
          const nums = Array.from(pencil[r][c]).sort((a, b) => a - b);
          nums.forEach((k) => {
            const s = document.createElement('span');
            s.className = `cand cand--pencil ${NUM_CLASSES[k] || ''}`;
            s.textContent = String(k);
            candEl.appendChild(s);
          });
        } else if (showCand && candidateMap) {
          const key = `${r},${c}`;
          const list = candidateMap.get(key);
          if (list && list.length) {
            candEl.hidden = false;
            for (let k = 1; k <= size; k++) {
              const s = document.createElement('span');
              s.className = 'cand';
              if (list.includes(k)) {
                s.textContent = String(k);
                s.classList.add(NUM_CLASSES[k] || '', 'cand--on');
              } else {
                s.textContent = '';
              }
              candEl.appendChild(s);
            }
          }
        }
      }
    }
  }
}

export function highlightPeers(container, size, boxRows, boxCols, r, c, on) {
  if (!on || r == null || c == null) {
    container.querySelectorAll('.cell--peer').forEach((x) => x.classList.remove('cell--peer'));
    return;
  }
  for (let i = 0; i < size * size; i++) {
    const el = container.children[i];
    if (!el) continue;
    const rr = +el.dataset.r;
    const cc = +el.dataset.c;
    const sameRow = rr === r;
    const sameCol = cc === c;
    const sameBox =
      Math.floor(rr / boxRows) === Math.floor(r / boxRows) &&
      Math.floor(cc / boxCols) === Math.floor(c / boxCols);
    const isPeer = (sameRow || sameCol || sameBox) && !(rr === r && cc === c);
    el.classList.toggle('cell--peer', isPeer);
  }
}

export function shakeCell(container, r, c) {
  const el = cellEl(container, r, c);
  if (!el) return;
  el.classList.remove('cell--shake');
  void el.offsetWidth;
  el.classList.add('cell--shake');
  setTimeout(() => el.classList.remove('cell--shake'), 400);
}

export function popCell(container, r, c) {
  const el = cellEl(container, r, c);
  if (!el) return;
  const valEl = el.querySelector('.cell-value');
  valEl.classList.remove('cell-value--pop');
  void valEl.offsetWidth;
  valEl.classList.add('cell-value--pop');
}
