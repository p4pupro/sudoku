/**
 * Sudoku engine: generate puzzles, solve, validate, conflicts.
 * Supports 4x4 (2x2), 6x6 (2x3), 9x9 (3x3).
 */

function cloneGrid(grid) {
  return grid.map((row) => row.slice());
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createEmpty(size) {
  return Array.from({ length: size }, () => Array(size).fill(0));
}

function isValidPlacement(grid, size, boxRows, boxCols, r, c, num) {
  if (num < 1 || num > size) return false;
  for (let i = 0; i < size; i++) {
    if (i !== c && grid[r][i] === num) return false;
    if (i !== r && grid[i][c] === num) return false;
  }
  const br = Math.floor(r / boxRows) * boxRows;
  const bc = Math.floor(c / boxCols) * boxCols;
  for (let i = 0; i < boxRows; i++) {
    for (let j = 0; j < boxCols; j++) {
      const rr = br + i;
      const cc = bc + j;
      if ((rr !== r || cc !== c) && grid[rr][cc] === num) return false;
    }
  }
  return true;
}

export function solveGrid(grid, size, boxRows, boxCols) {
  const g = cloneGrid(grid);
  function findEmpty() {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (g[r][c] === 0) return [r, c];
      }
    }
    return null;
  }
  function backtrack() {
    const pos = findEmpty();
    if (!pos) return true;
    const [r, c] = pos;
    const nums = shuffle(Array.from({ length: size }, (_, i) => i + 1));
    for (const num of nums) {
      if (isValidPlacement(g, size, boxRows, boxCols, r, c, num)) {
        g[r][c] = num;
        if (backtrack()) return true;
        g[r][c] = 0;
      }
    }
    return false;
  }
  const ok = backtrack();
  return ok ? g : null;
}

/**
 * Count solutions up to limit (default 2). Mutates working copy internally.
 */
export function countSolutions(grid, size, boxRows, boxCols, limit = 2) {
  const g = cloneGrid(grid);
  let count = 0;
  function findEmpty() {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (g[r][c] === 0) return [r, c];
      }
    }
    return null;
  }
  function backtrack() {
    if (count >= limit) return;
    const pos = findEmpty();
    if (!pos) {
      count++;
      return;
    }
    const [r, c] = pos;
    for (let num = 1; num <= size; num++) {
      if (isValidPlacement(g, size, boxRows, boxCols, r, c, num)) {
        g[r][c] = num;
        backtrack();
        g[r][c] = 0;
        if (count >= limit) return;
      }
    }
  }
  backtrack();
  return count;
}

function fillDiagonalBoxes(grid, size, boxRows, boxCols) {
  const numBoxRows = size / boxRows;
  const numBoxCols = size / boxCols;
  const nums = Array.from({ length: size }, (_, i) => i + 1);
  for (let b = 0; b < Math.min(numBoxRows, numBoxCols); b++) {
    const startR = b * boxRows;
    const startC = b * boxCols;
    const shuffled = shuffle(nums);
    let k = 0;
    for (let i = 0; i < boxRows; i++) {
      for (let j = 0; j < boxCols; j++) {
        grid[startR + i][startC + j] = shuffled[k++];
      }
    }
  }
}

export function generateFullSolution(size, boxRows, boxCols) {
  const grid = createEmpty(size);
  fillDiagonalBoxes(grid, size, boxRows, boxCols);
  const solved = solveGrid(grid, size, boxRows, boxCols);
  return solved;
}

/**
 * Remove cells to reach target empty count; ensure unique solution for smaller grids / moderate removals.
 */
export function makePuzzle(solution, size, boxRows, boxCols, emptyMin, emptyMax, options = {}) {
  const { strictUnique = true, maxAttempts = 80 } = options;
  const targetEmpty =
    emptyMin + Math.floor(Math.random() * (emptyMax - emptyMin + 1));
  const cells = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) cells.push([r, c]);
  }
  const shuffled = shuffle(cells);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const puzzle = cloneGrid(solution);
    const toRemove = shuffle(cells).slice(0, targetEmpty);
    for (const [r, c] of toRemove) puzzle[r][c] = 0;

    const solCount = countSolutions(puzzle, size, boxRows, boxCols, 2);
    if (solCount === 1) {
      return { puzzle, solution: cloneGrid(solution) };
    }
    if (!strictUnique && solCount >= 1) {
      const one = solveGrid(puzzle, size, boxRows, boxCols);
      if (one) return { puzzle, solution: one };
    }
  }

  // Fallback: remove fewer cells until unique or solvable
  let removeCount = targetEmpty;
  while (removeCount >= 1) {
    const puzzle = cloneGrid(solution);
    const toRemove = shuffled.slice(0, removeCount);
    for (const [r, c] of toRemove) puzzle[r][c] = 0;
    const solCount = countSolutions(puzzle, size, boxRows, boxCols, 2);
    if (solCount === 1) {
      return { puzzle, solution: cloneGrid(solution) };
    }
    removeCount--;
  }
  return { puzzle: cloneGrid(solution), solution: cloneGrid(solution) };
}

export function getConflicts(grid, size, boxRows, boxCols) {
  const conflicts = new Set();
  const key = (r, c) => `${r},${c}`;

  for (let r = 0; r < size; r++) {
    const seen = new Map();
    for (let c = 0; c < size; c++) {
      const v = grid[r][c];
      if (!v) continue;
      if (seen.has(v)) {
        conflicts.add(key(r, c));
        const prev = seen.get(v);
        conflicts.add(key(prev[0], prev[1]));
      } else seen.set(v, [r, c]);
    }
  }

  for (let c = 0; c < size; c++) {
    const seen = new Map();
    for (let r = 0; r < size; r++) {
      const v = grid[r][c];
      if (!v) continue;
      if (seen.has(v)) {
        conflicts.add(key(r, c));
        const prev = seen.get(v);
        conflicts.add(key(prev[0], prev[1]));
      } else seen.set(v, [r, c]);
    }
  }

  const numBoxRows = size / boxRows;
  const numBoxCols = size / boxCols;
  for (let bi = 0; bi < numBoxRows; bi++) {
    for (let bj = 0; bj < numBoxCols; bj++) {
      const seen = new Map();
      for (let i = 0; i < boxRows; i++) {
        for (let j = 0; j < boxCols; j++) {
          const r = bi * boxRows + i;
          const c = bj * boxCols + j;
          const v = grid[r][c];
          if (!v) continue;
          if (seen.has(v)) {
            conflicts.add(key(r, c));
            const prev = seen.get(v);
            conflicts.add(key(prev[0], prev[1]));
          } else seen.set(v, [r, c]);
        }
      }
    }
  }

  return conflicts;
}

export function candidatesForCell(grid, size, boxRows, boxCols, r, c) {
  if (grid[r][c] !== 0) return [];
  const ok = [];
  for (let n = 1; n <= size; n++) {
    if (isValidPlacement(grid, size, boxRows, boxCols, r, c, n)) ok.push(n);
  }
  return ok;
}

export function isSolvedUser(grid, solution) {
  const size = grid.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const a = Number(grid[r][c]);
      const b = Number(solution[r][c]);
      if (a !== b || a === 0) return false;
    }
  }
  return true;
}

/** Mask: 1 = given clue, 0 = user fills */
export function makeGivenMask(puzzle) {
  return puzzle.map((row) => row.map((v) => (v !== 0 ? 1 : 0)));
}
