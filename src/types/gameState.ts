import { APP_DEFAULT_SETTINGS, type AppSettings } from '../config/appDefaults';
import type { BoardGrid, GameMode } from '../engine/gameEngine';

export interface LibraryStats {
  highScoreClassic: number;
  highScoreAction: number;
  highestLevel: number;
  totalWordsSpelled: number;
  totalGamesPlayed: number;
  longestWord: { word: string; length: number };
  highestScoringWord: { word: string; score: number };
  mostWordsSingleGame: number;
  bonusWordsCompleted: number;
}

export interface PlayerProfile {
  coins: number;
  unlockedSkins: string[];
  selectedSkinId: string;
  unlockedThemes: string[];
  selectedThemeId: string;
  stats: LibraryStats;
  discoveredTomeWords: Record<string, string[]>;
}

export interface FeedbackEntry {
  id: string;
  kind: 'bug' | 'idea';
  whatHappened?: string;
  whatDoing?: string;
  note: string;
  createdAt: string;
  appVersion: string;
}

export interface ActiveRunSnapshot {
  mode: GameMode;
  board: BoardGrid;
  score: number;
  level: number;
  wordsInRun: number;
  bonusWord: string;
  shortWordStreak: number;
  isGameOver: boolean;
  actionSecondsLeft: number;
}

export interface PersistedBundle {
  version: number;
  settings: AppSettings;
  profile: PlayerProfile;
  feedbackInbox: FeedbackEntry[];
  activeRun: ActiveRunSnapshot | null;
}

export function createDefaultProfile(): PlayerProfile {
  return {
    coins: 40, // Starter library allowance so kids can explore the shop early
    unlockedSkins: ['classic'],
    selectedSkinId: 'classic',
    unlockedThemes: ['oak'],
    selectedThemeId: 'oak',
    stats: {
      highScoreClassic: 0,
      highScoreAction: 0,
      highestLevel: 1,
      totalWordsSpelled: 0,
      totalGamesPlayed: 0,
      longestWord: { word: '', length: 0 },
      highestScoringWord: { word: '', score: 0 },
      mostWordsSingleGame: 0,
      bonusWordsCompleted: 0,
    },
    discoveredTomeWords: {},
  };
}

export function mergeLoadedBundle(raw: Partial<PersistedBundle> | null): PersistedBundle {
  const defProfile = createDefaultProfile();
  if (!raw || typeof raw !== 'object') {
    return {
      version: 1,
      settings: { ...APP_DEFAULT_SETTINGS },
      profile: defProfile,
      feedbackInbox: [],
      activeRun: null,
    };
  }

  return {
    version: 1,
    settings: {
      ...APP_DEFAULT_SETTINGS,
      ...(raw.settings ?? {}),
    },
    profile: {
      ...defProfile,
      ...(raw.profile ?? {}),
      stats: {
        ...defProfile.stats,
        ...(raw.profile?.stats ?? {}),
      },
      discoveredTomeWords: {
        ...(raw.profile?.discoveredTomeWords ?? {}),
      },
    },
    feedbackInbox: Array.isArray(raw.feedbackInbox) ? raw.feedbackInbox : [],
    activeRun: raw.activeRun ?? null,
  };
}
