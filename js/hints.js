import { candidatesForCell } from './engine.js';

export function showCandidatesTier(hintTier) {
  return hintTier === 'full' || hintTier === 'partial';
}

export function pulseEasiestTier(hintTier) {
  return hintTier === 'full';
}

export function highlightPeersTier(hintTier) {
  return true;
}

/**
 * Find a cell with exactly one valid candidate (empty, not given).
 */
export function findEasiestEmptyCell(grid, givenMask, size, boxRows, boxCols) {
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (givenMask[r][c]) continue;
      if (grid[r][c] !== 0) continue;
      const cand = candidatesForCell(grid, size, boxRows, boxCols, r, c);
      if (cand.length === 1) return { r, c, value: cand[0] };
    }
  }
  return null;
}

export function allCandidatesMap(grid, givenMask, size, boxRows, boxCols) {
  const map = new Map();
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (givenMask[r][c] || grid[r][c] !== 0) continue;
      const key = `${r},${c}`;
      map.set(key, candidatesForCell(grid, size, boxRows, boxCols, r, c));
    }
  }
  return map;
}
