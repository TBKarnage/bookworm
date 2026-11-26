import React, { useState } from 'react';
import { Eye, Check, Lock, Sparkles, X } from 'lucide-react';
import {
  BOOKSHELF_THEMES,
  LEX_SKINS,
  type BookshelfTheme,
  type LexSkin,
} from '../data/themesAndTomes';
import type { PlayerProfile } from '../types/gameState';
import { LexMascot } from './LexMascot';

interface WardrobeModalProps {
  profile: PlayerProfile;
  unlockAllCosmetics: boolean;
  previewThemeId: string | null;
  previewSkinId: string | null;
  onPreviewTheme: (themeId: string | null) => void;
  onPreviewSkin: (skinId: string | null) => void;
  onUnlockAndEquipSkin: (skin: LexSkin) => void;
  onUnlockAndEquipTheme: (theme: BookshelfTheme) => void;
  onClose: () => void;
}

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  profile,
  unlockAllCosmetics,
  previewThemeId,
  previewSkinId,
  onPreviewTheme,
  onPreviewSkin,
  onUnlockAndEquipSkin,
  onUnlockAndEquipTheme,
  onClose,
}) => {
  const [tab, setTab] = useState<'skins' | 'themes'>('skins');
  const activePreviewSkin = previewSkinId ?? profile.selectedSkinId;
  const activePreviewTheme =
    BOOKSHELF_THEMES.find((t) => t.id === (previewThemeId ?? profile.selectedThemeId)) ??
    BOOKSHELF_THEMES[0];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Wardrobe & Themes">
      <div className="modal-card modal-wide" id="wardrobe-modal">
        <div className="modal-header">
          <div className="modal-title-group">
            <Sparkles size={22} className="accent-icon" />
            <h2>Lex&apos;s Wardrobe &amp; Study</h2>
          </div>
          <div className="header-right-row">
            <span className="coin-pill">⭐ {profile.coins} Stars</span>
            <button
              type="button"
              className="icon-close-btn"
              id="close-wardrobe-btn"
              onClick={onClose}
              aria-label="Close Wardrobe"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-scroll-body">
          {/* Live Stage Preview */}
          <div
            className="wardrobe-live-stage"
            style={{
              background: `linear-gradient(145deg, ${activePreviewTheme.woodPrimary}, ${activePreviewTheme.woodSecondary})`,
              borderColor: activePreviewTheme.brassAccent,
            }}
          >
            <LexMascot skinId={activePreviewSkin} mood="excited" size={96} />
            <div className="wardrobe-stage-info">
              <span className="stage-badge">Live Preview</span>
              <h3>
                {LEX_SKINS.find((s) => s.id === activePreviewSkin)?.name} ·{' '}
                {activePreviewTheme.name}
              </h3>
              <p>
                Tap <strong>Preview</strong> on any locked outfit or wood study theme to try it on
                live before spending Stars!
              </p>
              {(previewSkinId || previewThemeId) && (
                <button
                  type="button"
                  className="secondary-btn btn-sm"
                  onClick={() => {
                    onPreviewSkin(null);
                    onPreviewTheme(null);
                  }}
                >
                  Reset Live Preview
                </button>
              )}
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="tab-pill-row">
            <button
              type="button"
              className={`tab-pill ${tab === 'skins' ? 'is-active' : ''}`}
              onClick={() => setTab('skins')}
            >
              🪱 Lex Outfits ({LEX_SKINS.length})
            </button>
            <button
              type="button"
              className={`tab-pill ${tab === 'themes' ? 'is-active' : ''}`}
              onClick={() => setTab('themes')}
            >
              🪵 Bookshelf Themes ({BOOKSHELF_THEMES.length})
            </button>
          </div>

          {tab === 'skins' ? (
            <div className="shop-grid">
              {LEX_SKINS.map((skin) => {
                const owned = unlockAllCosmetics || profile.unlockedSkins.includes(skin.id);
                const equipped = profile.selectedSkinId === skin.id;
                const isPreviewing = previewSkinId === skin.id;
                const canAfford = profile.coins >= skin.cost;

                return (
                  <div
                    key={skin.id}
                    className={`shop-card ${equipped ? 'is-equipped' : ''}`}
                    id={`skin-card-${skin.id}`}
                  >
                    <div className="shop-card-top">
                      <LexMascot skinId={skin.id} mood="idle" size={70} />
                      <div className="shop-card-copy">
                        <h4>{skin.name}</h4>
                        <p>{skin.description}</p>
                      </div>
                    </div>
                    <div className="shop-card-actions">
                      {!owned && (
                        <button
                          type="button"
                          className={`secondary-btn btn-sm ${isPreviewing ? 'is-previewing' : ''}`}
                          onClick={() => onPreviewSkin(isPreviewing ? null : skin.id)}
                        >
                          <Eye size={14} /> {isPreviewing ? 'Previewing' : 'Preview'}
                        </button>
                      )}
                      {owned ? (
                        <button
                          type="button"
                          className={`primary-btn btn-sm ${equipped ? 'is-equipped-btn' : ''}`}
                          disabled={equipped}
                          onClick={() => {
                            onPreviewSkin(null);
                            onUnlockAndEquipSkin(skin);
                          }}
                        >
                          <Check size={14} /> {equipped ? 'Equipped' : 'Wear Outfit'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="primary-btn btn-sm"
                          disabled={!canAfford}
                          onClick={() => {
                            onPreviewSkin(null);
                            onUnlockAndEquipSkin(skin);
                          }}
                        >
                          <Lock size={14} /> Unlock ({skin.cost} ⭐)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="shop-grid">
              {BOOKSHELF_THEMES.map((theme) => {
                const owned = unlockAllCosmetics || profile.unlockedThemes.includes(theme.id);
                const equipped = profile.selectedThemeId === theme.id;
                const isPreviewing = previewThemeId === theme.id;
                const canAfford = profile.coins >= theme.cost;

                return (
                  <div
                    key={theme.id}
                    className={`shop-card ${equipped ? 'is-equipped' : ''}`}
                    id={`theme-card-${theme.id}`}
                  >
                    <div className="shop-card-top">
                      <div
                        className="theme-swatch"
                        style={{
                          background: `linear-gradient(135deg, ${theme.woodPrimary}, ${theme.woodSecondary})`,
                          borderColor: theme.brassAccent,
                        }}
                      >
                        <span style={{ color: theme.brassAccent }}>Aa</span>
                      </div>
                      <div className="shop-card-copy">
                        <h4>{theme.name}</h4>
                        <p>{theme.description}</p>
                      </div>
                    </div>
                    <div className="shop-card-actions">
                      {!owned && (
                        <button
                          type="button"
                          className={`secondary-btn btn-sm ${isPreviewing ? 'is-previewing' : ''}`}
                          onClick={() => onPreviewTheme(isPreviewing ? null : theme.id)}
                        >
                          <Eye size={14} /> {isPreviewing ? 'Previewing' : 'Preview'}
                        </button>
                      )}
                      {owned ? (
                        <button
                          type="button"
                          className={`primary-btn btn-sm ${equipped ? 'is-equipped-btn' : ''}`}
                          disabled={equipped}
                          onClick={() => {
                            onPreviewTheme(null);
                            onUnlockAndEquipTheme(theme);
                          }}
                        >
                          <Check size={14} /> {equipped ? 'Active Study' : 'Use Study'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="primary-btn btn-sm"
                          disabled={!canAfford}
                          onClick={() => {
                            onPreviewTheme(null);
                            onUnlockAndEquipTheme(theme);
                          }}
                        >
                          <Lock size={14} /> Unlock ({theme.cost} ⭐)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
