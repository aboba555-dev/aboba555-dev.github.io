import { X } from 'lucide-react';
import {
  BOARD_THEMES,
  type PieceStyle,
  type ThemeCategory,
  type UserSettings,
} from '../data/themes';
import { TRANSLATIONS, type Language } from '../data/i18n';

interface SettingsModalProps {
  open: boolean;
  settings: UserSettings;
  onChange: (next: UserSettings) => void;
  onClose: () => void;
}

const CATEGORIES: ThemeCategory[] = ['classic', 'wood', 'mono', 'modern'];
const PIECE_STYLES: PieceStyle[] = ['classic', 'wood', 'flat', 'neon'];

export function SettingsModal({ open, settings, onChange, onClose }: SettingsModalProps) {
  if (!open) return null;

  const t = TRANSLATIONS[settings.lang] ?? TRANSLATIONS.ru;

  const categoryLabels: Record<ThemeCategory, string> = {
    classic: t.catClassic,
    wood: t.catWood,
    mono: t.catMono,
    modern: t.catModern,
  };

  const pieceStyleLabels: Record<PieceStyle, string> = {
    classic: t.pieceClassic,
    wood: t.pieceWood,
    flat: t.pieceFlat,
    neon: t.pieceNeon,
  };

  const update = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className="settings-backdrop" onClick={onClose}>
      <div
        className="settings-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={t.settingsTitle}
      >
        <div className="settings-header">
          <h2 className="settings-title">{t.settingsTitle}</h2>
          <button className="settings-close" onClick={onClose} aria-label={t.close}>
            <X size={18} />
          </button>
        </div>

        <div className="settings-body">
          {/* Language */}
          <div className="settings-section">
            <div className="settings-section-title">{t.languageLabel}</div>
            <div className="segmented">
              {(['ru', 'en'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  className={`seg-btn ${settings.lang === lang ? 'active' : ''}`}
                  onClick={() => update('lang', lang)}
                >
                  {lang === 'ru' ? 'Русский' : 'English'}
                </button>
              ))}
            </div>
          </div>

          {/* Board Themes */}
          <div className="settings-section">
            <div className="settings-section-title">{t.boardThemesTitle}</div>
            {CATEGORIES.map((cat) => {
              const items = BOARD_THEMES.filter((th) => th.category === cat);
              return (
                <div key={cat} className="theme-category-block">
                  <div className="theme-category-label">{categoryLabels[cat]}</div>
                  <div className="theme-grid">
                    {items.map((theme) => {
                      const active = settings.boardThemeId === theme.id;
                      const themeName = t.themes[theme.id] ?? theme.name;
                      return (
                        <button
                          key={theme.id}
                          className={`theme-card ${active ? 'active' : ''}`}
                          onClick={() => update('boardThemeId', theme.id)}
                          title={themeName}
                        >
                          <div className="theme-swatch">
                            <span
                              style={{
                                backgroundColor: theme.light,
                                backgroundImage: theme.lightTexture,
                              }}
                            />
                            <span
                              style={{
                                backgroundColor: theme.dark,
                                backgroundImage: theme.darkTexture,
                              }}
                            />
                            <span
                              style={{
                                backgroundColor: theme.dark,
                                backgroundImage: theme.darkTexture,
                              }}
                            />
                            <span
                              style={{
                                backgroundColor: theme.light,
                                backgroundImage: theme.lightTexture,
                              }}
                            />
                          </div>
                          <span className="theme-card-name">{themeName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Piece Style */}
          <div className="settings-section">
            <div className="settings-section-title">{t.pieceStyleTitle}</div>
            <div className="piece-style-grid">
              {PIECE_STYLES.map((style) => (
                <button
                  key={style}
                  className={`piece-style-card ${settings.pieceStyle === style ? 'active' : ''}`}
                  onClick={() => update('pieceStyle', style)}
                >
                  <div className={`mini-piece-preview style-${style}`}>
                    <span className="mini-disc light" />
                    <span className="mini-disc dark" />
                  </div>
                  <span>{pieceStyleLabels[style]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="settings-section">
            <div className="settings-section-title">{t.interfaceTitle}</div>
            <div className="toggle-list">
              <label className="toggle-row">
                <span>{t.showCoords}</span>
                <input
                  type="checkbox"
                  checked={settings.showCoordinates}
                  onChange={(e) => update('showCoordinates', e.target.checked)}
                />
                <span className="toggle-switch" />
              </label>

              <label className="toggle-row">
                <span>{t.showHints}</span>
                <input
                  type="checkbox"
                  checked={settings.showMoveHints}
                  onChange={(e) => update('showMoveHints', e.target.checked)}
                />
                <span className="toggle-switch" />
              </label>

              <label className="toggle-row">
                <span>{t.highlightLast}</span>
                <input
                  type="checkbox"
                  checked={settings.highlightLastMove}
                  onChange={(e) => update('highlightLastMove', e.target.checked)}
                />
                <span className="toggle-switch" />
              </label>

              <label className="toggle-row">
                <span>{t.soundEffects}</span>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) => update('soundEnabled', e.target.checked)}
                />
                <span className="toggle-switch" />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
