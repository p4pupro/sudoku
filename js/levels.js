/**
 * 11 difficulty tiers across 3 worlds (4x4, 6x6, 9x9).
 * hintTier: 'full' | 'partial' | 'ondemand' | 'minimal'
 */

export const WORLDS = [
  { id: 'beginner', nameKey: 'world_beginner', emoji: '🌱', levelRange: [0, 3] },
  { id: 'explorer', nameKey: 'world_explorer', emoji: '🚀', levelRange: [4, 6] },
  { id: 'champion', nameKey: 'world_champion', emoji: '⭐', levelRange: [7, 10] },
];

export const LEVELS = [
  {
    id: 1,
    size: 4,
    boxRows: 2,
    boxCols: 2,
    emptyMin: 1,
    emptyMax: 2,
    hintTier: 'full',
    hintsPerPuzzle: 99,
    nameKey: 'level_1',
  },
  {
    id: 2,
    size: 4,
    boxRows: 2,
    boxCols: 2,
    emptyMin: 3,
    emptyMax: 4,
    hintTier: 'partial',
    hintsPerPuzzle: 6,
    nameKey: 'level_2',
  },
  {
    id: 3,
    size: 4,
    boxRows: 2,
    boxCols: 2,
    emptyMin: 5,
    emptyMax: 6,
    hintTier: 'ondemand',
    hintsPerPuzzle: 3,
    nameKey: 'level_3',
  },
  {
    id: 4,
    size: 4,
    boxRows: 2,
    boxCols: 2,
    emptyMin: 7,
    emptyMax: 8,
    hintTier: 'ondemand',
    hintsPerPuzzle: 3,
    nameKey: 'level_4',
  },
  {
    id: 5,
    size: 6,
    boxRows: 2,
    boxCols: 3,
    emptyMin: 6,
    emptyMax: 8,
    hintTier: 'ondemand',
    hintsPerPuzzle: 3,
    nameKey: 'level_5',
  },
  {
    id: 6,
    size: 6,
    boxRows: 2,
    boxCols: 3,
    emptyMin: 10,
    emptyMax: 14,
    hintTier: 'ondemand',
    hintsPerPuzzle: 3,
    nameKey: 'level_6',
  },
  {
    id: 7,
    size: 6,
    boxRows: 2,
    boxCols: 3,
    emptyMin: 16,
    emptyMax: 20,
    hintTier: 'minimal',
    hintsPerPuzzle: 2,
    nameKey: 'level_7',
  },
  {
    id: 8,
    size: 9,
    boxRows: 3,
    boxCols: 3,
    emptyMin: 25,
    emptyMax: 30,
    hintTier: 'minimal',
    hintsPerPuzzle: 3,
    nameKey: 'level_8',
  },
  {
    id: 9,
    size: 9,
    boxRows: 3,
    boxCols: 3,
    emptyMin: 35,
    emptyMax: 40,
    hintTier: 'minimal',
    hintsPerPuzzle: 2,
    nameKey: 'level_9',
  },
  {
    id: 10,
    size: 9,
    boxRows: 3,
    boxCols: 3,
    emptyMin: 45,
    emptyMax: 50,
    hintTier: 'minimal',
    hintsPerPuzzle: 2,
    nameKey: 'level_10',
  },
  {
    id: 11,
    size: 9,
    boxRows: 3,
    boxCols: 3,
    emptyMin: 52,
    emptyMax: 58,
    hintTier: 'minimal',
    hintsPerPuzzle: 1,
    nameKey: 'level_11',
  },
];

export function getLevel(id) {
  return LEVELS.find((l) => l.id === id) || LEVELS[0];
}

export function starsFromHintsUsed(hintsUsed, maxHints, hintTier) {
  if (hintTier === 'full') return 3;
  if (maxHints > 50) return 3;
  if (maxHints <= 0) return hintsUsed === 0 ? 3 : hintsUsed <= 1 ? 2 : 1;
  const ratio = hintsUsed / maxHints;
  if (ratio === 0) return 3;
  if (ratio <= 0.34) return 2;
  return 1;
}
