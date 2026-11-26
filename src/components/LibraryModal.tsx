import React, { useState } from 'react';
import { BookOpen, Award, Flame, Sparkles, X } from 'lucide-react';
import { THEMED_TOMES, type ThemedTome } from '../data/themesAndTomes';
import type { PlayerProfile } from '../types/gameState';

interface LibraryModalProps {
  profile: PlayerProfile;
  onClose: () => void;
}

export const LibraryModal: React.FC<LibraryModalProps> = ({ profile, onClose }) => {
  const [selectedTomeId, setSelectedTomeId] = useState<string>(THEMED_TOMES[0].id);
  const activeTome: ThemedTome =
    THEMED_TOMES.find((t) => t.id === selectedTomeId) ?? THEMED_TOMES[0];
  const discoveredInActive = profile.discoveredTomeWords[activeTome.id] ?? [];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Lex's Library">
      <div className="modal-card modal-wide" id="library-modal">
        <div className="modal-header">
          <div className="modal-title-group">
            <BookOpen size={22} className="accent-icon" />
            <h2>Lex&apos;s Grand Bookshelf</h2>
          </div>
          <button
            type="button"
            className="icon-close-btn"
            id="close-library-btn"
            onClick={onClose}
            aria-label="Close Library"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-scroll-body">
          {/* Hall of Fame Records Shelf */}
          <section className="library-section">
            <h3 className="section-heading">
              <Award size={16} /> Hall of Fame Chronicles
            </h3>
            <div className="records-shelf-grid">
              <div className="record-tome-card">
                <span className="record-label">Longest Word</span>
                <strong className="record-value">
                  {profile.stats.longestWord.word || '—'}
                </strong>
                <span className="record-sub">
                  {profile.stats.longestWord.length > 0
                    ? `${profile.stats.longestWord.length} letters`
                    : 'Spell words to record!'}
                </span>
              </div>
              <div className="record-tome-card">
                <span className="record-label">Best Single Word</span>
                <strong className="record-value">
                  {profile.stats.highestScoringWord.word || '—'}
                </strong>
                <span className="record-sub">
                  {profile.stats.highestScoringWord.score > 0
                    ? `${profile.stats.highestScoringWord.score.toLocaleString()} pts`
                    : 'Chain gems for huge points!'}
                </span>
              </div>
              <div className="record-tome-card">
                <span className="record-label">Most Words (1 Game)</span>
                <strong className="record-value">
                  {profile.stats.mostWordsSingleGame}
                </strong>
                <span className="record-sub">
                  {profile.stats.totalWordsSpelled.toLocaleString()} lifetime words
                </span>
              </div>
              <div className="record-tome-card">
                <span className="record-label">Top Scores</span>
                <strong className="record-value">
                  {Math.max(
                    profile.stats.highScoreClassic,
                    profile.stats.highScoreAction,
                  ).toLocaleString()}
                </strong>
                <span className="record-sub">
                  Classic {profile.stats.highScoreClassic.toLocaleString()} · Action{' '}
                  {profile.stats.highScoreAction.toLocaleString()}
                </span>
              </div>
            </div>
          </section>

          {/* Themed Tomes Shelf */}
          <section className="library-section">
            <h3 className="section-heading">
              <Sparkles size={16} /> Themed Volumes (Spell Theme Words in Any Game!)
            </h3>
            <div className="bookshelf-spines">
              {THEMED_TOMES.map((tome) => {
                const found = (profile.discoveredTomeWords[tome.id] ?? []).length;
                const completed = found >= tome.targetCount;
                const isSelected = tome.id === activeTome.id;
                return (
                  <button
                    key={tome.id}
                    type="button"
                    id={`tome-spine-${tome.id}`}
                    className={`tome-spine-btn ${isSelected ? 'is-active' : ''} ${completed ? 'is-complete' : ''}`}
                    style={{
                      ['--spine-bg' as string]: tome.spineColor,
                      ['--spine-accent' as string]: tome.accentColor,
                    }}
                    onClick={() => setSelectedTomeId(tome.id)}
                  >
                    <span className="tome-spine-icon">{tome.icon}</span>
                    <span className="tome-spine-title">{tome.title}</span>
                    <span className="tome-spine-count">
                      {found}/{tome.targetCount} {completed ? '★' : ''}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="open-tome-panel">
              <div className="open-tome-header">
                <div>
                  <h4>
                    {activeTome.icon} {activeTome.title}
                  </h4>
                  <p className="open-tome-sub">{activeTome.subtitle}</p>
                </div>
                <span className="tome-badge">
                  {discoveredInActive.length >= activeTome.targetCount ? (
                    <>
                      <Flame size={14} /> Volume Mastered! ({discoveredInActive.length} found)
                    </>
                  ) : (
                    <>
                      {discoveredInActive.length} / {activeTome.targetCount} to Master (+10 ⭐ per
                      word)
                    </>
                  )}
                </span>
              </div>

              <div className="tome-words-cloud">
                {activeTome.words.slice(0, 24).map((w) => {
                  const isFound = discoveredInActive.includes(w);
                  return (
                    <span
                      key={w}
                      className={`tome-word-chip ${isFound ? 'is-found' : 'is-locked'}`}
                    >
                      {isFound ? `✓ ${w}` : `${w[0]}${'·'.repeat(w.length - 1)} (${w.length})`}
                    </span>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
