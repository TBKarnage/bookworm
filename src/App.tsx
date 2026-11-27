import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clock,
  Flame,
  HelpCircle,
  RefreshCw,
  RotateCcw,
  Settings as SettingsIcon,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import { APP_NAME, APP_VERSION, type AppSettings } from './config/appDefaults';
import {
  BOOKSHELF_THEMES,
  type BookshelfTheme,
  type LexSkin,
} from './data/themesAndTomes';
import {
  advanceBurningTiles,
  calculateWordScore,
  chainDisplayWord,
  chainToWord,
  checkBottomRowBurning,
  checkThemedTomeDiscoveries,
  createInitialBoard,
  getLevelScoreThreshold,
  hasAnyValidWord,
  isValidChainPath,
  pickBestHint,
  pickBonusWord,
  remapChainByTileIds,
  removeAndRefillBoard,
  sanitizeBoard,
  scrambleBoard,
  shouldSpawnBurningOnTurn,
  spawnBurningTilesAtTop,
  type BoardGrid,
  type GameMode,
  type TileData,
} from './engine/gameEngine';
import { getColumnHeight, type GridCoord } from './engine/hexGrid';
import { getDictionaryTrie } from './engine/trie';
import {
  createDefaultProfile,
  mergeLoadedBundle,
  type FeedbackEntry,
  type PersistedBundle,
  type PlayerProfile,
} from './types/gameState';
import { soundEngine } from './utils/audio';
import { decodeSaveCode, encodeSaveCode, navigateToHub, safeGetItem, safeRemoveItem, safeSetItem } from './utils/storage';
import { HexBoard } from './components/HexBoard';
import { LexMascot, type LexMood } from './components/LexMascot';
import { LibraryModal } from './components/LibraryModal';
import { WardrobeModal } from './components/WardrobeModal';
import { SettingsModal } from './components/SettingsModal';

const STORAGE_KEY = 'bookworm_save_v1';

function getActionIntervalSeconds(level: number): number {
  return Math.max(7, 15 - Math.floor((level - 1) * 0.9));
}

function loadInitialBundle(): PersistedBundle {
  const rawStr = safeGetItem(STORAGE_KEY);
  if (!rawStr) return mergeLoadedBundle(null);
  try {
    const parsed = JSON.parse(rawStr) as Partial<PersistedBundle>;
    return mergeLoadedBundle(parsed);
  } catch {
    return mergeLoadedBundle(null);
  }
}

export const App: React.FC = () => {
  const trie = useMemo(() => getDictionaryTrie(), []);
  const initialBundle = useMemo(() => loadInitialBundle(), []);

  const [settings, setSettings] = useState<AppSettings>(initialBundle.settings);
  const [profile, setProfile] = useState<PlayerProfile>(initialBundle.profile);
  const [feedbackInbox, setFeedbackInbox] = useState<FeedbackEntry[]>(initialBundle.feedbackInbox);

  const [mode, setMode] = useState<GameMode>(initialBundle.activeRun?.mode ?? 'classic');
  const [bonusWord, setBonusWord] = useState<string>(
    () => initialBundle.activeRun?.bonusWord || pickBonusWord(1),
  );
  const [board, setBoard] = useState<BoardGrid>(() => {
    if (
      initialBundle.activeRun &&
      !initialBundle.activeRun.isGameOver &&
      initialBundle.activeRun.board
    ) {
      const cleaned = sanitizeBoard(initialBundle.activeRun.board);
      if (cleaned) return cleaned;
    }
    return createInitialBoard(initialBundle.activeRun?.bonusWord || 'STORY', trie);
  });
  const [score, setScore] = useState<number>(
    initialBundle.activeRun && !initialBundle.activeRun.isGameOver
      ? initialBundle.activeRun.score
      : 0,
  );
  const [level, setLevel] = useState<number>(
    initialBundle.activeRun && !initialBundle.activeRun.isGameOver
      ? initialBundle.activeRun.level
      : 1,
  );
  const [wordsInRun, setWordsInRun] = useState<number>(
    initialBundle.activeRun && !initialBundle.activeRun.isGameOver
      ? initialBundle.activeRun.wordsInRun
      : 0,
  );
  const [shortWordStreak, setShortWordStreak] = useState<number>(
    initialBundle.activeRun && !initialBundle.activeRun.isGameOver
      ? initialBundle.activeRun.shortWordStreak
      : 0,
  );
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [actionSecondsLeft, setActionSecondsLeft] = useState<number>(
    initialBundle.activeRun?.actionSecondsLeft ?? getActionIntervalSeconds(1),
  );

  const [selectedChain, setSelectedChain] = useState<GridCoord[]>([]);
  const [hintChain, setHintChain] = useState<GridCoord[]>([]);
  const [lexMessage, setLexMessage] = useState<string>('Welcome! Chain 3+ letters to feed Lex!');
  const [isExcited, setIsExcited] = useState<boolean>(false);
  const [toastBanner, setToastBanner] = useState<string | null>(null);
  const [invalidShake, setInvalidShake] = useState<boolean>(false);

  // Modals & Live Preview
  const [openModal, setOpenModal] = useState<'library' | 'wardrobe' | 'settings' | null>(null);
  const [previewSkinId, setPreviewSkinId] = useState<string | null>(null);
  const [previewThemeId, setPreviewThemeId] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const excitedTimerRef = useRef<number | null>(null);

  const triggerExcited = useCallback(() => {
    setIsExcited(true);
    if (excitedTimerRef.current) window.clearTimeout(excitedTimerRef.current);
    excitedTimerRef.current = window.setTimeout(() => {
      setIsExcited(false);
    }, 2600);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastBanner(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastBanner(null);
    }, 3400);
  }, []);

  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  // Persist bundle to localStorage
  useEffect(() => {
    const bundle: PersistedBundle = {
      version: 1,
      settings,
      profile,
      feedbackInbox,
      activeRun: {
        mode,
        board,
        score,
        level,
        wordsInRun,
        bonusWord,
        shortWordStreak,
        isGameOver,
        actionSecondsLeft,
      },
    };
    safeSetItem(STORAGE_KEY, JSON.stringify(bundle));
  }, [
    settings,
    profile,
    feedbackInbox,
    mode,
    board,
    score,
    level,
    wordsInRun,
    bonusWord,
    shortWordStreak,
    isGameOver,
    actionSecondsLeft,
  ]);

  const activeTheme = useMemo(() => {
    const targetId = previewThemeId ?? profile.selectedThemeId;
    return BOOKSHELF_THEMES.find((t) => t.id === targetId) ?? BOOKSHELF_THEMES[0];
  }, [previewThemeId, profile.selectedThemeId]);

  const activeSkinId = previewSkinId ?? profile.selectedSkinId;

  // Check if any burning tile is dangerously close to bottom
  const hasDangerBurn = useMemo(() => {
    for (let col = 0; col < board.length; col += 1) {
      const h = getColumnHeight(col);
      for (let row = Math.max(0, h - 2); row < h; row += 1) {
        if (board[col]?.[row]?.tier === 'burning') return true;
      }
    }
    return false;
  }, [board]);

  const lexMood: LexMood = useMemo(() => {
    if (isGameOver) return 'gameover';
    if (hasDangerBurn) return 'danger';
    if (isExcited) return 'excited';
    return 'idle';
  }, [isGameOver, hasDangerBurn, isExcited]);

  // Selected TileData chain & live word validation
  const selectedTiles: TileData[] = useMemo(() => {
    const list: TileData[] = [];
    for (const c of selectedChain) {
      const t = board[c.col]?.[c.row];
      if (t) list.push(t);
    }
    return list;
  }, [board, selectedChain]);

  const currentWordUpper = useMemo(() => chainToWord(selectedTiles), [selectedTiles]);
  const currentWordDisplay = useMemo(() => chainDisplayWord(selectedTiles), [selectedTiles]);
  const isCurrentWordValid = useMemo(
    () =>
      selectedTiles.length >= 2 &&
      currentWordUpper.length >= 3 &&
      isValidChainPath(selectedChain) &&
      trie.isWord(currentWordUpper),
    [selectedTiles, currentWordUpper, selectedChain, trie],
  );

  const liveScorePreview = useMemo(() => {
    if (!isCurrentWordValid) return null;
    return calculateWordScore(selectedTiles, level, bonusWord);
  }, [isCurrentWordValid, selectedTiles, level, bonusWord]);

  const startNewGame = useCallback(
    (targetMode: GameMode = mode) => {
      const freshBonus = pickBonusWord(1);
      const freshBoard = createInitialBoard(freshBonus, trie);
      setMode(targetMode);
      setBonusWord(freshBonus);
      setBoard(freshBoard);
      setScore(0);
      setLevel(1);
      setWordsInRun(0);
      setShortWordStreak(0);
      setIsGameOver(false);
      setSelectedChain([]);
      setHintChain([]);
      setActionSecondsLeft(getActionIntervalSeconds(1));
      setLexMessage(
        targetMode === 'action'
          ? 'Action Mode! Spell fast before fire drops!'
          : 'Fresh parchment! Chain 3+ letters!',
      );
      setProfile((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          totalGamesPlayed: prev.stats.totalGamesPlayed + 1,
        },
      }));
    },
    [mode, trie],
  );

  // Keep fresh refs for Action Mode timer so we never nest setBoard inside setActionSecondsLeft
  const boardRef = useRef(board);
  const selectedChainRef = useRef(selectedChain);
  useEffect(() => {
    boardRef.current = board;
  }, [board]);
  useEffect(() => {
    selectedChainRef.current = selectedChain;
  }, [selectedChain]);

  // Action Mode Real-Time Tick
  useEffect(() => {
    if (mode !== 'action' || isGameOver || openModal !== null) return undefined;

    const interval = window.setInterval(() => {
      setActionSecondsLeft((prevSec) => Math.max(0, prevSec - 1));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [mode, isGameOver, openModal]);

  useEffect(() => {
    if (mode !== 'action' || isGameOver || openModal !== null || actionSecondsLeft > 0) {
      return;
    }

    const currBoard = boardRef.current;
    const burnStep = advanceBurningTiles(currBoard, bonusWord, settings.relaxedMode);

    if (burnStep.reachedBottom && !settings.relaxedMode) {
      soundEngine.playGameOver();
      setBoard(burnStep.board);
      setIsGameOver(true);
      setSelectedChain([]);
      setHintChain([]);
      setLexMessage('Oh no! A burning tile singed the bottom shelf!');
      return;
    }

    let nextBoard = spawnBurningTilesAtTop(burnStep.board, 1);
    if (!hasAnyValidWord(nextBoard, trie)) {
      nextBoard = scrambleBoard(nextBoard, bonusWord, false, level, trie);
      setSelectedChain([]);
    } else {
      // Keep the player's active selection synced to the exact same tile IDs after any column shifts!
      const remapped = remapChainByTileIds(currBoard, nextBoard, selectedChainRef.current);
      setSelectedChain(remapped);
    }

    setBoard(nextBoard);
    setHintChain([]);
    soundEngine.playBurnWarning();
    setLexMessage('Sizzle! Action heat spawned a Burning tile!');
    setActionSecondsLeft(getActionIntervalSeconds(level));
  }, [actionSecondsLeft, mode, isGameOver, openModal, bonusWord, settings.relaxedMode, level, trie]);

  const handleSubmitChain = useCallback(
    (chainOverride?: GridCoord[], fromSwipe = false) => {
      if (isGameOver) return;
      const chain = chainOverride ?? selectedChain;
      if (chain.length === 0) return;

      const tiles: TileData[] = [];
      for (const c of chain) {
        const t = board[c.col]?.[c.row];
        if (t) tiles.push(t);
      }
      const wordUpper = chainToWord(tiles);

      if (!isValidChainPath(chain) || wordUpper.length < 3 || !trie.isWord(wordUpper)) {
        if (!fromSwipe) {
          soundEngine.playInvalidWord();
          setInvalidShake(true);
          window.setTimeout(() => setInvalidShake(false), 380);
          setLexMessage(
            wordUpper.length < 3
              ? 'Words need at least 3 letters!'
              : `"${wordUpper}" isn't in Lex's Dictionary!`,
          );
        } else {
          // On swipe release of non-word, clear selection cleanly
          soundEngine.playClear();
          setSelectedChain([]);
        }
        return;
      }

      // Valid Word! Calculate score, gems, level, bonus word & tome discoveries!
      const breakdown = calculateWordScore(tiles, level, bonusWord);
      const isBonusMatch = breakdown.bonusWordPayout > 0;
      soundEngine.playWordSubmit(breakdown.letterLength, isBonusMatch);

      const newScore = score + breakdown.totalScore;
      let newLevel = level;
      while (newScore >= getLevelScoreThreshold(newLevel)) {
        newLevel += 1;
      }
      const didLevelUp = newLevel > level;
      if (didLevelUp) {
        window.setTimeout(() => soundEngine.playLevelUp(), 180);
      }

      const nextWordsInRun = wordsInRun + 1;
      const nextShortStreak = breakdown.letterLength <= 3 ? shortWordStreak + 1 : 0;
      const nextBonusWord = isBonusMatch ? pickBonusWord(newLevel, bonusWord) : bonusWord;

      // 1. Remove & Refill + Spawn Reward Gem
      let nextBoard = removeAndRefillBoard(
        board,
        chain,
        breakdown.spawnedGem,
        nextBonusWord,
      );

      // 2. Classic Mode: advance existing Burning tiles AFTER submitting word, then possibly spawn new Burning tiles
      let triggeredGameOver = false;
      if (mode === 'classic') {
        const burnRes = advanceBurningTiles(nextBoard, nextBonusWord, settings.relaxedMode);
        nextBoard = burnRes.board;
        if (burnRes.reachedBottom && !settings.relaxedMode) {
          triggeredGameOver = true;
        } else {
          const spawnCount = shouldSpawnBurningOnTurn(
            breakdown.letterLength,
            newLevel,
            nextShortStreak,
          );
          if (spawnCount > 0) {
            nextBoard = spawnBurningTilesAtTop(nextBoard, spawnCount);
            soundEngine.playBurnWarning();
          }
        }
      } else {
        // In Action mode, check if gravity dropped a burning tile onto the bottom row
        const bottomCheck = checkBottomRowBurning(nextBoard, settings.relaxedMode);
        nextBoard = bottomCheck.board;
        if (bottomCheck.reachedBottom && !settings.relaxedMode) {
          triggeredGameOver = true;
        } else if (breakdown.letterLength >= 5) {
          // Submitting a 5+ letter word adds +3s breathing room!
          setActionSecondsLeft((s) => Math.min(getActionIntervalSeconds(newLevel) + 3, s + 3));
        }
      }

      // 3. Automatic Deadlock Detection (< 1 ms via Trie DFS): free scramble if 0 playable words!
      let didFreeScramble = false;
      if (!triggeredGameOver && !hasAnyValidWord(nextBoard, trie)) {
        nextBoard = scrambleBoard(nextBoard, nextBonusWord, false, newLevel, trie);
        didFreeScramble = true;
      }

      // 4. Check Themed Tome Discoveries & Update Profile
      const discoveries = checkThemedTomeDiscoveries(wordUpper, profile.discoveredTomeWords);
      const tomeBonusCoins = discoveries.length * 10 + (didLevelUp ? (newLevel - level) * 8 : 0);
      const totalCoinsAdded = breakdown.coinsEarned + tomeBonusCoins;

      setProfile((prev) => {
        const updatedTomes = { ...prev.discoveredTomeWords };
        for (const d of discoveries) {
          updatedTomes[d.tomeId] = [...(updatedTomes[d.tomeId] ?? []), d.word];
        }

        const bestClassic =
          mode === 'classic'
            ? Math.max(prev.stats.highScoreClassic, newScore)
            : prev.stats.highScoreClassic;
        const bestAction =
          mode === 'action'
            ? Math.max(prev.stats.highScoreAction, newScore)
            : prev.stats.highScoreAction;

        const longest =
          breakdown.letterLength > prev.stats.longestWord.length
            ? { word: wordUpper, length: breakdown.letterLength }
            : prev.stats.longestWord;

        const highestWord =
          breakdown.totalScore > prev.stats.highestScoringWord.score
            ? { word: wordUpper, score: breakdown.totalScore }
            : prev.stats.highestScoringWord;

        return {
          ...prev,
          coins: prev.coins + totalCoinsAdded,
          discoveredTomeWords: updatedTomes,
          stats: {
            ...prev.stats,
            highScoreClassic: bestClassic,
            highScoreAction: bestAction,
            highestLevel: Math.max(prev.stats.highestLevel, newLevel),
            totalWordsSpelled: prev.stats.totalWordsSpelled + 1,
            mostWordsSingleGame: Math.max(prev.stats.mostWordsSingleGame, nextWordsInRun),
            longestWord: longest,
            highestScoringWord: highestWord,
            bonusWordsCompleted: prev.stats.bonusWordsCompleted + (isBonusMatch ? 1 : 0),
          },
        };
      });

      setBoard(nextBoard);
      setScore(newScore);
      setLevel(newLevel);
      setWordsInRun(nextWordsInRun);
      setShortWordStreak(nextShortStreak);
      setBonusWord(nextBonusWord);
      setSelectedChain([]);
      setHintChain([]);

      if (triggeredGameOver) {
        soundEngine.playGameOver();
        setIsGameOver(true);
        setLexMessage('Singed! A Burning tile burned through the bottom row!');
        return;
      }

      if (breakdown.letterLength >= 5 || isBonusMatch || didLevelUp) {
        triggerExcited();
      }

      if (discoveries.length > 0) {
        showToast(
          `📖 New Tome Word: "${discoveries[0].word}" added to ${discoveries[0].tomeTitle}! (+10 ⭐)`,
        );
      } else if (isBonusMatch) {
        showToast(`🎯 Bonus Word "${wordUpper}"! +${breakdown.bonusWordPayout} pts & Gem Spawned!`);
      } else if (didLevelUp) {
        showToast(`🎉 Level ${newLevel} Reached! Higher multipliers unlocked!`);
      } else if (didFreeScramble) {
        showToast('🔄 No valid words left — Free Library Scramble!');
      }

      if (breakdown.lexExclamation) {
        setLexMessage(`${breakdown.lexExclamation} "${wordUpper}" +${breakdown.totalScore} pts!`);
      } else {
        setLexMessage(`"${wordUpper}" +${breakdown.totalScore} pts!`);
      }
    },
    [
      isGameOver,
      selectedChain,
      board,
      trie,
      level,
      bonusWord,
      score,
      wordsInRun,
      shortWordStreak,
      mode,
      settings.relaxedMode,
      profile.discoveredTomeWords,
      showToast,
      triggerExcited,
    ],
  );

  // Manual Scramble (Clicking Lex or Scramble button)
  const handleManualScramble = useCallback(() => {
    if (isGameOver) return;
    soundEngine.playScramble();
    const nextBoard = scrambleBoard(board, bonusWord, true, level, trie);
    setBoard(nextBoard);
    setSelectedChain([]);
    setHintChain([]);
    setLexMessage('Board scrambled! Watch out for new Burning tiles at the top!');
  }, [isGameOver, board, bonusWord, level, trie]);

  // Helpful Word Hint
  const handleShowHint = useCallback(() => {
    if (isGameOver) return;
    const match = pickBestHint(board, trie);
    if (!match) {
      const freeBoard = scrambleBoard(board, bonusWord, false, level, trie);
      setBoard(freeBoard);
      setLexMessage('No words were left — Lex gave you a Free Scramble!');
      return;
    }
    soundEngine.playTileSelect(2);
    setSelectedChain([]);
    setHintChain(match.coords);
    setLexMessage(`Hint: Try "${match.word[0]}..." (${match.word.length} letters)!`);
  }, [isGameOver, board, trie, bonusWord, level]);

  // Keyboard support for desktop/iPad keyboards
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (openModal !== null || isGameOver) return;
      if (ev.key === 'Enter' && selectedChain.length >= 2) {
        ev.preventDefault();
        handleSubmitChain();
      } else if (ev.key === 'Backspace' && selectedChain.length > 0) {
        ev.preventDefault();
        soundEngine.playBacktrack();
        setSelectedChain((prev) => prev.slice(0, -1));
      } else if (ev.key === 'Escape' && selectedChain.length > 0) {
        ev.preventDefault();
        soundEngine.playClear();
        setSelectedChain([]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openModal, isGameOver, selectedChain, handleSubmitChain]);

  // Level progress bar percentage
  const prevThreshold = level <= 1 ? 0 : getLevelScoreThreshold(level - 1);
  const nextThreshold = getLevelScoreThreshold(level);
  const levelProgressPct = Math.min(
    100,
    Math.max(0, ((score - prevThreshold) / Math.max(1, nextThreshold - prevThreshold)) * 100),
  );

  const totalTomeWordsFound = useMemo(
    () =>
      Object.values(profile.discoveredTomeWords).reduce((sum, arr) => sum + arr.length, 0),
    [profile.discoveredTomeWords],
  );

  const handleUnlockAndEquipSkin = (skin: LexSkin) => {
    const owned = settings.unlockAllCosmetics || profile.unlockedSkins.includes(skin.id);
    if (owned) {
      setProfile((p) => ({ ...p, selectedSkinId: skin.id }));
      soundEngine.playTileSelect(4);
      return;
    }
    if (profile.coins < skin.cost) return;
    soundEngine.playLevelUp();
    setProfile((p) => ({
      ...p,
      coins: p.coins - skin.cost,
      unlockedSkins: [...p.unlockedSkins, skin.id],
      selectedSkinId: skin.id,
    }));
  };

  const handleUnlockAndEquipTheme = (theme: BookshelfTheme) => {
    const owned = settings.unlockAllCosmetics || profile.unlockedThemes.includes(theme.id);
    if (owned) {
      setProfile((p) => ({ ...p, selectedThemeId: theme.id }));
      soundEngine.playTileSelect(4);
      return;
    }
    if (profile.coins < theme.cost) return;
    soundEngine.playLevelUp();
    setProfile((p) => ({
      ...p,
      coins: p.coins - theme.cost,
      unlockedThemes: [...p.unlockedThemes, theme.id],
      selectedThemeId: theme.id,
    }));
  };

  const handleExportSaveCode = () =>
    encodeSaveCode({
      version: 1,
      settings,
      profile,
      feedbackInbox,
      activeRun: null,
    });

  const handleImportSaveCode = (code: string): boolean => {
    const decoded = decodeSaveCode<Partial<PersistedBundle>>(code);
    if (!decoded || !decoded.profile) return false;
    const merged = mergeLoadedBundle(decoded);
    setSettings(merged.settings);
    setProfile(merged.profile);
    setFeedbackInbox(merged.feedbackInbox);
    return true;
  };

  const handleResetAllProgress = () => {
    safeRemoveItem(STORAGE_KEY);
    setProfile(createDefaultProfile());
    setPreviewSkinId(null);
    setPreviewThemeId(null);
    startNewGame('classic');
    showToast('Progress reset! Fresh Bookshelf ready.');
  };

  const handleSubmitFeedback = (
    entry: Omit<FeedbackEntry, 'id' | 'createdAt' | 'appVersion'>,
  ) => {
    const fullEntry: FeedbackEntry = {
      ...entry,
      id: `fb_${Date.now()}`,
      createdAt: new Date().toISOString(),
      appVersion: APP_VERSION,
    };
    setFeedbackInbox((prev) => [fullEntry, ...prev]);

    // Optional parent webhook dispatch (non-blocking)
    if (settings.parentWebhookUrl) {
      const textSummary =
        fullEntry.kind === 'bug'
          ? `[${APP_NAME} v${APP_VERSION}] 🐞 Bug: ${fullEntry.whatHappened} (while ${fullEntry.whatDoing}). Note: ${fullEntry.note || 'none'}`
          : `[${APP_NAME} v${APP_VERSION}] 💡 Idea: ${fullEntry.note}`;
      fetch(settings.parentWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textSummary, content: textSummary, report: fullEntry }),
      }).catch(() => {
        // Offline / CORS safe fallback — already saved to local inbox
      });
    }
  };

  const actionMaxSec = getActionIntervalSeconds(level);
  const actionPct = Math.min(100, Math.max(0, (actionSecondsLeft / actionMaxSec) * 100));

  return (
    <div
      className="app-shell"
      style={{
        ['--bg-outer' as string]: activeTheme.bgOuter,
        ['--wood-primary' as string]: activeTheme.woodPrimary,
        ['--wood-secondary' as string]: activeTheme.woodSecondary,
        ['--wood-border' as string]: activeTheme.woodBorder,
        ['--brass-accent' as string]: activeTheme.brassAccent,
        ['--board-well-bg' as string]: activeTheme.boardWellBg,
      }}
      onPointerDown={() => soundEngine.unlock()}
    >
      {/* Top HUD Bar */}
      <header className="top-hud">
        <div className="hud-left">
          <button
            type="button"
            id="hub-back-btn"
            className="hub-btn"
            onClick={navigateToHub}
            title="Back to games.burks.pro"
          >
            <ArrowLeft size={15} /> Hub
          </button>
          <h1 className="game-title">Bookworm</h1>
        </div>

        <div className="hud-center">
          <div className="mode-Seg" role="group" aria-label="Game Mode">
            <button
              type="button"
              id="mode-classic-btn"
              className={`mode-btn ${mode === 'classic' ? 'is-active' : ''}`}
              onClick={() => {
                if (mode !== 'classic') startNewGame('classic');
              }}
            >
              Classic
            </button>
            <button
              type="button"
              id="mode-action-btn"
              className={`mode-btn ${mode === 'action' ? 'is-active' : ''}`}
              onClick={() => {
                if (mode !== 'action') startNewGame('action');
              }}
            >
              <Clock size={13} /> Action
            </button>
          </div>
          <button
            type="button"
            id="new-game-btn"
            className="hud-icon-pill"
            onClick={() => startNewGame(mode)}
            title="Start New Game"
          >
            <RotateCcw size={14} /> <span className="hide-xs">New</span>
          </button>
        </div>

        <div className="hud-right">
          <span className="stars-badge" title="Bookworm Stars for Outfits & Themes">
            ⭐ {profile.coins}
          </span>
          <button
            type="button"
            id="open-library-btn"
            className="hud-icon-pill"
            onClick={() => setOpenModal('library')}
            title="Lex's Grand Bookshelf"
          >
            <BookOpen size={15} />
            <span className="hide-sm">Library</span>
            {totalTomeWordsFound > 0 && (
              <span className="mini-count">{totalTomeWordsFound}</span>
            )}
          </button>
          <button
            type="button"
            id="open-wardrobe-btn"
            className="hud-icon-pill"
            onClick={() => setOpenModal('wardrobe')}
            title="Outfits & Study Themes"
          >
            <Sparkles size={15} />
            <span className="hide-sm">Style</span>
          </button>
          <button
            type="button"
            id="open-settings-btn"
            className="hud-gear-btn"
            onClick={() => setOpenModal('settings')}
            aria-label="Open Settings"
            title="Settings"
          >
            <SettingsIcon size={18} />
          </button>
        </div>
      </header>

      {/* Main Cozy Bookcase Workspace */}
      <main className="bookcase-main">
        {/* Left Sidebar (Desktop/iPad) / Compact Strip (Phone) */}
        <aside className="lex-sidebar">
          <div className="lex-alcove-card">
            <button
              type="button"
              id="lex-mascot-scramble-trigger"
              className="lex-avatar-btn"
              onClick={handleManualScramble}
              disabled={isGameOver}
              title="Tap Lex to Scramble Board (Spawns Burning Tiles!)"
            >
              <LexMascot skinId={activeSkinId} mood={lexMood} size={96} />
            </button>
            <div className="lex-speech-box" aria-live="polite">
              <p>{lexMessage}</p>
            </div>
          </div>

          <div className="stats-and-meter-row">
            <div className="score-plaque">
              <div className="stat-block">
                <span className="stat-label">SCORE</span>
                <strong className="stat-number" id="current-score-value">
                  {score.toLocaleString()}
                </strong>
              </div>
              <div className="stat-block">
                <span className="stat-label">
                  LEVEL {level} <span className="hide-sm">· {nextThreshold.toLocaleString()} NEXT</span>
                </span>
                <div className="level-bar-horizontal" title="Progress to next level">
                  <div
                    className="level-bar-fill"
                    style={{ width: `${levelProgressPct}%` }}
                  />
                </div>
              </div>
              <div className="stat-block hide-sm">
                <span className="stat-label">WORDS SPELLED</span>
                <strong className="stat-sub-number">{wordsInRun}</strong>
              </div>
              <div className="gem-legend-box hide-sm">
                <span className="stat-label">GEM REWARDS</span>
                <div className="gem-legend-pills">
                  <span className="gem-chip gem-green">5L · 1.5×</span>
                  <span className="gem-chip gem-gold">6L · 2×</span>
                  <span className="gem-chip gem-sapphire">7L · 3×</span>
                  <span className="gem-chip gem-diamond">8L · 4×</span>
                </div>
              </div>
              {mode === 'action' && (
                <div className="stat-block action-timer-block">
                  <span className="stat-label">
                    🔥 HEAT DROP IN {actionSecondsLeft}s
                  </span>
                  <div className="action-bar-track">
                    <div
                      className="action-bar-fill"
                      style={{ width: `${actionPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Vertical Level Bar on Desktop/iPad */}
            <div className="vertical-level-meter" aria-hidden="true" title={`Level ${level}`}>
              <div
                className="vertical-level-fill"
                style={{ height: `${levelProgressPct}%` }}
              />
              <span className="vertical-level-tag">Lv.{level}</span>
            </div>
          </div>

          <div className="sidebar-actions">
            <button
              type="button"
              id="scramble-board-btn"
              className="scramble-btn"
              disabled={isGameOver}
              onClick={handleManualScramble}
              title="Re-roll all letters (spawns Burning Red tiles!)"
            >
              <Shuffle size={15} /> Scramble <Flame size={14} className="fire-inline" />
            </button>

            {settings.wordHintsEnabled && (
              <button
                type="button"
                id="word-hint-btn"
                className="hint-btn"
                disabled={isGameOver}
                onClick={handleShowHint}
                title="Highlight a playable word on the board"
              >
                <HelpCircle size={15} /> Hint
              </button>
            )}
          </div>
        </aside>

        {/* Center/Right Board Column */}
        <section className="board-column">
          {/* Bonus Word + Active Word Chain Plaque */}
          <div className="top-word-plaques">
            <div className="bonus-word-banner" id="bonus-word-banner">
              <div className="bonus-left">
                <span className="bonus-tag">BONUS WORD</span>
                <strong className="bonus-letters">{bonusWord}</strong>
              </div>
              <div className="bonus-right">
                <span className="bonus-reward">+{500 * level} pts &amp; Gem</span>
                <button
                  type="button"
                  className="bonus-skip-btn"
                  onClick={() => {
                    const nextB = pickBonusWord(level, bonusWord);
                    setBonusWord(nextB);
                    soundEngine.playTileSelect(1);
                  }}
                  title="Pick another Bonus Word"
                  aria-label="New Bonus Word"
                >
                  <RefreshCw size={12} />
                </button>
              </div>
            </div>

            <div
              className={`active-chain-bar ${isCurrentWordValid ? 'is-valid' : ''} ${invalidShake ? 'shake-anim' : ''}`}
              id="active-chain-bar"
            >
              {selectedTiles.length === 0 ? (
                <span className="chain-placeholder">
                  {settings.relaxedMode
                    ? '🌿 Cozy Mode · Tap or swipe adjacent letters!'
                    : 'Tap or swipe adjacent letters · 5+ letters spawn Gems!'}
                </span>
              ) : (
                <>
                  <div className="chain-word-readout">
                    <strong className="chain-letters" id="active-word-text">
                      {currentWordDisplay}
                    </strong>
                    {liveScorePreview ? (
                      <span className="valid-score-pill">
                        ✓ +{liveScorePreview.totalScore} pts
                        {liveScorePreview.spawnedGem
                          ? ` · +${liveScorePreview.spawnedGem.toUpperCase()}`
                          : ''}
                      </span>
                    ) : (
                      <span className="pending-pill">
                        {currentWordUpper.length < 3
                          ? `${currentWordUpper.length}/3 letters`
                          : 'Keep chaining...'}
                      </span>
                    )}
                  </div>
                  <div className="chain-controls">
                    <button
                      type="button"
                      id="submit-word-btn"
                      className="submit-word-btn"
                      disabled={!isCurrentWordValid}
                      onClick={() => handleSubmitChain( undefined, false )}
                    >
                      <Check size={16} /> Submit
                    </button>
                    <button
                      type="button"
                      id="clear-chain-btn"
                      className="clear-chain-btn"
                      onClick={() => {
                        soundEngine.playClear();
                        setSelectedChain([]);
                      }}
                      aria-label="Clear selected letters"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Toast Notification for Tomes / Level Ups */}
          {toastBanner && (
            <div className="floating-toast" role="status">
              {toastBanner}
            </div>
          )}

          {/* 52-Tile Offset Hexagonal Grid */}
          <div className="board-wrapper">
            <HexBoard
              board={board}
              selectedChain={selectedChain}
              hintChain={hintChain}
              disabled={isGameOver}
              onChangeChain={(next) => {
                setSelectedChain(next);
                if (next.length > 0 && hintChain.length > 0) {
                  setHintChain([]);
                }
              }}
              onSubmitChain={handleSubmitChain}
              onTileStepSound={(idx) => soundEngine.playTileSelect(idx)}
              onBacktrackSound={() => soundEngine.playBacktrack()}
              onClearSound={() => soundEngine.playClear()}
            />

            {/* Game Over Overlay */}
            {isGameOver && (
              <div className="gameover-overlay" id="gameover-overlay">
                <div className="gameover-scroll">
                  <h2>🔥 Bookshelf Singed!</h2>
                  <p>A Burning tile reached the bottom shelf of the library.</p>
                  <div className="gameover-stats">
                    <div>
                      <span>Final Score</span>
                      <strong>{score.toLocaleString()}</strong>
                    </div>
                    <div>
                      <span>Level</span>
                      <strong>{level}</strong>
                    </div>
                    <div>
                      <span>Words Spelled</span>
                      <strong>{wordsInRun}</strong>
                    </div>
                  </div>
                  <div className="gameover-actions">
                    <button
                      type="button"
                      id="play-again-btn"
                      className="primary-btn"
                      onClick={() => startNewGame(mode)}
                    >
                      <RotateCcw size={16} /> Play Again
                    </button>
                    {!settings.relaxedMode && (
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => {
                          setSettings((s) => ({ ...s, relaxedMode: true }));
                          startNewGame(mode);
                        }}
                      >
                        🌿 Play in Cozy Mode (No Burn Game Over)
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Modals */}
      {openModal === 'library' && (
        <LibraryModal profile={profile} onClose={() => setOpenModal(null)} />
      )}
      {openModal === 'wardrobe' && (
        <WardrobeModal
          profile={profile}
          unlockAllCosmetics={settings.unlockAllCosmetics}
          previewThemeId={previewThemeId}
          previewSkinId={previewSkinId}
          onPreviewTheme={setPreviewThemeId}
          onPreviewSkin={setPreviewSkinId}
          onUnlockAndEquipSkin={handleUnlockAndEquipSkin}
          onUnlockAndEquipTheme={handleUnlockAndEquipTheme}
          onClose={() => {
            setPreviewSkinId(null);
            setPreviewThemeId(null);
            setOpenModal(null);
          }}
        />
      )}
      {openModal === 'settings' && (
        <SettingsModal
          settings={settings}
          feedbackInbox={feedbackInbox}
          onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
          onExportSaveCode={handleExportSaveCode}
          onImportSaveCode={handleImportSaveCode}
          onResetAllProgress={handleResetAllProgress}
          onSubmitFeedback={handleSubmitFeedback}
          onClearFeedbackInbox={() => setFeedbackInbox([])}
          onClose={() => setOpenModal(null)}
        />
      )}
    </div>
  );
};

export default App;
