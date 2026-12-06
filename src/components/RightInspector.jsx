import { useEffect, useRef, useState } from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Check,
  ChevronDown,
  Upload,
} from 'lucide-react';
import {
  ANIMATION_PRESETS,
  ASPECT_RATIOS,
  TEXT_SWATCHES,
  BG_SOLID_SWATCHES,
  BG_GRADIENTS,
} from '../engine/presets.js';
import { BUILTIN_FONTS, resolveFontMeta, resolveSupportedWeight } from '../engine/fonts.js';
import { computeCanvasDimensions } from '../engine/animator.js';

const ANCHOR_CELLS = [
  'top-left',
  'top-center',
  'top-right',
  'center-left',
  'center',
  'center-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

export default function RightInspector({
  state,
  customFonts,
  onChange,
  onBatchChange,
  onUploadFont,
  textAreaRef,
  mobileHidden,
}) {
  const fontInputRef = useRef(null);
  const fontDropdownRef = useRef(null);
  const textColorInputRef = useRef(null);
  const bgColorInputRef = useRef(null);
  const [fontMenuOpen, setFontMenuOpen] = useState(false);

  const activePreset = ANIMATION_PRESETS.find((p) => p.id === state.styleId) || ANIMATION_PRESETS[0];
  const allFonts = [...BUILTIN_FONTS, ...customFonts];
  const activeFont = resolveFontMeta(state.fontId, customFonts);
  const dims = computeCanvasDimensions(state, customFonts);

  useEffect(() => {
    if (!fontMenuOpen) return;
    function handleOutsideClick(e) {
      if (fontDropdownRef.current && !fontDropdownRef.current.contains(e.target)) {
        setFontMenuOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setFontMenuOpen(false);
      }
    }
    document.addEventListener('pointerdown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [fontMenuOpen]);

  const rawLines = (state.text || '').split('\n');
  const lineCount = Math.min(5, Math.max(1, rawLines.length));
  const isWordDelay =
    activePreset.unitMode === 'word' ||
    (activeFont.isJoinedScript && activePreset.id !== 'typewriter');

  function handleTextChange(e) {
    const val = e.target.value;
    const clampedLines = val.split('\n').slice(0, 5).map((l) => l.slice(0, 60));
    onChange('text', clampedLines.join('\n'));
  }

  return (
    <aside className={`right-inspector${mobileHidden ? ' mobile-hidden' : ''}`}>
      {/* TEXT SECTION */}
      <section className="inspector-section">
        <h2 className="section-heading">
          <span>Text</span>
          <span>{lineCount} of 5 lines</span>
        </h2>

        <div className="inspector-row">
          <textarea
            id="editor-text-input"
            name="editorText"
            ref={textAreaRef}
            className="text-input-area"
            value={state.text}
            onChange={handleTextChange}
            placeholder="Text in motion."
            aria-label="Your text"
          />
          <div className="helper-note">
            Up to 5 lines, 60 characters each. Press Enter for a new line.
          </div>
        </div>

        <div className="inspector-row">
          <div className="field-label-row">
            <span>Font</span>
            <button
              type="button"
              className="icon-btn"
              style={{ height: 22, padding: '0 7px', fontSize: 11 }}
              onClick={() => fontInputRef.current?.click()}
              title="Upload custom .ttf, .otf, or .woff font"
            >
              <Upload size={11} />
              <span>Upload</span>
            </button>
            <input
              id="custom-font-upload"
              name="customFont"
              ref={fontInputRef}
              type="file"
              accept=".ttf,.otf,.woff"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadFont(file);
                e.target.value = '';
              }}
            />
          </div>

          <div className="font-dropdown" ref={fontDropdownRef}>
            <button
              id="font-family-select"
              type="button"
              className={`font-dropdown-trigger${fontMenuOpen ? ' open' : ''}`}
              aria-haspopup="listbox"
              aria-expanded={fontMenuOpen}
              aria-label="Font family"
              onClick={() => setFontMenuOpen((prev) => !prev)}
            >
              <span
                className="font-dropdown-value"
                style={{
                  fontFamily: activeFont.family,
                  fontWeight: activeFont.defaultWeight,
                }}
              >
                {activeFont.name}
              </span>
              <span className="font-dropdown-meta">
                <span className="font-dropdown-category">{activeFont.category}</span>
                <ChevronDown size={14} className="font-dropdown-chevron" />
              </span>
            </button>

            {fontMenuOpen && (
              <div
                className="font-dropdown-menu"
                role="listbox"
                aria-label="Font family options"
              >
                {allFonts.map((font) => {
                  const isSelected = font.id === activeFont.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`font-dropdown-option${isSelected ? ' active' : ''}`}
                      onClick={() => {
                        onBatchChange({
                          fontId: font.id,
                          fontWeight: resolveSupportedWeight(font, state.fontWeight),
                        });
                        setFontMenuOpen(false);
                      }}
                    >
                      <span
                        className="font-dropdown-sample"
                        style={{
                          fontFamily: font.family,
                          fontWeight: font.defaultWeight,
                        }}
                      >
                        {font.name}
                      </span>
                      <span className="font-dropdown-meta">
                        <span className="font-dropdown-category">{font.category}</span>
                        {isSelected && <Check size={13} className="font-dropdown-check" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {activeFont.isJoinedScript && (
            <div className="contextual-banner">
              {activeFont.name} is a joined script, so letters move together as whole words. Typewriter still types letter by letter.
            </div>
          )}
        </div>

        <div className="inspector-row two-col-grid">
          <div>
            <div className="field-label-row">
              <span>Weight</span>
            </div>
            <select
              id="font-weight-select"
              name="fontWeight"
              className="select-input"
              value={resolveSupportedWeight(activeFont, state.fontWeight)}
              onChange={(e) => onChange('fontWeight', Number(e.target.value))}
              disabled={activeFont.weights.length <= 1}
            >
              {activeFont.weights.map((w) => (
                <option key={w} value={w}>
                  {w === 400
                    ? 'Regular (400)'
                    : w === 500
                    ? 'Medium (500)'
                    : w === 600
                    ? 'SemiBold (600)'
                    : w === 700
                    ? 'Bold (700)'
                    : w === 800
                    ? 'ExtraBold (800)'
                    : w === 900
                    ? 'Black (900)'
                    : w}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="field-label-row">
              <span>Align</span>
            </div>
            <div className="segmented-control">
              {[
                { id: 'left', icon: AlignLeft, label: 'Align left' },
                { id: 'center', icon: AlignCenter, label: 'Align center' },
                { id: 'right', icon: AlignRight, label: 'Align right' },
              ].map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`segmented-btn${state.align === opt.id ? ' active' : ''}`}
                    onClick={() => onChange('align', opt.id)}
                    aria-label={opt.label}
                  >
                    <Icon size={13} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="inspector-row">
          <div className="field-label-row">
            <span>Text size</span>
            <span className="field-value">{state.textSizePct}%</span>
          </div>
          <input
            id="text-size-slider"
            name="textSizePct"
            type="range"
            className="studio-slider"
            min={40}
            max={120}
            step={1}
            value={state.textSizePct}
            onChange={(e) => onChange('textSizePct', Number(e.target.value))}
          />
        </div>

        <div className="inspector-row two-col-grid">
          <div>
            <div className="field-label-row">
              <span>Line height</span>
              <span className="field-value">{state.lineHeightPct}%</span>
            </div>
            <input
              id="line-height-slider"
              name="lineHeightPct"
              type="range"
              className="studio-slider"
              min={85}
              max={160}
              step={2}
              value={state.lineHeightPct}
              onChange={(e) => onChange('lineHeightPct', Number(e.target.value))}
            />
          </div>

          <div>
            <div className="field-label-row">
              <span>Tracking</span>
              <span className="field-value">{state.letterSpacingPct}%</span>
            </div>
            <input
              id="letter-spacing-slider"
              name="letterSpacingPct"
              type="range"
              className="studio-slider"
              min={-8}
              max={30}
              step={1}
              value={state.letterSpacingPct}
              onChange={(e) => onChange('letterSpacingPct', Number(e.target.value))}
            />
          </div>
        </div>

        <div className="inspector-row" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div className="toggle-row" style={{ marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--color-ink-2)' }}>Uppercase</span>
              <button
                type="button"
                role="switch"
                aria-checked={state.uppercase}
                className={`switch-btn${state.uppercase ? ' checked' : ''}`}
                onClick={() => onChange('uppercase', !state.uppercase)}
              >
                <span className="switch-knob" />
              </button>
            </div>
            <div className="toggle-row">
              <span style={{ fontSize: 12, color: 'var(--color-ink-2)' }}>Drop shadow</span>
              <button
                type="button"
                role="switch"
                aria-checked={state.textShadow}
                className={`switch-btn${state.textShadow ? ' checked' : ''}`}
                onClick={() => onChange('textShadow', !state.textShadow)}
              >
                <span className="switch-knob" />
              </button>
            </div>
          </div>

          <div>
            <div className="field-label-row" style={{ marginBottom: 4 }}>
              <span>Anchor</span>
              {(state.offsetX !== 0 || state.offsetY !== 0) && (
                <button
                  type="button"
                  onClick={() => onBatchChange({ offsetX: 0, offsetY: 0 })}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--color-accent)',
                    fontSize: 10.5,
                    padding: 0,
                  }}
                >
                  Center
                </button>
              )}
            </div>
            <div className="anchor-grid" aria-label="Position anchor grid">
              {ANCHOR_CELLS.map((cell) => (
                <button
                  key={cell}
                  type="button"
                  className={`anchor-cell${state.anchor === cell ? ' active' : ''}`}
                  onClick={() => onBatchChange({ anchor: cell, offsetX: 0, offsetY: 0 })}
                  title={`Snap to ${cell.replace('-', ' ')}`}
                  aria-label={`Snap to ${cell.replace('-', ' ')}`}
                >
                  <span className="anchor-cell-dot" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MOTION SECTION */}
      <section className="inspector-section">
        <h2 className="section-heading">
          <span>Motion</span>
        </h2>

        <div className="inspector-row">
          <div className="field-label-row">
            <span>Speed</span>
            <span className="field-value">{state.speed.toFixed(2).replace(/\.00$/, '')}×</span>
          </div>
          <input
            id="motion-speed-slider"
            name="motionSpeed"
            type="range"
            className="studio-slider"
            min={0.5}
            max={2}
            step={0.1}
            value={state.speed}
            onChange={(e) => onChange('speed', Number(e.target.value))}
          />
        </div>

        <div className="inspector-row">
          <div className="field-label-row">
            <span>{isWordDelay ? 'Delay between words' : 'Delay between letters'}</span>
            <span className="field-value">{state.delayMs} ms</span>
          </div>
          <input
            id="motion-delay-slider"
            name="motionDelayMs"
            type="range"
            className="studio-slider"
            min={0}
            max={300}
            step={5}
            value={state.delayMs}
            onChange={(e) => onChange('delayMs', Number(e.target.value))}
          />
        </div>

        <div className="inspector-row">
          <div className="field-label-row">
            <span>Easing</span>
          </div>
          <div className="segmented-control">
            {[
              { id: 'smooth', label: 'Smooth' },
              { id: 'snappy', label: 'Snappy' },
              { id: 'linear', label: 'Linear' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={!activePreset.supportsEasing}
                className={`segmented-btn${state.easing === opt.id ? ' active' : ''}`}
                onClick={() => onChange('easing', opt.id)}
                style={!activePreset.supportsEasing ? { opacity: 0.4, cursor: 'not-allowed' } : undefined}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {!activePreset.supportsEasing && (
            <div className="helper-note">
              This style uses its own physics timing, so easing does not change it.
            </div>
          )}
        </div>

        <div className="inspector-row">
          <div className="field-label-row">
            <span>Hold</span>
            <span className="field-value">{state.holdSec.toFixed(1)} s</span>
          </div>
          <input
            id="motion-hold-slider"
            name="motionHoldSec"
            type="range"
            className="studio-slider"
            min={0}
            max={5}
            step={0.1}
            value={state.holdSec}
            onChange={(e) => onChange('holdSec', Number(e.target.value))}
          />
          <div className="helper-note">{activePreset.holdCaption}</div>
        </div>

        <div className="inspector-row">
          <div className="toggle-row">
            <span style={{ fontSize: 12, color: 'var(--color-ink-2)' }}>Animate out</span>
            <button
              type="button"
              role="switch"
              aria-checked={state.animateOut}
              className={`switch-btn${state.animateOut ? ' checked' : ''}`}
              onClick={() => onChange('animateOut', !state.animateOut)}
            >
              <span className="switch-knob" />
            </button>
          </div>
          <div className="helper-note">
            The text exits at the end so the loop restarts cleanly.
          </div>
        </div>
      </section>

      {/* CANVAS & LOOK SECTION */}
      <section className="inspector-section">
        <h2 className="section-heading">
          <span>Canvas &amp; Look</span>
        </h2>

        <div className="inspector-row">
          <div className="field-label-row">
            <span>Frame</span>
            <span className="field-value">
              {dims.width} × {dims.height} px
            </span>
          </div>
          <div className="ratio-grid">
            {ASPECT_RATIOS.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`ratio-tile${state.aspectRatio === r.id ? ' active' : ''}`}
                onClick={() => onChange('aspectRatio', r.id)}
                title={r.desc}
              >
                <span>{r.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="inspector-row">
          <div className="field-label-row">
            <span>Text color</span>
            <input
              id="text-hex-input"
              name="textColorHex"
              type="text"
              className="hex-chip"
              value={state.textColor}
              onChange={(e) => onChange('textColor', e.target.value)}
              aria-label="Text hex color"
            />
          </div>
          <div className="swatch-row">
            {TEXT_SWATCHES.map((sw) => (
              <button
                key={sw.value}
                type="button"
                className={`swatch-btn${state.textColor.toUpperCase() === sw.value ? ' active' : ''}`}
                style={{ backgroundColor: sw.value }}
                onClick={() => onChange('textColor', sw.value)}
                title={sw.label}
                aria-label={sw.label}
              />
            ))}
            <button
              type="button"
              className="swatch-btn swatch-rainbow"
              onClick={() => textColorInputRef.current?.click()}
              title="Custom text color"
              aria-label="Custom text color"
            />
            <input
              id="text-color-picker"
              name="textColorPicker"
              ref={textColorInputRef}
              type="color"
              value={state.textColor}
              onChange={(e) => onChange('textColor', e.target.value)}
              style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: 0, height: 0 }}
            />
          </div>

          <div className="toggle-row" style={{ marginTop: 8 }}>
            <span style={{ fontSize: 12, color: 'var(--color-ink-2)' }}>Gradient text fill</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {state.textGradientEnabled && (
                <input
                  id="text-color-2-picker"
                  name="textColor2"
                  type="color"
                  value={state.textColor2}
                  onChange={(e) => onChange('textColor2', e.target.value)}
                  aria-label="Second gradient text color"
                  style={{ width: 22, height: 22, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' }}
                />
              )}
              <button
                type="button"
                role="switch"
                aria-checked={state.textGradientEnabled}
                className={`switch-btn${state.textGradientEnabled ? ' checked' : ''}`}
                onClick={() => onChange('textGradientEnabled', !state.textGradientEnabled)}
              >
                <span className="switch-knob" />
              </button>
            </div>
          </div>
        </div>

        <div className="inspector-row">
          <div className="field-label-row">
            <span>Background</span>
            <span className="field-value" style={{ textTransform: 'capitalize' }}>
              {state.bgType === 'transparent' ? 'Transparent' : state.bgType === 'solid' ? state.bgColor : 'Gradient'}
            </span>
          </div>

          <div className="segmented-control" style={{ marginBottom: 8 }}>
            {[
              { id: 'transparent', label: 'Clear' },
              { id: 'solid', label: 'Colour' },
              { id: 'gradient', label: 'Gradient' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`segmented-btn${state.bgType === t.id ? ' active' : ''}`}
                onClick={() => onChange('bgType', t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {state.bgType === 'solid' && (
            <div className="swatch-row">
              {BG_SOLID_SWATCHES.map((sw) => (
                <button
                  key={sw.value}
                  type="button"
                  className={`swatch-btn${state.bgColor.toUpperCase() === sw.value ? ' active' : ''}`}
                  style={{ backgroundColor: sw.value }}
                  onClick={() => onChange('bgColor', sw.value)}
                  title={sw.label}
                  aria-label={sw.label}
                />
              ))}
              <button
                type="button"
                className="swatch-btn swatch-rainbow"
                onClick={() => bgColorInputRef.current?.click()}
                title="Custom background color"
                aria-label="Custom background color"
              />
              <input
                id="bg-color-picker"
                name="bgColorPicker"
                ref={bgColorInputRef}
                type="color"
                value={state.bgColor}
                onChange={(e) => onChange('bgColor', e.target.value)}
                style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: 0, height: 0 }}
              />
            </div>
          )}

          {state.bgType === 'gradient' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="swatch-row">
                {BG_GRADIENTS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className={`swatch-btn${state.bgGradientId === g.id ? ' active' : ''}`}
                    style={{ background: `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})` }}
                    onClick={() =>
                      onBatchChange({
                        bgGradientId: g.id,
                        bgGradFrom: g.from,
                        bgGradTo: g.to,
                        bgGradAngle: g.angle,
                      })
                    }
                    title={g.name}
                    aria-label={g.name}
                  />
                ))}
              </div>
              <div className="two-col-grid">
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--color-ink-2)' }}>
                  <input
                    id="bg-grad-from-picker"
                    name="bgGradFrom"
                    type="color"
                    value={state.bgGradFrom}
                    onChange={(e) => onBatchChange({ bgGradientId: 'custom', bgGradFrom: e.target.value })}
                    style={{ width: 22, height: 22, border: 'none', background: 'transparent', padding: 0 }}
                  />
                  <span>From</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--color-ink-2)' }}>
                  <input
                    id="bg-grad-to-picker"
                    name="bgGradTo"
                    type="color"
                    value={state.bgGradTo}
                    onChange={(e) => onBatchChange({ bgGradientId: 'custom', bgGradTo: e.target.value })}
                    style={{ width: 22, height: 22, border: 'none', background: 'transparent', padding: 0 }}
                  />
                  <span>To</span>
                </label>
              </div>
            </div>
          )}
        </div>

        <div className="inspector-row">
          <div className="field-label-row">
            <span>Frame rate</span>
          </div>
          <div className="segmented-control">
            {[30, 60].map((fpsVal) => (
              <button
                key={fpsVal}
                type="button"
                className={`segmented-btn${state.fps === fpsVal ? ' active' : ''}`}
                onClick={() => onChange('fps', fpsVal)}
              >
                {fpsVal} fps
              </button>
            ))}
          </div>
        </div>
      </section>
    </aside>
  );
}

