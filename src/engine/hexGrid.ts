export const BOARD_COLS = 7;
export const ODD_COL_HEIGHT = 7; // 1-based odd columns (1, 3, 5, 7) -> 0-based col 0, 2, 4, 6
export const EVEN_COL_HEIGHT = 8; // 1-based even columns (2, 4, 6) -> 0-based col 1, 3, 5
export const TOTAL_BOARD_TILES = 52; // 4 * 7 + 3 * 8 = 52

export interface GridCoord {
  col: number;
  row: number;
}

/**
 * Returns the column height:
 * - 0-based col 0, 2, 4, 6 (1-based odd columns 1, 3, 5, 7): 7 tiles
 * - 0-based col 1, 3, 5 (1-based even columns 2, 4, 6): 8 tiles
 */
export function getColumnHeight(col: number): number {
  return col % 2 === 0 ? ODD_COL_HEIGHT : EVEN_COL_HEIGHT;
}

export function isValidCoord(col: number, row: number): boolean {
  if (col < 0 || col >= BOARD_COLS) return false;
  const height = getColumnHeight(col);
  return row >= 0 && row < height;
}

/**
 * Vertical center position in normalized tile-height units [0.5 .. 7.5]:
 * - 8-tile columns (col 1, 3, 5) sit at row + 0.5 (0.5, 1.5, ..., 7.5)
 * - 7-tile columns (col 0, 2, 4, 6) are shifted down by 0.5 tile so they nestle
 *   into the 7 gaps between the 8 tiles: row + 1.0 (1.0, 2.0, ..., 7.0)
 */
export function getNormalizedTileCenterY(col: number, row: number): number {
  return col % 2 === 0 ? row + 1.0 : row + 0.5;
}

/**
 * Returns up to 6 immediate hexagonal neighbors:
 * up, down, upper-left, lower-left, upper-right, lower-right.
 */
export function getNeighbors(col: number, row: number): GridCoord[] {
  if (!isValidCoord(col, row)) return [];
  const neighbors: GridCoord[] = [];
  const height = getColumnHeight(col);

  // Up & Down in same column
  if (row > 0) neighbors.push({ col, row: row - 1 });
  if (row < height - 1) neighbors.push({ col, row: row + 1 });

  // Diagonal neighbors in adjacent columns
  // If col is 0, 2, 4, 6 (7-tile column, centerY = row + 1.0):
  //   Adjacent col (8-tile column, centerY' = r' + 0.5) matches ±0.5 at r' = row (upper) and r' = row + 1 (lower)
  // If col is 1, 3, 5 (8-tile column, centerY = row + 0.5):
  //   Adjacent col (7-tile column, centerY' = r' + 1.0) matches ±0.5 at r' = row - 1 (upper) and r' = row (lower)
  const isSevenTileCol = col % 2 === 0;
  const upperAdjRow = isSevenTileCol ? row : row - 1;
  const lowerAdjRow = isSevenTileCol ? row + 1 : row;

  for (const adjCol of [col - 1, col + 1]) {
    if (isValidCoord(adjCol, upperAdjRow)) {
      neighbors.push({ col: adjCol, row: upperAdjRow });
    }
    if (isValidCoord(adjCol, lowerAdjRow)) {
      neighbors.push({ col: adjCol, row: lowerAdjRow });
    }
  }

  return neighbors;
}

export function areAdjacent(a: GridCoord, b: GridCoord): boolean {
  if (a.col === b.col && a.row === b.row) return false;
  return getNeighbors(a.col, a.row).some((n) => n.col === b.col && n.row === b.row);
}

export function coordKey(c: GridCoord): string {
  return `${c.col},${c.row}`;
}
