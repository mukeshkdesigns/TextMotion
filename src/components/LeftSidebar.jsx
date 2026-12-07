import { useState } from 'react';
import { Sparkles, Layers, Type, Palette, Film } from 'lucide-react';
import { ANIMATION_PRESETS, PRESET_CATEGORIES } from '../engine/presets.js';
import { getNormalizedLines } from '../engine/animator.js';

function PresetThumbSvg({ id }) {
  switch (id) {
    case 'pop':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <text x="12" y="20" fill="currentColor" fontSize="14" fontWeight="800" opacity="0.45">A</text>
          <text x="26" y="21" fill="currentColor" fontSize="19" fontWeight="800">B</text>
          <text x="43" y="20" fill="currentColor" fontSize="13" fontWeight="800" opacity="0.7">C</text>
        </svg>
      );
    case 'typewriter':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <text x="12" y="19" fill="currentColor" fontSize="14" fontWeight="700" fontFamily="monospace">Abc</text>
          <rect x="42" y="7" width="2.5" height="14" rx="1" fill="#007aff" />
        </svg>
      );
    case 'slideUp':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <line x1="10" y1="22" x2="54" y2="22" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
          <text x="16" y="19" fill="currentColor" fontSize="14" fontWeight="700">A</text>
          <text x="29" y="22" fill="currentColor" fontSize="14" fontWeight="700" opacity="0.75">b</text>
          <path d="M46 20V8M46 8L42 12M46 8L50 12" stroke="#007aff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'wave':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <text x="11" y="15" fill="currentColor" fontSize="13" fontWeight="700">W</text>
          <text x="24" y="21" fill="currentColor" fontSize="13" fontWeight="700">a</text>
          <text x="34" y="14" fill="currentColor" fontSize="13" fontWeight="700">v</text>
          <text x="44" y="19" fill="currentColor" fontSize="13" fontWeight="700">e</text>
        </svg>
      );
    case 'trackIn':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <path d="M12 14H20M20 14L17 11M20 14L17 17" stroke="#007aff" strokeWidth="1.5" strokeLinecap="round" />
          <text x="24" y="18" fill="currentColor" fontSize="13" fontWeight="700" letterSpacing="2">AB</text>
          <path d="M52 14H44M44 14L47 11M44 14L47 17" stroke="#007aff" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'wordByWord':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <rect x="8" y="9" width="20" height="10" rx="3" fill="currentColor" fillOpacity="0.18" />
          <rect x="32" y="9" width="24" height="10" rx="3" fill="#007aff" fillOpacity="0.32" />
        </svg>
      );
    case 'bounce':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <path d="M12 8C18 22 26 22 32 13C37 22 44 22 50 17" stroke="#007aff" strokeWidth="1.7" strokeLinecap="round" fill="none" />
          <circle cx="50" cy="17" r="2.8" fill="currentColor" />
        </svg>
      );
    case 'rotateIn':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <text x="17" y="21" fill="currentColor" fontSize="14" fontWeight="800" transform="rotate(-16 20 18)">R</text>
          <text x="33" y="20" fill="currentColor" fontSize="14" fontWeight="800">O</text>
        </svg>
      );
    case 'blurReveal':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <text x="15" y="19" fill="currentColor" fontSize="14" fontWeight="700" opacity="0.25">B</text>
          <text x="27" y="19" fill="currentColor" fontSize="14" fontWeight="700" opacity="0.6">L</text>
          <text x="39" y="19" fill="currentColor" fontSize="14" fontWeight="700">R</text>
        </svg>
      );
    case 'glitch':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <text x="18" y="19" fill="#ff2d55" fontSize="14" fontWeight="800" opacity="0.75">GL</text>
          <text x="22" y="19" fill="#00d4ff" fontSize="14" fontWeight="800" opacity="0.75">GL</text>
          <text x="20" y="19" fill="currentColor" fontSize="14" fontWeight="800">GL</text>
        </svg>
      );
    case 'splitReveal':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <line x1="32" y1="6" x2="32" y2="22" stroke="#007aff" strokeWidth="1.6" />
          <path d="M27 14H15M15 14L19 10M15 14L19 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M37 14H49M49 14L45 10M49 14L45 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'fadeUp':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <text x="15" y="21" fill="currentColor" fontSize="14" fontWeight="700" opacity="0.28">F</text>
          <text x="27" y="18" fill="currentColor" fontSize="14" fontWeight="700" opacity="0.65">d</text>
          <text x="38" y="15" fill="currentColor" fontSize="14" fontWeight="700">e</text>
        </svg>
      );
    case 'zoomOut':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <rect x="14" y="6" width="36" height="16" rx="4" stroke="#007aff" strokeOpacity="0.45" strokeDasharray="2 2" />
          <text x="23" y="19" fill="currentColor" fontSize="14" fontWeight="800">ZM</text>
        </svg>
      );
    case 'flipIn':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <line x1="12" y1="14" x2="52" y2="14" stroke="#007aff" strokeWidth="1.3" strokeOpacity="0.6" />
          <text x="21" y="19" fill="currentColor" fontSize="14" fontWeight="800">3D</text>
        </svg>
      );
    case 'slideLeft':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <text x="16" y="19" fill="currentColor" fontSize="14" fontWeight="700">S</text>
          <path d="M50 14H32M32 14L36 10M32 14L36 18" stroke="#007aff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'swing':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <path d="M22 6C26 20 38 20 42 6" stroke="#007aff" strokeWidth="1.5" strokeDasharray="2.5 2" fill="none" />
          <text x="25" y="19" fill="currentColor" fontSize="14" fontWeight="800" transform="rotate(-12 32 14)">S</text>
        </svg>
      );
    case 'neonPulse':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <circle cx="32" cy="14" r="10" fill="#007aff" fillOpacity="0.24" />
          <text x="22" y="19" fill="currentColor" fontSize="14" fontWeight="800">GL</text>
        </svg>
      );
    case 'scramble':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <text x="12" y="19" fill="#007aff" fontSize="13" fontWeight="700" fontFamily="monospace">#9</text>
          <text x="31" y="19" fill="currentColor" fontSize="13" fontWeight="700" fontFamily="monospace">Ab</text>
        </svg>
      );
    case 'dropStagger':
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <path d="M18 6V19M18 19L14 15M18 19L22 15" stroke="#007aff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <text x="28" y="17" fill="currentColor" fontSize="14" fontWeight="700">A</text>
          <text x="40" y="22" fill="currentColor" fontSize="14" fontWeight="700" opacity="0.7">b</text>
        </svg>
      );
    case 'elasticScale':
    default:
      return (
        <svg width="64" height="28" viewBox="0 0 64 28" fill="none">
          <text x="19" y="20" fill="currentColor" fontSize="15" fontWeight="800" transform="scale(0.85 1.15)" style={{ transformOrigin: 'center' }}>EL</text>
          <path d="M44 7V21M40 10L44 6L48 10M40 18L44 22L48 18" stroke="#007aff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export default function LeftSidebar({ state, onSelectStyle, mobileHidden, onFocusText }) {
  const [tab, setTab] = useState('styles');
  const activePreset = ANIMATION_PRESETS.find((p) => p.id === state.styleId) || ANIMATION_PRESETS[0];
  const lines = getNormalizedLines(state);

  return (
    <aside className={`left-sidebar${mobileHidden ? ' mobile-hidden' : ''}`}>
      <div className="sidebar-tab-wrap">
        <div className="segmented-control" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'styles'}
            className={`segmented-btn${tab === 'styles' ? ' active' : ''}`}
            onClick={() => setTab('styles')}
          >
            <Sparkles size={13} />
            <span>Styles</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'layers'}
            className={`segmented-btn${tab === 'layers' ? ' active' : ''}`}
            onClick={() => setTab('layers')}
          >
            <Layers size={13} />
            <span>Layers</span>
          </button>
        </div>
      </div>

      <div className="left-scroll">
        {tab === 'styles' ? (
          <>
            {PRESET_CATEGORIES.map((category) => {
              const items = ANIMATION_PRESETS.filter((p) => p.category === category);
              return (
                <div className="category-block" key={category}>
                  <h2 className="section-heading">
                    <span>{category}</span>
                    <span>{items.length}</span>
                  </h2>
                  <div className="preset-grid">
                    {items.map((preset) => {
                      const isActive = preset.id === state.styleId;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          className={`preset-card${isActive ? ' active' : ''}`}
                          onClick={() => onSelectStyle(preset.id)}
                          title={preset.description}
                        >
                          {preset.badge && <span className="preset-new-tag">{preset.badge}</span>}
                          <div className="preset-thumb">
                            <PresetThumbSvg id={preset.id} />
                          </div>
                          <span className="preset-name">{preset.shortName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </>
        ) : (
          <div className="layer-list">
            <h2 className="section-heading">
              <span>Composition</span>
              <span>{lines.length + 2}</span>
            </h2>

            {lines.map((line, idx) => (
              <button
                key={idx}
                type="button"
                className="layer-row active"
                onClick={onFocusText}
                style={{ textAlign: 'left' }}
              >
                <span className="layer-icon-box">
                  <Type size={13} />
                </span>
                <div className="layer-meta">
                  <div className="layer-title">Line {idx + 1}</div>
                  <div className="layer-sub">{line || '(empty line)'}</div>
                </div>
              </button>
            ))}

            <div className="layer-row">
              <span className="layer-icon-box">
                <Film size={13} />
              </span>
              <div className="layer-meta">
                <div className="layer-title">Motion</div>
                <div className="layer-sub">{activePreset.name}</div>
              </div>
            </div>

            <div className="layer-row">
              <span className="layer-icon-box">
                <Palette size={13} />
              </span>
              <div className="layer-meta">
                <div className="layer-title">Background</div>
                <div className="layer-sub">
                  {state.bgType === 'transparent'
                    ? 'Transparent (alpha)'
                    : state.bgType === 'gradient'
                    ? `${state.bgGradFrom} → ${state.bgGradTo}`
                    : state.bgColor}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      {tab === 'styles' && (
        <div className="left-footer-note" aria-live="polite">
          {activePreset.description}
        </div>
      )}
    </aside>
  );
}

