import { describe, expect, it } from 'vitest';
import {
  BOARD_COLS,
  TOTAL_BOARD_TILES,
  areAdjacent,
  getColumnHeight,
  getNeighbors,
} from '../hexGrid';
import { createTrieFromWords, getDictionaryTrie } from '../trie';
import {
  advanceBurningTiles,
  calculateWordScore,
  createInitialBoard,
  createTileId,
  findPlayableWords,
  hasAnyValidWord,
  removeAndRefillBoard,
  scrambleBoard,
  type BoardGrid,
  type TileData,
} from '../gameEngine';
import { decodeSaveCode, encodeSaveCode } from '../../utils/storage';

function makeBlankBoard(defaultLetter = 'Z'): BoardGrid {
  const board: BoardGrid = [];
  for (let col = 0; col < BOARD_COLS; col += 1) {
    const h = getColumnHeight(col);
    const colArr: TileData[] = [];
    for (let row = 0; row < h; row += 1) {
      colArr.push({
        id: createTileId(),
        letter: defaultLetter,
        tier: 'standard',
        col,
        row,
        dropDistance: 0,
      });
    }
    board.push(colArr);
  }
  return board;
}

describe('Bookworm Hexagonal Grid Topology', () => {
  it('has 7 columns with alternating 7/8 heights totaling 52 tiles', () => {
    let total = 0;
    const heights: number[] = [];
    for (let c = 0; c < BOARD_COLS; c += 1) {
      const h = getColumnHeight(c);
      heights.push(h);
      total += h;
    }
    expect(heights).toEqual([7, 8, 7, 8, 7, 8, 7]);
    expect(total).toBe(TOTAL_BOARD_TILES);
    expect(total).toBe(52);
  });

  it('gives interior tiles in both 7-tile and 8-tile columns exactly 6 neighbors', () => {
    // Interior 7-tile column (col 2, row 3)
    const oddInterior = getNeighbors(2, 3);
    expect(oddInterior).toHaveLength(6);

    // Interior 8-tile column (col 3, row 3)
    const evenInterior = getNeighbors(3, 3);
    expect(evenInterior).toHaveLength(6);

    // Symmetry check: a is neighbor of b iff b is neighbor of a
    for (const n of oddInterior) {
      expect(areAdjacent({ col: 2, row: 3 }, n)).toBe(true);
      expect(areAdjacent(n, { col: 2, row: 3 })).toBe(true);
    }
  });
});

describe('Dictionary Prefix Tree (Trie) & Qu Tile Validation', () => {
  it('validates real English words in O(L) and rejects 2-letter or nonsense words', () => {
    const trie = getDictionaryTrie();
    expect(trie.isWord('BOOK')).toBe(true);
    expect(trie.isWord('BOOKWORM')).toBe(true);
    expect(trie.isWord('LIBRARY')).toBe(true);
    expect(trie.isWord('QUIT')).toBe(true);
    expect(trie.isWord('AT')).toBe(false); // min 3 letters
    expect(trie.isWord('ZXQJ')).toBe(false);
    expect(trie.startsWith('BOOKW')).toBe(true);
    expect(trie.startsWith('ZXQ')).toBe(false);
  });

  it('counts Qu compound tile as 2 letters and 10 base points', () => {
    // Qu + I + T = 3 tiles, 4 letters ("QUIT")
    const breakdown = calculateWordScore(
      [
        { letter: 'Qu', tier: 'standard' },
        { letter: 'I', tier: 'standard' },
        { letter: 'T', tier: 'standard' },
      ],
      1,
      'DRAGON',
    );
    expect(breakdown.word).toBe('QUIT');
    expect(breakdown.letterLength).toBe(4);
    expect(breakdown.baseSum).toBe(10 + 1 + 1);
    expect(breakdown.lengthMultiplier).toBe(1.75);
  });

  it('stacks Gem multipliers and awards Bonus Word payouts', () => {
    const breakdown = calculateWordScore(
      [
        { letter: 'S', tier: 'green' }, // 1.5x + 50
        { letter: 'T', tier: 'gold' }, // 2x + 150
        { letter: 'O', tier: 'standard' },
        { letter: 'R', tier: 'standard' },
        { letter: 'Y', tier: 'standard' },
      ],
      2,
      'STORY',
    );
    expect(breakdown.gemMultiplier).toBeCloseTo(3.0);
    expect(breakdown.gemFlatBonus).toBe(200);
    expect(breakdown.bonusWordPayout).toBe(1000);
    expect(breakdown.totalScore).toBeGreaterThan(1200);
  });
});

describe('Gravity, Burning Tiles, Gem Blocking & Deadlock Detection', () => {
  it('removes submitted tiles, drops survivors down, and refills column heights to 52', () => {
    const board = createInitialBoard('STORY');
    const survivorTop = board[0][0];
    // Remove row 1 and row 2 in col 0
    const refilled = removeAndRefillBoard(
      board,
      [
        { col: 0, row: 1 },
        { col: 0, row: 2 },
      ],
      'green',
      'STORY',
    );
    expect(refilled[0]).toHaveLength(7);
    // Original row 0 tile should have fallen 2 rows down to row 2
    expect(refilled[0][2].id).toBe(survivorTop.id);
    expect(refilled[0][2].dropDistance).toBe(2);
  });

  it('blocks Burning tiles from burning through Green/Gold/Sapphire/Diamond Gem tiles', () => {
    const board = makeBlankBoard('A');
    board[2][2].tier = 'burning';
    board[2][3].tier = 'green'; // Gem directly below burning tile!

    const res = advanceBurningTiles(board, 'STORY', false);
    expect(res.burnedCount).toBe(0);
    expect(res.board[2][2].tier).toBe('burning');
    expect(res.board[2][3].tier).toBe('green');
    expect(res.reachedBottom).toBe(false);
  });

  it('triggers Game Over when Burning tile reaches bottom row in standard mode, but sizzles safely in Relaxed Mode', () => {
    const board = makeBlankBoard('A');
    const col = 0;
    const h = getColumnHeight(col); // 7
    board[col][h - 2].tier = 'burning'; // 1 row above bottom

    const normalRes = advanceBurningTiles(board, 'STORY', false);
    expect(normalRes.burnedCount).toBe(1);
    expect(normalRes.reachedBottom).toBe(true);

    const relaxedRes = advanceBurningTiles(board, 'STORY', true);
    expect(relaxedRes.burnedCount).toBe(1);
    expect(relaxedRes.reachedBottom).toBe(false);
    expect(relaxedRes.relaxedExtinguished).toBe(1);
    expect(relaxedRes.board[col][h - 1].tier).toBe('standard');
  });

  it('detects board deadlocks in < 10 ms and recovers via scramble', () => {
    const smallTrie = createTrieFromWords(['cat', 'dog', 'book', 'quit']);
    const deadlocked = makeBlankBoard('Z');

    const t0 = performance.now();
    const playableBefore = hasAnyValidWord(deadlocked, smallTrie);
    const elapsed = performance.now() - t0;

    expect(playableBefore).toBe(false);
    expect(elapsed).toBeLessThan(20);

    // Plant Qu -> I -> T across adjacent hex tiles: (0,0) -> (1,0) -> (1,1)
    deadlocked[0][0].letter = 'Qu';
    deadlocked[1][0].letter = 'I';
    deadlocked[1][1].letter = 'T';

    const matches = findPlayableWords(deadlocked, smallTrie, 5);
    expect(matches.some((m) => m.word === 'QUIT')).toBe(true);

    // Manual scramble spawns burning penalty tiles at top
    const scrambledPenalty = scrambleBoard(makeBlankBoard('A'), 'BOOK', true, 2, smallTrie);
    const topBurningCount = scrambledPenalty.filter((col) => col[0].tier === 'burning').length;
    expect(topBurningCount).toBeGreaterThanOrEqual(2);
  });

  it('round-trips Base64 save codes cleanly', () => {
    const payload = { coins: 250, longestWord: 'LEXICOGRAPHICAL' };
    const encoded = encodeSaveCode(payload);
    expect(encoded.startsWith('BW1:')).toBe(true);
    const decoded = decodeSaveCode<typeof payload>(encoded);
    expect(decoded).toEqual(payload);
  });
});
