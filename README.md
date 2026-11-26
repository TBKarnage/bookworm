# Bookworm (`games.burks.pro/bookworm/`)

Cozy storybook library hexagonal word-chaining puzzle game built for iPad, phone, and desktop.

## Features

- **52-Tile Offset Hexagonal Grid:** 7 columns wide (odd columns 7 high, even columns 8 high shifted by half a tile) giving every interior tile 6 valid neighbors.
- **Dual Touch & Pointer Controls:** Both tap-to-chain (tap previous tile to backtrack, tap first tile to clear, tap tail tile or **Submit** to play) and continuous finger drag-to-connect.
- **263,000+ Word Prefix Tree (Trie):** Instant $O(L)$ word validation, `Qu` compound tile support (counts as 2 letters, 10 base points), and sub-millisecond DFS deadlock detection & Word Hints.
- **Special & Hazard Tiles:** Standard parchment tiles, Burning Red hazard tiles (blocked by Gem tiles; Game Over at bottom row unless Relaxed Cozy Mode is active), and Green (`1.5x`), Gold (`2x`), Sapphire (`3x`), and Diamond (`4x`) Gem tiles.
- **Classic & Action Modes + Cozy Assist:** Turn-based Classic strategy, real-time Action heat mode, plus optional Relaxed Cozy Mode & Word Hints.
- **Grand Bookshelf & Wardrobe:** Hall of Fame records, 5 interactive Themed Word Tomes, and unlockable Lex outfits & wood study themes with Live Preview.
- **`games.burks.pro` Standard Suite:** Native `← Hub` navigation, single-tap Settings modal, Base64 Save Backup/Restore, Kid-Guided Bugs & Ideas with voice dictation, and PIN-locked Parent controls.

## Development

```bash
npm install
npm run dev
npm test
npm run lint
npm run build
```

## Docker Build

```bash
docker build \
  --build-arg VITE_PARENT_WEBHOOK_URL="" \
  --build-arg VITE_PARENT_EMAIL="" \
  --build-arg VITE_PARENT_PIN="1234" \
  -t bookworm .
```
