import React, { useState } from 'react';
import {
  Bug,
  Copy,
  Download,
  Lightbulb,
  Lock,
  Mic,
  RotateCcw,
  Settings as SettingsIcon,
  ShieldCheck,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { APP_NAME, APP_VERSION, type AppSettings } from '../config/appDefaults';
import type { FeedbackEntry } from '../types/gameState';

interface SettingsModalProps {
  settings: AppSettings;
  feedbackInbox: FeedbackEntry[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportSaveCode: () => string;
  onImportSaveCode: (code: string) => boolean;
  onResetAllProgress: () => void;
  onSubmitFeedback: (entry: Omit<FeedbackEntry, 'id' | 'createdAt' | 'appVersion'>) => void;
  onClearFeedbackInbox: () => void;
  onClose: () => void;
}

const BUG_WHAT_OPTIONS = [
  { id: 'stuck', icon: '🧊', label: 'Tiles got stuck' },
  { id: 'word', icon: '📖', label: 'Word did not work' },
  { id: 'sound', icon: '🔇', label: 'Sound acted weird' },
  { id: 'screen', icon: '📱', label: 'Screen looked cut off' },
];

const BUG_DOING_OPTIONS = [
  { id: 'chaining', icon: '👆', label: 'Tapping or dragging letters' },
  { id: 'scramble', icon: '🪱', label: 'Scrambling with Lex' },
  { id: 'shop', icon: '✨', label: 'Looking at books or outfits' },
  { id: 'starting', icon: '🚀', label: 'Starting a new game' },
];

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: StatusOrNumber;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}
type StatusOrNumber = number;

function getSpeechConstructor(): (new () => SpeechRecognitionLike) | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  feedbackInbox,
  onUpdateSettings,
  onExportSaveCode,
  onImportSaveCode,
  onResetAllProgress,
  onSubmitFeedback,
  onClearFeedbackInbox,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'feedback' | 'parent'>('general');

  // Backup / Restore state
  const [saveCodeBox, setSaveCodeBox] = useState('');
  const [backupMessage, setBackupMessage] = useState('');
  const [resetStep, setResetStep] = useState<0 | 1>(0);

  // Kid-Guided Bugs & Ideas state
  const [feedbackKind, setFeedbackKind] = useState<'bug' | 'idea'>('bug');
  const [bugWhat, setBugWhat] = useState<string>(BUG_WHAT_OPTIONS[0].label);
  const [bugDoing, setBugDoing] = useState<string>(BUG_DOING_OPTIONS[0].label);
  const [feedbackNote, setFeedbackNote] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [feedbackSentBanner, setFeedbackSentBanner] = useState('');

  // Parent PIN state (NEVER display or hint default PIN!)
  const [pinInput, setPinInput] = useState('');
  const [parentUnlocked, setParentUnlocked] = useState(false);
  const [pinError, setPinError] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [parentSavedMsg, setParentSavedMsg] = useState('');

  const speechAvailable = typeof window !== 'undefined' && getSpeechConstructor() !== null;

  const handleVoiceDictation = () => {
    const SpeechCtor = getSpeechConstructor();
    if (!SpeechCtor || isListening) return;
    try {
      const rec = new SpeechCtor();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setIsListening(true);
      rec.onresult = (ev) => {
        const text = ev.results?.[0]?.[0]?.transcript ?? '';
        if (text) {
          setFeedbackNote((prev) => (prev ? `${prev} ${text}` : text));
        }
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleCopyBackup = async () => {
    const code = onExportSaveCode();
    setSaveCodeBox(code);
    try {
      await navigator.clipboard.writeText(code);
      setBackupMessage('Save code copied to clipboard!');
    } catch {
      setBackupMessage('Save code generated below — select & copy it!');
    }
  };

  const handleRestoreBackup = () => {
    if (!saveCodeBox.trim()) {
      setBackupMessage('Paste a BW1:... save code first.');
      return;
    }
    const ok = onImportSaveCode(saveCodeBox);
    setBackupMessage(
      ok ? 'Progress restored! Welcome back to the Library.' : 'Invalid save code.',
    );
  };

  const handleSendFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (feedbackKind === 'idea' && !feedbackNote.trim()) {
      setFeedbackSentBanner('Type or speak your idea first!');
      return;
    }
    onSubmitFeedback({
      kind: feedbackKind,
      whatHappened: feedbackKind === 'bug' ? bugWhat : undefined,
      whatDoing: feedbackKind === 'bug' ? bugDoing : undefined,
      note: feedbackNote.trim(),
    });
    setFeedbackNote('');
    setFeedbackSentBanner(
      feedbackKind === 'bug'
        ? 'Thank you! Lex saved your bug report!'
        : 'Awesome idea! Lex wrote it down in the suggestion book!',
    );
  };

  const handleUnlockParent = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === settings.parentPin) {
      setParentUnlocked(true);
      setPinError('');
      setPinInput('');
    } else {
      setPinError('Incorrect PIN. Please try again.');
    }
  };

  const handleChangePin = () => {
    const cleaned = newPinInput.trim();
    if (cleaned.length < 4) {
      setParentSavedMsg('New PIN must be at least 4 digits.');
      return;
    }
    onUpdateSettings({ parentPin: cleaned });
    setNewPinInput('');
    setParentSavedMsg('Parent PIN updated!');
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Settings">
      <div className="modal-card" id="settings-modal">
        <div className="modal-header">
          <div className="modal-title-group">
            <SettingsIcon size={22} className="accent-icon" />
            <h2>Library Settings</h2>
          </div>
          <button
            type="button"
            className="icon-close-btn"
            id="close-settings-btn"
            onClick={onClose}
            aria-label="Close Settings"
          >
            <X size={20} />
          </button>
        </div>

        <div className="tab-pill-row settings-tabs">
          <button
            type="button"
            id="settings-tab-general"
            className={`tab-pill ${activeTab === 'general' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('general')}
          >
            ⚙️ Controls
          </button>
          <button
            type="button"
            id="settings-tab-feedback"
            className={`tab-pill ${activeTab === 'feedback' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('feedback')}
          >
            💡 Bugs &amp; Ideas
          </button>
          <button
            type="button"
            id="settings-tab-parent"
            className={`tab-pill ${activeTab === 'parent' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('parent')}
          >
            🔒 Parents
          </button>
        </div>

        <div className="modal-scroll-body">
          {activeTab === 'general' && (
            <div className="settings-stack">
              <div className="setting-toggle-row">
                <div>
                  <strong>Sound Effects</strong>
                  <p>Cozy wooden tile chimes &amp; fanfares</p>
                </div>
                <button
                  type="button"
                  id="toggle-sound-btn"
                  className={`toggle-switch-btn ${settings.soundEnabled ? 'is-on' : ''}`}
                  onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                >
                  {settings.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  {settings.soundEnabled ? 'On' : 'Off'}
                </button>
              </div>

              <div className="setting-toggle-row">
                <div>
                  <strong>Relaxed Cozy Mode</strong>
                  <p>Burning red tiles sizzle out safely at the bottom (no Game Over!)</p>
                </div>
                <button
                  type="button"
                  id="toggle-relaxed-btn"
                  className={`toggle-switch-btn ${settings.relaxedMode ? 'is-on' : ''}`}
                  onClick={() => onUpdateSettings({ relaxedMode: !settings.relaxedMode })}
                >
                  {settings.relaxedMode ? 'On' : 'Off'}
                </button>
              </div>

              <div className="setting-toggle-row">
                <div>
                  <strong>Word Hint Button</strong>
                  <p>Show Lex&apos;s helpful Hint button when stuck</p>
                </div>
                <button
                  type="button"
                  id="toggle-hints-btn"
                  className={`toggle-switch-btn ${settings.wordHintsEnabled ? 'is-on' : ''}`}
                  onClick={() => onUpdateSettings({ wordHintsEnabled: !settings.wordHintsEnabled })}
                >
                  {settings.wordHintsEnabled ? 'On' : 'Off'}
                </button>
              </div>

              <div className="setting-toggle-row">
                <div>
                  <strong>Unlock All Outfits &amp; Themes</strong>
                  <p>Make every Lex costume and wood study available immediately</p>
                </div>
                <button
                  type="button"
                  id="toggle-unlock-all-btn"
                  className={`toggle-switch-btn ${settings.unlockAllCosmetics ? 'is-on' : ''}`}
                  onClick={() =>
                    onUpdateSettings({ unlockAllCosmetics: !settings.unlockAllCosmetics })
                  }
                >
                  {settings.unlockAllCosmetics ? 'On' : 'Off'}
                </button>
              </div>

              {/* Save Backup / Restore */}
              <div className="settings-box">
                <h4>Save Backup &amp; Restore</h4>
                <p>Copy your save code to move your Bookshelf &amp; Stars to another device.</p>
                <div className="btn-row">
                  <button
                    type="button"
                    id="export-save-btn"
                    className="secondary-btn btn-sm"
                    onClick={handleCopyBackup}
                  >
                    <Copy size={14} /> <Download size={14} /> Copy Save Code
                  </button>
                  <button
                    type="button"
                    id="import-save-btn"
                    className="primary-btn btn-sm"
                    onClick={handleRestoreBackup}
                  >
                    <Upload size={14} /> Restore Code
                  </button>
                </div>
                <textarea
                  id="save-code-textarea"
                  className="parchment-input"
                  rows={2}
                  placeholder="Paste BW1:... save code here or click Copy Save Code"
                  value={saveCodeBox}
                  onChange={(e) => setSaveCodeBox(e.target.value)}
                />
                {backupMessage && <p className="status-note">{backupMessage}</p>}
              </div>

              {/* Double-Confirmed Reset */}
              <div className="settings-box danger-box">
                <h4>Start Over</h4>
                <p>Reset all Library books, high scores, and unlocked outfits.</p>
                {resetStep === 0 ? (
                  <button
                    type="button"
                    id="reset-progress-step1-btn"
                    className="danger-btn btn-sm"
                    onClick={() => setResetStep(1)}
                  >
                    <RotateCcw size={14} /> Start Over / Reset...
                  </button>
                ) : (
                  <div className="btn-row">
                    <button
                      type="button"
                      id="reset-progress-confirm-btn"
                      className="danger-btn btn-sm"
                      onClick={() => {
                        onResetAllProgress();
                        setResetStep(0);
                      }}
                    >
                      Yes, Erase Everything
                    </button>
                    <button
                      type="button"
                      className="secondary-btn btn-sm"
                      onClick={() => setResetStep(0)}
                    >
                      Keep My Progress
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'feedback' && (
            <form className="settings-stack" onSubmit={handleSendFeedback}>
              <div className="btn-row">
                <button
                  type="button"
                  id="feedback-kind-bug"
                  className={`choice-pill ${feedbackKind === 'bug' ? 'is-selected' : ''}`}
                  onClick={() => {
                    setFeedbackKind('bug');
                    setFeedbackSentBanner('');
                  }}
                >
                  <Bug size={16} /> Report a Bug
                </button>
                <button
                  type="button"
                  id="feedback-kind-idea"
                  className={`choice-pill ${feedbackKind === 'idea' ? 'is-selected' : ''}`}
                  onClick={() => {
                    setFeedbackKind('idea');
                    setFeedbackSentBanner('');
                  }}
                >
                  <Lightbulb size={16} /> Share an Idea
                </button>
              </div>

              {feedbackKind === 'bug' ? (
                <>
                  <div className="guided-group">
                    <label className="guided-label">1. What went wrong?</label>
                    <div className="guided-icon-grid">
                      {BUG_WHAT_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={`guided-card-btn ${bugWhat === opt.label ? 'is-selected' : ''}`}
                          onClick={() => setBugWhat(opt.label)}
                        >
                          <span className="guided-emoji">{opt.icon}</span>
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="guided-group">
                    <label className="guided-label">2. What were you doing right before?</label>
                    <div className="guided-icon-grid">
                      {BUG_DOING_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={`guided-card-btn ${bugDoing === opt.label ? 'is-selected' : ''}`}
                          onClick={() => setBugDoing(opt.label)}
                        >
                          <span className="guided-emoji">{opt.icon}</span>
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <p className="guided-helper">
                  What cool new outfit, book theme, or game rule should Lex add next?
                </p>
              )}

              <div className="guided-group">
                <div className="label-with-mic">
                  <label htmlFor="feedback-note-input" className="guided-label">
                    {feedbackKind === 'bug' ? '3. Anything else? (Optional)' : 'Your Awesome Idea:'}
                  </label>
                  {speechAvailable && (
                    <button
                      type="button"
                      className={`secondary-btn btn-xs ${isListening ? 'is-listening' : ''}`}
                      onClick={handleVoiceDictation}
                    >
                      <Mic size={13} /> {isListening ? 'Listening...' : 'Speak'}
                    </button>
                  )}
                </div>
                <textarea
                  id="feedback-note-input"
                  className="parchment-input"
                  rows={3}
                  placeholder="Type or tap Speak..."
                  value={feedbackNote}
                  onChange={(e) => setFeedbackNote(e.target.value)}
                />
              </div>

              <button type="submit" id="submit-feedback-btn" className="primary-btn">
                Send to Lex&apos;s Mailbox
              </button>
              {feedbackSentBanner && <p className="status-note">{feedbackSentBanner}</p>}
            </form>
          )}

          {activeTab === 'parent' && (
            <div className="settings-stack">
              {!parentUnlocked ? (
                <form className="settings-box" onSubmit={handleUnlockParent}>
                  <h4>
                    <Lock size={16} /> Parent Controls (PIN Protected)
                  </h4>
                  <p>Enter your Parent PIN to view saved feedback and notification settings.</p>
                  <div className="btn-row">
                    <input
                      id="parent-pin-input"
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      className="parchment-input pin-field"
                      placeholder="Enter PIN"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                    />
                    <button type="submit" id="unlock-parent-btn" className="primary-btn btn-sm">
                      Unlock
                    </button>
                  </div>
                  {pinError && <p className="error-note">{pinError}</p>}
                </form>
              ) : (
                <>
                  <div className="settings-box">
                    <h4>
                      <ShieldCheck size={16} /> Parent Notification Settings
                    </h4>
                    <label className="field-label" htmlFor="webhook-url-input">
                      Parent Webhook URL (Telegram / Discord / Home Webhook)
                    </label>
                    <input
                      id="webhook-url-input"
                      type="url"
                      className="parchment-input"
                      placeholder="https://..."
                      value={settings.parentWebhookUrl}
                      onChange={(e) => onUpdateSettings({ parentWebhookUrl: e.target.value })}
                    />

                    <label className="field-label" htmlFor="parent-email-input">
                      Parent Email
                    </label>
                    <input
                      id="parent-email-input"
                      type="email"
                      className="parchment-input"
                      placeholder="parent@example.com"
                      value={settings.parentEmail}
                      onChange={(e) => onUpdateSettings({ parentEmail: e.target.value })}
                    />

                    <label className="field-label" htmlFor="change-pin-input">
                      Change Parent PIN
                    </label>
                    <div className="btn-row">
                      <input
                        id="change-pin-input"
                        type="password"
                        inputMode="numeric"
                        className="parchment-input pin-field"
                        placeholder="New PIN"
                        value={newPinInput}
                        onChange={(e) => setNewPinInput(e.target.value)}
                      />
                      <button
                        type="button"
                        id="save-new-pin-btn"
                        className="secondary-btn btn-sm"
                        onClick={handleChangePin}
                      >
                        Update PIN
                      </button>
                    </div>
                    {parentSavedMsg && <p className="status-note">{parentSavedMsg}</p>}
                  </div>

                  <div className="settings-box">
                    <div className="inbox-header-row">
                      <h4>Saved Bugs &amp; Ideas ({feedbackInbox.length})</h4>
                      {feedbackInbox.length > 0 && (
                        <button
                          type="button"
                          id="clear-feedback-inbox-btn"
                          className="danger-btn btn-xs"
                          onClick={onClearFeedbackInbox}
                        >
                          <Trash2 size={13} /> Clear All
                        </button>
                      )}
                    </div>
                    {feedbackInbox.length === 0 ? (
                      <p className="muted-copy">No saved reports yet.</p>
                    ) : (
                      <ul className="feedback-list">
                        {feedbackInbox.map((item) => (
                          <li key={item.id} className="feedback-item">
                            <div className="feedback-item-top">
                              <strong>{item.kind === 'bug' ? '🐞 Bug' : '💡 Idea'}</strong>
                              <span>{new Date(item.createdAt).toLocaleString()}</span>
                            </div>
                            {item.whatHappened && (
                              <p>
                                <em>What:</em> {item.whatHappened} · <em>Doing:</em>{' '}
                                {item.whatDoing}
                              </p>
                            )}
                            {item.note && <p>{item.note}</p>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <footer className="settings-version-footer" id="settings-version-footer">
          {APP_NAME} v{APP_VERSION}
        </footer>
      </div>
    </div>
  );
};
