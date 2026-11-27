import {
  BOARD_COLS,
  areAdjacent,
  coordKey,
  getColumnHeight,
  getNeighbors,
  type GridCoord,
} from './hexGrid';
import { DictionaryTrie, getDictionaryTrie } from './trie';
import { BONUS_WORDS_BY_TIER, THEMED_TOMES } from '../data/themesAndTomes';

export type TileTier = 'standard' | 'burning' | 'green' | 'gold' | 'sapphire' | 'diamond';
export type GameMode = 'classic' | 'action';

export interface TileData {
  id: string;
  letter: string; // 'A'-'Z' (no bare 'Q'), or 'Qu'
  tier: TileTier;
  col: number;
  row: number;
  dropDistance: number; // Number of rows fallen in most recent refill/burn for smooth CSS animation
  isNew?: boolean; // True only for freshly spawned tiles entering from the top
}

export type BoardGrid = TileData[][]; // 7 columns, col lengths 7,8,7,8,7,8,7

export const LETTER_POINTS: Record<string, number> = {
  A: 1, E: 1, I: 1, O: 1, U: 1, L: 1, N: 1, S: 1, T: 1, R: 1,
  D: 2, G: 2,
  B: 3, C: 3, M: 3, P: 3,
  F: 4, H: 4, V: 4, W: 4, Y: 4,
  K: 5,
  J: 8, X: 8,
  Qu: 10, Z: 10,
};

// Scrabble-inspired weights (~42% vowels, ~58% consonants)
const VOWEL_WEIGHTS: Array<[string, number]> = [
  ['E', 12.5],
  ['A', 9.2],
  ['I', 8.5],
  ['O', 7.8],
  ['U', 4.0],
];

const CONSONANT_WEIGHTS: Array<[string, number]> = [
  ['R', 6.2],
  ['T', 6.2],
  ['N', 6.0],
  ['S', 6.0],
  ['L', 4.4],
  ['D', 3.8],
  ['G', 2.9],
  ['C', 3.0],
  ['M', 2.7],
  ['P', 2.6],
  ['B', 2.2],
  ['H', 2.3],
  ['F', 1.9],
  ['W', 1.8],
  ['Y', 1.9],
  ['V', 1.2],
  ['K', 1.1],
  ['J', 0.45],
  ['X', 0.45],
  ['Qu', 0.45],
  ['Z', 0.45],
];

const VOWEL_SET = new Set(['A', 'E', 'I', 'O', 'U']);

const SESSION_TILE_PREFIX = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
let nextTileSeq = 1;
export function createTileId(): string {
  const id = `t_${SESSION_TILE_PREFIX}_${nextTileSeq}`;
  nextTileSeq += 1;
  return id;
}

export function getTokenLetterLength(token: string): number {
  return token === 'Qu' ? 2 : 1;
}

export function chainToWord(tiles: Pick<TileData, 'letter'>[]): string {
  return tiles.map((t) => (t.letter === 'Qu' ? 'QU' : t.letter.toUpperCase())).join('');
}

export function chainDisplayWord(tiles: Pick<TileData, 'letter'>[]): string {
  return tiles.map((t) => t.letter).join('');
}

export function getLengthMultiplier(letterLength: number): number {
  if (letterLength <= 3) return 1;
  if (letterLength === 4) return 1.75;
  if (letterLength === 5) return 3;
  if (letterLength === 6) return 5;
  if (letterLength === 7) return 8;
  return 12 + (letterLength - 8) * 3;
}

export function getGemMultiplier(tier: TileTier): number {
  switch (tier) {
    case 'green':
      return 1.5;
    case 'gold':
      return 2;
    case 'sapphire':
      return 3;
    case 'diamond':
      return 4;
    default:
      return 1;
  }
}

export function getGemFlatBonus(tier: TileTier): number {
  switch (tier) {
    case 'green':
      return 50;
    case 'gold':
      return 150;
    case 'sapphire':
      return 350;
    case 'diamond':
      return 750;
    default:
      return 0;
  }
}

export function isGemTier(tier: TileTier): boolean {
  return tier === 'green' || tier === 'gold' || tier === 'sapphire' || tier === 'diamond';
}

export function getLevelScoreThreshold(level: number): number {
  // Cumulative score needed to reach (level + 1)
  let total = 0;
  for (let l = 1; l <= level; l += 1) {
    total += Math.round(300 + (l - 1) * 220 + Math.pow(l - 1, 1.5) * 80);
  }
  return total;
}

export function getRewardGemForLength(letterLength: number, level: number): TileTier | null {
  if (letterLength < 5) return null;
  if (letterLength >= 8) {
    if (level >= 6) return 'diamond';
    if (level >= 4) return 'sapphire';
    if (level >= 2) return 'gold';
    return 'green';
  }
  if (letterLength === 7) {
    if (level >= 4) return 'sapphire';
    if (level >= 2) return 'gold';
    return 'green';
  }
  if (letterLength === 6) {
    if (level >= 2) return 'gold';
    return 'green';
  }
  return 'green';
}

export interface ScoreBreakdown {
  word: string;
  letterLength: number;
  baseSum: number;
  lengthMultiplier: number;
  gemMultiplier: number;
  gemFlatBonus: number;
  levelFactor: number;
  bonusWordPayout: number;
  totalScore: number;
  coinsEarned: number;
  spawnedGem: TileTier | null;
  lexExclamation: string | null;
}

export function calculateWordScore(
  tiles: Pick<TileData, 'letter' | 'tier'>[],
  level: number,
  bonusWord: string,
): ScoreBreakdown {
  const word = chainToWord(tiles);
  const letterLength = word.length;
  const baseSum = tiles.reduce((acc, t) => acc + (LETTER_POINTS[t.letter] ?? 1), 0);
  const lengthMultiplier = getLengthMultiplier(letterLength);

  let gemMultiplier = 1;
  let gemFlatBonus = 0;
  let extinguishedCount = 0;

  for (const t of tiles) {
    gemMultiplier *= getGemMultiplier(t.tier);
    gemFlatBonus += getGemFlatBonus(t.tier);
    if (t.tier === 'burning') extinguishedCount += 1;
  }

  const levelFactor = 1 + (level - 1) * 0.15;
  const isBonus = bonusWord.length > 0 && word === bonusWord.toUpperCase();
  const bonusWordPayout = isBonus ? 500 * level : 0;

  const coreScore = Math.round(baseSum * lengthMultiplier * gemMultiplier * levelFactor);
  const totalScore = coreScore + gemFlatBonus + bonusWordPayout;

  const spawnedGem = isBonus
    ? getRewardGemForLength(Math.max(letterLength, 6), Math.max(level, 2))
    : getRewardGemForLength(letterLength, level);

  let coinsEarned = Math.max(1, letterLength - 2);
  if (letterLength >= 5) coinsEarned += (letterLength - 4) * 3;
  if (isBonus) coinsEarned += 15;
  if (extinguishedCount > 0) coinsEarned += extinguishedCount * 2;

  let lexExclamation: string | null = null;
  if (isBonus) {
    lexExclamation = 'Bonus Tome Complete!';
  } else if (letterLength >= 9) {
    lexExclamation = 'Lexicographical!';
  } else if (letterLength === 8) {
    lexExclamation = 'Astonishing!';
  } else if (letterLength === 7) {
    lexExclamation = 'Stupendous!';
  } else if (letterLength === 6) {
    lexExclamation = 'Magnificent!';
  } else if (letterLength === 5) {
    lexExclamation = 'Splendid!';
  } else if (extinguishedCount > 0) {
    lexExclamation = 'Phew! Fire Out!';
  }

  return {
    word,
    letterLength,
    baseSum,
    lengthMultiplier,
    gemMultiplier,
    gemFlatBonus,
    levelFactor,
    bonusWordPayout,
    totalScore,
    coinsEarned,
    spawnedGem,
    lexExclamation,
  };
}

function pickWeighted(entries: Array<[string, number]>, rng: () => number): string {
  let total = 0;
  for (const [, w] of entries) total += w;
  let r = rng() * total;
  for (const [letter, w] of entries) {
    r -= w;
    if (r <= 0) return letter;
  }
  return entries[entries.length - 1][0];
}

export function pickNextLetter(
  existingLetters: string[],
  bonusWord = '',
  rng: () => number = Math.random,
): string {
  let vowelCount = 0;
  for (const l of existingLetters) {
    if (VOWEL_SET.has(l)) vowelCount += 1;
  }
  const total = existingLetters.length;
  const ratio = total > 0 ? vowelCount / total : 0.42;

  // Gentle nudge toward Bonus Word characters so players have fair chances to spell it
  if (bonusWord && rng() < 0.09) {
    const clean = bonusWord.toUpperCase();
    const idx = Math.floor(rng() * clean.length);
    const ch = clean[idx];
    if (ch === 'Q') return 'Qu';
    if (ch >= 'A' && ch <= 'Z') return ch;
  }

  let vowelChance = 0.42;
  if (ratio < 0.33) vowelChance = 0.62;
  else if (ratio > 0.52) vowelChance = 0.24;

  if (rng() < vowelChance) {
    return pickWeighted(VOWEL_WEIGHTS, rng);
  }
  return pickWeighted(CONSONANT_WEIGHTS, rng);
}

export function pickBonusWord(
  level: number,
  previousWord = '',
  rng: () => number = Math.random,
): string {
  const pool =
    level <= 2
      ? BONUS_WORDS_BY_TIER.early
      : level <= 5
        ? BONUS_WORDS_BY_TIER.mid
        : BONUS_WORDS_BY_TIER.late;
  const candidates = pool.filter((w) => w !== previousWord);
  const list = candidates.length > 0 ? candidates : pool;
  return list[Math.floor(rng() * list.length)];
}

/**
 * Validates that a sequence of coordinates is non-repeating and pairwise adjacent.
 */
export function isValidChainPath(coords: GridCoord[]): boolean {
  if (coords.length === 0) return false;
  const seen = new Set<string>();
  for (let i = 0; i < coords.length; i += 1) {
    const key = coordKey(coords[i]);
    if (seen.has(key)) return false;
    seen.add(key);
    if (i > 0 && !areAdjacent(coords[i - 1], coords[i])) {
      return false;
    }
  }
  return true;
}

export interface PlayableWordMatch {
  word: string;
  coords: GridCoord[];
  usesBurningTile: boolean;
}

/**
 * Fast DFS + Trie pruning across the 52-tile 6-neighbor hexagonal graph.
 * Checks solvability in < 1 ms and finds hints when requested.
 */
export function findPlayableWords(
  board: BoardGrid,
  trie: DictionaryTrie = getDictionaryTrie(),
  maxResults = 25,
): PlayableWordMatch[] {
  const results: PlayableWordMatch[] = [];
  const seenWords = new Set<string>();
  const visited = new Uint8Array(BOARD_COLS * 8);

  const dfs = (
    col: number,
    row: number,
    nodeId: number,
    path: GridCoord[],
    wordStr: string,
    hasBurning: boolean,
  ) => {
    if (results.length >= maxResults) return;
    if (wordStr.length >= 3 && trie.isTerminal(nodeId) && !seenWords.has(wordStr)) {
      seenWords.add(wordStr);
      results.push({
        word: wordStr,
        coords: [...path],
        usesBurningTile: hasBurning,
      });
      if (results.length >= maxResults) return;
    }
    if (wordStr.length >= 10) return;

    const neighbors = getNeighbors(col, row);
    for (let i = 0; i < neighbors.length; i += 1) {
      const n = neighbors[i];
      const vIdx = n.col * 8 + n.row;
      if (visited[vIdx]) continue;
      const tile = board[n.col]?.[n.row];
      if (!tile) continue;

      const nextNode = trie.stepToken(nodeId, tile.letter);
      if (nextNode < 0) continue; // Immediate Trie prefix pruning!

      visited[vIdx] = 1;
      path.push(n);
      dfs(
        n.col,
        n.row,
        nextNode,
        path,
        wordStr + (tile.letter === 'Qu' ? 'QU' : tile.letter),
        hasBurning || tile.tier === 'burning',
      );
      path.pop();
      visited[vIdx] = 0;
      if (results.length >= maxResults) return;
    }
  };

  for (let col = 0; col < BOARD_COLS; col += 1) {
    const height = getColumnHeight(col);
    for (let row = 0; row < height; row += 1) {
      const tile = board[col]?.[row];
      if (!tile) continue;
      const startNode = trie.stepToken(0, tile.letter);
      if (startNode < 0) continue;

      const vIdx = col * 8 + row;
      visited[vIdx] = 1;
      dfs(
        col,
        row,
        startNode,
        [{ col, row }],
        tile.letter === 'Qu' ? 'QU' : tile.letter,
        tile.tier === 'burning',
      );
      visited[vIdx] = 0;
      if (results.length >= maxResults) return results;
    }
  }

  return results;
}

export function hasAnyValidWord(
  board: BoardGrid,
  trie: DictionaryTrie = getDictionaryTrie(),
): boolean {
  return findPlayableWords(board, trie, 1).length > 0;
}

export function pickBestHint(
  board: BoardGrid,
  trie: DictionaryTrie = getDictionaryTrie(),
): PlayableWordMatch | null {
  const matches = findPlayableWords(board, trie, 60);
  if (matches.length === 0) return null;

  matches.sort((a, b) => {
    if (a.usesBurningTile !== b.usesBurningTile) {
      return a.usesBurningTile ? -1 : 1;
    }
    // Prefer juicy 5-7 letter words over 3-letter words
    const scoreA = Math.min(a.word.length, 7);
    const scoreB = Math.min(b.word.length, 7);
    return scoreB - scoreA;
  });

  return matches[0];
}

export function createInitialBoard(
  bonusWord = 'STORY',
  trie: DictionaryTrie = getDictionaryTrie(),
  rng: () => number = Math.random,
): BoardGrid {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const lettersSoFar: string[] = [];
    const board: BoardGrid = [];
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const height = getColumnHeight(col);
      const colTiles: TileData[] = [];
      for (let row = 0; row < height; row += 1) {
        const letter = pickNextLetter(lettersSoFar, bonusWord, rng);
        lettersSoFar.push(letter);
        colTiles.push({
          id: createTileId(),
          letter,
          tier: 'standard',
          col,
          row,
          dropDistance: height - row,
          isNew: true,
        });
      }
      board.push(colTiles);
    }
    if (hasAnyValidWord(board, trie)) {
      return board;
    }
  }
  // Fallback guaranteed playable seed in col 0 ('C', 'A', 'T')
  const fallback = createRawFallbackBoard(rng);
  return fallback;
}

function createRawFallbackBoard(rng: () => number): BoardGrid {
  const board: BoardGrid = [];
  const lettersSoFar: string[] = ['C', 'A', 'T'];
  for (let col = 0; col < BOARD_COLS; col += 1) {
    const height = getColumnHeight(col);
    const colTiles: TileData[] = [];
    for (let row = 0; row < height; row += 1) {
      let letter = pickNextLetter(lettersSoFar, '', rng);
      if (col === 0 && row === 0) letter = 'C';
      if (col === 0 && row === 1) letter = 'A';
      if (col === 0 && row === 2) letter = 'T';
      lettersSoFar.push(letter);
      colTiles.push({
        id: createTileId(),
        letter,
        tier: 'standard',
        col,
        row,
        dropDistance: 1,
        isNew: true,
      });
    }
    board.push(colTiles);
  }
  return board;
}

export function cloneBoard(board: BoardGrid, preserveAnimFlags = false): BoardGrid {
  return board.map((col, colIdx) =>
    col.map((tile, rowIdx) => ({
      ...tile,
      col: colIdx,
      row: rowIdx,
      dropDistance: preserveAnimFlags ? tile.dropDistance : 0,
      isNew: preserveAnimFlags ? tile.isNew : false,
    })),
  );
}

/**
 * Guarantees every tile on a loaded/restored board has accurate col/row indices
 * and a strictly unique `id`, repairing any stale or duplicate IDs from saved storage.
 */
export function sanitizeBoard(board: BoardGrid): BoardGrid | null {
  if (!Array.isArray(board) || board.length !== BOARD_COLS) return null;
  const seenIds = new Set<string>();
  const clean: BoardGrid = [];

  for (let col = 0; col < BOARD_COLS; col += 1) {
    const expectedH = getColumnHeight(col);
    const colArr = board[col];
    if (!Array.isArray(colArr) || colArr.length !== expectedH) return null;

    const cleanCol: TileData[] = [];
    for (let row = 0; row < expectedH; row += 1) {
      const t = colArr[row];
      if (!t || typeof t.letter !== 'string') return null;
      let id = typeof t.id === 'string' && t.id.length > 0 ? t.id : createTileId();
      if (seenIds.has(id)) {
        id = createTileId();
      }
      seenIds.add(id);
      cleanCol.push({
        ...t,
        id,
        col,
        row,
        dropDistance: 0,
        isNew: false,
      });
    }
    clean.push(cleanCol);
  }
  return clean;
}

/**
 * Remaps an active tile selection chain onto a new board state by tracking each tile's unique `id`.
 * If any tile in the chain was burned/removed or adjacency broke, truncates cleanly before that point
 * so a player's selection never silently morphs into different letters underneath.
 */
export function remapChainByTileIds(
  oldBoard: BoardGrid,
  newBoard: BoardGrid,
  oldChain: GridCoord[],
): GridCoord[] {
  if (oldChain.length === 0) return [];
  const idToCoord = new Map<string, GridCoord>();
  for (let col = 0; col < BOARD_COLS; col += 1) {
    const colArr = newBoard[col];
    if (!colArr) continue;
    for (let row = 0; row < colArr.length; row += 1) {
      idToCoord.set(colArr[row].id, { col, row });
    }
  }

  const nextChain: GridCoord[] = [];
  for (const oldCoord of oldChain) {
    const oldTile = oldBoard[oldCoord.col]?.[oldCoord.row];
    if (!oldTile) break;
    const mapped = idToCoord.get(oldTile.id);
    if (!mapped) break;
    if (nextChain.length > 0 && !areAdjacent(nextChain[nextChain.length - 1], mapped)) {
      break;
    }
    nextChain.push(mapped);
  }
  return nextChain;
}

/**
 * Removes selected coordinates, applies column gravity downward, and spawns new tiles from the top.
 * Optionally spawns a reward Gem tile among the newly dropped tiles.
 */
export function removeAndRefillBoard(
  board: BoardGrid,
  removedCoords: GridCoord[],
  spawnedGem: TileTier | null,
  bonusWord: string,
  rng: () => number = Math.random,
): BoardGrid {
  const removeSet = new Set(removedCoords.map(coordKey));
  const nextBoard: BoardGrid = [];
  const existingLetters: string[] = [];

  for (let col = 0; col < BOARD_COLS; col += 1) {
    for (let row = 0; row < board[col].length; row += 1) {
      const t = board[col][row];
      if (!removeSet.has(coordKey({ col, row }))) {
        existingLetters.push(t.letter);
      }
    }
  }

  const newlySpawnedSlots: GridCoord[] = [];

  for (let col = 0; col < BOARD_COLS; col += 1) {
    const height = getColumnHeight(col);
    const survivors: Array<{ tile: TileData; oldRow: number }> = [];

    for (let row = 0; row < height; row += 1) {
      const tile = board[col][row];
      if (!removeSet.has(coordKey({ col, row }))) {
        survivors.push({ tile, oldRow: row });
      }
    }

    const missingCount = height - survivors.length;
    const newCol: TileData[] = [];

    for (let r = 0; r < missingCount; r += 1) {
      const letter = pickNextLetter(existingLetters, bonusWord, rng);
      existingLetters.push(letter);
      newCol.push({
        id: createTileId(),
        letter,
        tier: 'standard',
        col,
        row: r,
        dropDistance: missingCount,
        isNew: true,
      });
      newlySpawnedSlots.push({ col, row: r });
    }

    for (let i = 0; i < survivors.length; i += 1) {
      const newRow = missingCount + i;
      const { tile, oldRow } = survivors[i];
      newCol.push({
        ...tile,
        col,
        row: newRow,
        dropDistance: Math.max(0, newRow - oldRow),
        isNew: false,
      });
    }

    nextBoard.push(newCol);
  }

  if (spawnedGem) {
    if (newlySpawnedSlots.length > 0) {
      const chosen = newlySpawnedSlots[Math.floor(rng() * newlySpawnedSlots.length)];
      nextBoard[chosen.col][chosen.row].tier = spawnedGem;
    } else {
      // Replace a random standard tile
      const standards: GridCoord[] = [];
      for (let col = 0; col < BOARD_COLS; col += 1) {
        for (let row = 0; row < getColumnHeight(col); row += 1) {
          if (nextBoard[col][row].tier === 'standard') {
            standards.push({ col, row });
          }
        }
      }
      if (standards.length > 0) {
        const chosen = standards[Math.floor(rng() * standards.length)];
        nextBoard[chosen.col][chosen.row].tier = spawnedGem;
      }
    }
  }

  return nextBoard;
}

export interface BurnStepResult {
  board: BoardGrid;
  burnedCount: number;
  reachedBottom: boolean;
  relaxedExtinguished: number;
}

/**
 * Checks if any Burning tile is already resting on the bottom row (e.g. after gravity drop).
 * In Relaxed Mode, cools it safely to standard; otherwise signals Game Over.
 */
export function checkBottomRowBurning(board: BoardGrid, relaxedMode = false): BurnStepResult {
  const next = cloneBoard(board, true);
  let reachedBottom = false;
  let relaxedExtinguished = 0;

  for (let col = 0; col < BOARD_COLS; col += 1) {
    const height = getColumnHeight(col);
    const bottomTile = next[col][height - 1];
    if (bottomTile.tier === 'burning') {
      if (relaxedMode) {
        bottomTile.tier = 'standard';
        relaxedExtinguished += 1;
      } else {
        reachedBottom = true;
      }
    }
  }

  return {
    board: next,
    burnedCount: 0,
    reachedBottom,
    relaxedExtinguished,
  };
}

/**
 * Advances all existing Burning (Red) tiles downward by 1 row if the tile directly beneath
 * is a Standard tile. Gem tiles (Green, Gold, Sapphire, Diamond) and other Burning tiles
 * block Burning tiles from dropping past them!
 * Reaching the bottom row triggers Game Over (unless relaxedMode is true, which safely sizzles it out).
 */
export function advanceBurningTiles(
  board: BoardGrid,
  bonusWord: string,
  relaxedMode = false,
  rng: () => number = Math.random,
): BurnStepResult {
  const next = cloneBoard(board, true);
  let burnedCount = 0;
  let reachedBottom = false;
  let relaxedExtinguished = 0;

  const allLetters: string[] = [];
  for (const col of next) {
    for (const t of col) allLetters.push(t.letter);
  }

  for (let col = 0; col < BOARD_COLS; col += 1) {
    const height = getColumnHeight(col);

    // Track which burning tiles have already moved during this burn step
    const movedBurnIds = new Set<string>();

    // First check if a burning tile is ALREADY on the bottom row (e.g. gravity drop)
    if (next[col][height - 1].tier === 'burning') {
      if (relaxedMode) {
        next[col][height - 1] = {
          ...next[col][height - 1],
          tier: 'standard',
        };
        relaxedExtinguished += 1;
      } else {
        reachedBottom = true;
      }
    }

    // Process bottom-to-top so each burning tile advances at most 1 row per step
    for (let row = height - 2; row >= 0; row -= 1) {
      const curr = next[col][row];
      if (curr.tier !== 'burning' || movedBurnIds.has(curr.id)) continue;

      const below = next[col][row + 1];
      // Blocked by Gem tiles or another Burning tile!
      if (isGemTier(below.tier) || below.tier === 'burning') {
        continue;
      }

      // Burn through the standard tile directly beneath!
      burnedCount += 1;
      movedBurnIds.add(curr.id);

      // Shift everything above `row` down by 1, and place `curr` at `row + 1`
      const burnedIntoRow = row + 1;
      next[col][burnedIntoRow] = {
        ...curr,
        col,
        row: burnedIntoRow,
        dropDistance: curr.dropDistance + 1,
        isNew: false,
      };

      for (let r = row; r >= 1; r -= 1) {
        const above = next[col][r - 1];
        if (above.tier === 'burning') {
          movedBurnIds.add(above.id);
        }
        next[col][r] = {
          ...above,
          col,
          row: r,
          dropDistance: above.dropDistance + 1,
          isNew: false,
        };
      }

      const freshLetter = pickNextLetter(allLetters, bonusWord, rng);
      allLetters.push(freshLetter);
      next[col][0] = {
        id: createTileId(),
        letter: freshLetter,
        tier: 'standard',
        col,
        row: 0,
        dropDistance: 1,
        isNew: true,
      };

      if (burnedIntoRow === height - 1) {
        if (relaxedMode) {
          next[col][burnedIntoRow] = {
            ...next[col][burnedIntoRow],
            tier: 'standard',
          };
          relaxedExtinguished += 1;
        } else {
          reachedBottom = true;
        }
      }
    }
  }

  return {
    board: next,
    burnedCount,
    reachedBottom,
    relaxedExtinguished,
  };
}

/**
 * Spawns `count` Burning Red tiles at the top of random eligible columns.
 */
export function spawnBurningTilesAtTop(
  board: BoardGrid,
  count: number,
  rng: () => number = Math.random,
): BoardGrid {
  const next = cloneBoard(board, true);
  const candidateCols: number[] = [];
  for (let col = 0; col < BOARD_COLS; col += 1) {
    if (next[col][0].tier === 'standard') {
      candidateCols.push(col);
    }
  }

  // Fisher-Yates shuffle
  for (let i = candidateCols.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = candidateCols[i];
    candidateCols[i] = candidateCols[j];
    candidateCols[j] = tmp;
  }

  const spawnTotal = Math.min(count, candidateCols.length);
  for (let i = 0; i < spawnTotal; i += 1) {
    const c = candidateCols[i];
    next[c][0] = {
      ...next[c][0],
      tier: 'burning',
    };
  }
  return next;
}

/**
 * Determines whether submitting a word in Classic Mode spawns a new Burning tile at the top.
 * Submitting 3-letter words aggressively spawns Burning tiles; 4-letter words occasionally spawn at higher levels;
 * 5+ letter words keep the board clean!
 */
export function shouldSpawnBurningOnTurn(
  letterLength: number,
  level: number,
  shortWordStreak: number,
  rng: () => number = Math.random,
): number {
  if (letterLength >= 5) return 0;
  if (letterLength === 3) {
    const baseChance = Math.min(0.92, 0.45 + level * 0.07 + shortWordStreak * 0.15);
    if (rng() < baseChance) {
      return level >= 7 && shortWordStreak >= 3 && rng() < 0.35 ? 2 : 1;
    }
    return 0;
  }
  // 4-letter word: mild chance scaling with level
  const fourChance = Math.min(0.55, 0.1 + (level - 1) * 0.06);
  return rng() < fourChance ? 1 : 0;
}

/**
 * Scrambles all letter identities across the board while preserving tile positions.
 * If `withPenalty` is true (manual Lex scramble), spawns 2–3 Burning Red tiles at the top!
 * If `withPenalty` is false (automatic deadlock recovery), performs a free scramble!
 */
export function scrambleBoard(
  board: BoardGrid,
  bonusWord: string,
  withPenalty: boolean,
  level: number,
  trie: DictionaryTrie = getDictionaryTrie(),
  rng: () => number = Math.random,
): BoardGrid {
  let candidate = cloneBoard(board);

  for (let attempt = 0; attempt < 25; attempt += 1) {
    const letters: string[] = [];
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const height = getColumnHeight(col);
      for (let row = 0; row < height; row += 1) {
        const letter = pickNextLetter(letters, bonusWord, rng);
        letters.push(letter);
        candidate[col][row] = {
          ...candidate[col][row],
          id: createTileId(),
          letter,
          col,
          row,
          dropDistance: 1,
          isNew: true,
        };
      }
    }
    if (hasAnyValidWord(candidate, trie)) {
      break;
    }
  }

  if (!hasAnyValidWord(candidate, trie)) {
    candidate[0][0].letter = 'B';
    candidate[0][1].letter = 'O';
    candidate[0][2].letter = 'O';
    candidate[0][3].letter = 'K';
  }

  if (withPenalty) {
    const penaltyCount = level >= 4 ? 3 : 2;
    candidate = spawnBurningTilesAtTop(candidate, penaltyCount, rng);
  }

  return candidate;
}

export interface TomeDiscovery {
  tomeId: string;
  tomeTitle: string;
  word: string;
}

export function checkThemedTomeDiscoveries(
  word: string,
  discoveredByTome: Record<string, string[]>,
): TomeDiscovery[] {
  const upper = word.toUpperCase();
  const discoveries: TomeDiscovery[] = [];
  for (const tome of THEMED_TOMES) {
    if (tome.words.includes(upper)) {
      const existing = discoveredByTome[tome.id] ?? [];
      if (!existing.includes(upper)) {
        discoveries.push({
          tomeId: tome.id,
          tomeTitle: tome.title,
          word: upper,
        });
      }
    }
  }
  return discoveries;
}
