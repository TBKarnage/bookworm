import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BOARD_COLS,
  areAdjacent,
  coordKey,
  getColumnHeight,
  type GridCoord,
} from '../engine/hexGrid';
import { LETTER_POINTS, type BoardGrid, type TileData } from '../engine/gameEngine';

interface HexBoardProps {
  board: BoardGrid;
  selectedChain: GridCoord[];
  hintChain: GridCoord[];
  disabled: boolean;
  onChangeChain: (nextChain: GridCoord[]) => void;
  onSubmitChain: (chainOverride?: GridCoord[], fromSwipe?: boolean) => void;
  onTileStepSound: (chainIndex: number) => void;
  onBacktrackSound: () => void;
  onClearSound: () => void;
}

export const HexBoard: React.FC<HexBoardProps> = ({
  board,
  selectedChain,
  hintChain,
  disabled,
  onChangeChain,
  onSubmitChain,
  onTileStepSound,
  onBacktrackSound,
  onClearSound,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [tileSize, setTileSize] = useState<number>(58);

  // Pointer drag state ref so high-frequency pointermove never suffers stale closures
  const dragStateRef = useRef<{
    pointerId: number | null;
    startCoord: GridCoord | null;
    didDragToOtherTile: boolean;
    initialChainAtDown: GridCoord[];
    liveChain: GridCoord[];
  }>({
    pointerId: null,
    startCoord: null,
    didDragToOtherTile: false,
    initialChainAtDown: [],
    liveChain: [],
  });

  useEffect(() => {
    dragStateRef.current.liveChain = selectedChain;
  }, [selectedChain]);

  // If the board shifts underneath (e.g., Action Mode burn tick), abort any stale drag gesture
  useEffect(() => {
    dragStateRef.current.pointerId = null;
    dragStateRef.current.startCoord = null;
    dragStateRef.current.didDragToOtherTile = false;
  }, [board]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      // 7 columns wide, 8 tile-units high
      const maxW = Math.floor((rect.width - 10) / 7);
      const maxH = Math.floor((rect.height - 10) / 8);
      const computed = Math.max(34, Math.min(82, maxW, maxH));
      setTileSize(computed);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  const getTileTopY = useCallback(
    (col: number, row: number): number => {
      // 0-based col 0, 2, 4, 6 (7-tile odd cols) shift down by 0.5 tile
      // 0-based col 1, 3, 5 (8-tile even cols) start at 0
      const offsetRows = col % 2 === 0 ? row + 0.5 : row;
      return offsetRows * tileSize;
    },
    [tileSize],
  );

  const hitTestBoardPoint = useCallback(
    (clientX: number, clientY: number, isDragging: boolean): GridCoord | null => {
      const boardEl = boardRef.current;
      if (!boardEl || tileSize <= 0) return null;
      const rect = boardEl.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return null;

      const col = Math.floor(x / tileSize);
      if (col < 0 || col >= BOARD_COLS) return null;

      const shiftedY = col % 2 === 0 ? y - tileSize * 0.5 : y;
      if (shiftedY < 0) return null;
      const row = Math.floor(shiftedY / tileSize);
      const colHeight = getColumnHeight(col);
      if (row < 0 || row >= colHeight) return null;

      // During continuous drag, require pointer to enter inner 80% circle of tile
      // so diagonal swipes between staggered hex neighbors never snag corners accidentally!
      if (isDragging) {
        const cx = (col + 0.5) * tileSize;
        const cy = getTileTopY(col, row) + tileSize * 0.5;
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > tileSize * 0.44) {
          return null;
        }
      }

      return { col, row };
    },
    [tileSize, getTileTopY],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.button !== undefined && e.button !== 0) return;

    const hit = hitTestBoardPoint(e.clientX, e.clientY, false);
    if (!hit) return;

    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startCoord: hit,
      didDragToOtherTile: false,
      initialChainAtDown: [...selectedChain],
      liveChain: [...selectedChain],
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (disabled || st.pointerId !== e.pointerId || !st.startCoord) return;

    const hit = hitTestBoardPoint(e.clientX, e.clientY, true);
    if (!hit) return;

    // Still on initial pressed tile
    if (!st.didDragToOtherTile && hit.col === st.startCoord.col && hit.row === st.startCoord.row) {
      return;
    }

    // Transition into active swipe!
    if (!st.didDragToOtherTile) {
      st.didDragToOtherTile = true;
      // Start swipe from either existing tail (if startCoord was tail) or fresh from startCoord
      const prevTail = st.initialChainAtDown[st.initialChainAtDown.length - 1];
      let baseChain: GridCoord[];
      if (prevTail && prevTail.col === st.startCoord.col && prevTail.row === st.startCoord.row) {
        baseChain = [...st.initialChainAtDown];
      } else {
        baseChain = [st.startCoord];
        onTileStepSound(0);
      }
      st.liveChain = baseChain;
      onChangeChain(baseChain);
    }

    const chain = st.liveChain;
    const tail = chain[chain.length - 1];
    if (!tail) return;
    if (tail.col === hit.col && tail.row === hit.row) return;

    // Dragging back onto the previous tile backtracks smoothly!
    const prev = chain.length >= 2 ? chain[chain.length - 2] : null;
    if (prev && prev.col === hit.col && prev.row === hit.row) {
      const next = chain.slice(0, -1);
      st.liveChain = next;
      onBacktrackSound();
      onChangeChain(next);
      return;
    }

    // Extending onto an unvisited adjacent neighbor
    const alreadyInChain = chain.some((c) => c.col === hit.col && c.row === hit.row);
    if (!alreadyInChain && areAdjacent(tail, hit)) {
      const next = [...chain, hit];
      st.liveChain = next;
      onTileStepSound(next.length - 1);
      onChangeChain(next);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (st.pointerId !== e.pointerId) return;

    const startCoord = st.startCoord;
    const didDrag = st.didDragToOtherTile;
    const initialChain = st.initialChainAtDown;
    const finalSwipeChain = st.liveChain;

    dragStateRef.current.pointerId = null;
    dragStateRef.current.startCoord = null;

    if (disabled || !startCoord) return;

    if (didDrag) {
      // Completed a continuous drag gesture: if >= 2 tiles (or Qu+2), let parent submit if valid!
      if (finalSwipeChain.length >= 2) {
        onSubmitChain(finalSwipeChain, true);
      }
      return;
    }

    // Pure Tap Gesture! Follow exact Bookworm tap-chaining & backtracking rules:
    const len = initialChain.length;
    if (len === 0) {
      onTileStepSound(0);
      onChangeChain([startCoord]);
      return;
    }

    const tail = initialChain[len - 1];
    const prev = len >= 2 ? initialChain[len - 2] : null;
    const head = initialChain[0];

    // 1. Tapping the tail tile submits if >= 3 letters, or deselects if single tile
    if (tail.col === startCoord.col && tail.row === startCoord.row) {
      if (len === 1) {
        onClearSound();
        onChangeChain([]);
      } else {
        onSubmitChain(initialChain, false);
      }
      return;
    }

    // 2. Tapping the previous tile in the active chain deselects the tail tile (backtrack)
    if (prev && prev.col === startCoord.col && prev.row === startCoord.row) {
      onBacktrackSound();
      onChangeChain(initialChain.slice(0, -1));
      return;
    }

    // 3. Tapping the starting tile clears the entire selection
    if (head.col === startCoord.col && head.row === startCoord.row) {
      onClearSound();
      onChangeChain([]);
      return;
    }

    // 4. Tapping an unvisited adjacent neighbor appends to the active chain
    const alreadyVisited = initialChain.some(
      (c) => c.col === startCoord.col && c.row === startCoord.row,
    );
    if (!alreadyVisited && areAdjacent(tail, startCoord)) {
      const next = [...initialChain, startCoord];
      onTileStepSound(next.length - 1);
      onChangeChain(next);
      return;
    }

    // 5. Tapping a non-adjacent tile starts a fresh chain at that tile
    onTileStepSound(0);
    onChangeChain([startCoord]);
  };

  const selectedIndexMap = new Map<string, number>();
  selectedChain.forEach((c, idx) => selectedIndexMap.set(coordKey(c), idx));

  const hintIndexMap = new Map<string, number>();
  hintChain.forEach((c, idx) => hintIndexMap.set(coordKey(c), idx));

  const boardWidth = tileSize * BOARD_COLS;
  const boardHeight = tileSize * 8;

  const renderConnectorPath = (chain: GridCoord[], stroke: string, dash?: string) => {
    if (chain.length < 2) return null;
    const pts = chain
      .map((c) => {
        const cx = (c.col + 0.5) * tileSize;
        const cy = getTileTopY(c.col, c.row) + tileSize * 0.5;
        return `${cx.toFixed(1)},${cy.toFixed(1)}`;
      })
      .join(' ');
    return (
      <polyline
        points={pts}
        fill="none"
        stroke={stroke}
        strokeWidth={Math.max(3, tileSize * 0.085)}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dash}
        opacity={0.52}
      />
    );
  };

  const renderTile = (tile: TileData) => {
    const key = coordKey(tile);
    const selIdx = selectedIndexMap.get(key);
    const isSelected = selIdx !== undefined;
    const isTail = selIdx === selectedChain.length - 1 && selectedChain.length > 0;
    const hintIdx = hintIndexMap.get(key);
    const isHint = !isSelected && hintIdx !== undefined;

    const colHeight = getColumnHeight(tile.col);
    const isDangerWarning = tile.tier === 'burning' && tile.row >= colHeight - 2;

    const left = tile.col * tileSize;
    const top = getTileTopY(tile.col, tile.row);
    const pts = LETTER_POINTS[tile.letter] ?? 1;

    return (
      <div
        key={tile.id}
        id={`tile-${tile.col}-${tile.row}`}
        data-col={tile.col}
        data-row={tile.row}
        data-letter={tile.letter}
        data-tier={tile.tier}
        className={[
          'hex-tile',
          `tier-${tile.tier}`,
          isSelected ? 'is-selected' : '',
          isTail ? 'is-tail' : '',
          isHint ? 'is-hint' : '',
          isDangerWarning ? 'is-danger-bottom' : '',
          tile.isNew ? 'tile-drop-anim' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{
          width: `${tileSize}px`,
          height: `${tileSize}px`,
          left: `${left}px`,
          top: `${top}px`,
          ['--drop-rows' as string]: tile.dropDistance,
        }}
      >
        <div className="hex-tile-inner">
          <span
            className={`tile-letter ${tile.letter === 'Qu' ? 'tile-letter-qu' : ''}`}
            style={{
              fontSize: `${Math.round(tileSize * (tile.letter === 'Qu' ? 0.39 : 0.46))}px`,
            }}
          >
            {tile.letter}
          </span>
          <span
            className="tile-points"
            style={{ fontSize: `${Math.max(9, Math.round(tileSize * 0.18))}px` }}
          >
            {pts}
          </span>

          {tile.tier === 'burning' && (
            <span className="tile-badge tile-badge-fire" aria-hidden="true">
              🔥
            </span>
          )}
          {tile.tier === 'green' && (
            <span className="tile-badge tile-badge-gem" aria-hidden="true">
              1.5×
            </span>
          )}
          {tile.tier === 'gold' && (
            <span className="tile-badge tile-badge-gem" aria-hidden="true">
              2×
            </span>
          )}
          {tile.tier === 'sapphire' && (
            <span className="tile-badge tile-badge-gem" aria-hidden="true">
              3×
            </span>
          )}
          {tile.tier === 'diamond' && (
            <span className="tile-badge tile-badge-gem" aria-hidden="true">
              4×
            </span>
          )}
          {isSelected && (
            <span className="tile-chain-step" aria-hidden="true">
              {(selIdx ?? 0) + 1}
            </span>
          )}
        </div>
      </div>
    );
  };

  const allTiles = board.flat();

  return (
    <div ref={stageRef} className="board-stage" id="bookworm-board-stage">
      <div
        ref={boardRef}
        id="bookworm-hex-board"
        className="hex-board-well"
        style={{
          width: `${boardWidth}px`,
          height: `${boardHeight}px`,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Column divider grooves */}
        {Array.from({ length: BOARD_COLS - 1 }).map((_, idx) => (
          <div
            key={`groove-${idx}`}
            className="board-col-groove"
            style={{ left: `${(idx + 1) * tileSize}px` }}
          />
        ))}

        {/* Tiles (flattened for deterministic React key reconciliation) */}
        {allTiles.map((tile) => renderTile(tile))}

        {/* Connector lines above tiles (pointer-events: none) */}
        <svg
          className="chain-connector-svg"
          width={boardWidth}
          height={boardHeight}
          viewBox={`0 0 ${boardWidth} ${boardHeight}`}
        >
          {hintChain.length >= 2 &&
            selectedChain.length === 0 &&
            renderConnectorPath(hintChain, 'rgba(56, 189, 248, 0.78)', '6 6')}
          {selectedChain.length >= 2 &&
            renderConnectorPath(selectedChain, 'rgba(250, 204, 21, 0.92)')}
        </svg>
      </div>
    </div>
  );
};
