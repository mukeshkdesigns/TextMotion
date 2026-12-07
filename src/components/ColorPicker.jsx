import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function parseColorToHsva(colorStr) {
  const raw = (colorStr || '#FFFFFF').trim();
  let r = 255;
  let g = 255;
  let b = 255;
  let a = 1;

  if (raw.startsWith('#')) {
    let hex = raw.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      hex = hex
        .split('')
        .map((c) => c + c)
        .join('');
    }
    if (hex.length >= 6) {
      const pr = parseInt(hex.slice(0, 2), 16);
      const pg = parseInt(hex.slice(2, 4), 16);
      const pb = parseInt(hex.slice(4, 6), 16);
      if (!Number.isNaN(pr) && !Number.isNaN(pg) && !Number.isNaN(pb)) {
        r = pr;
        g = pg;
        b = pb;
      }
      if (hex.length === 8) {
        const pa = parseInt(hex.slice(6, 8), 16);
        if (!Number.isNaN(pa)) a = pa / 255;
      }
    }
  } else {
    const m = raw.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (m) {
      r = clamp(Number(m[1]), 0, 255);
      g = clamp(Number(m[2]), 0, 255);
      b = clamp(Number(m[3]), 0, 255);
      a = m[4] !== undefined ? clamp(Number(m[4]), 0, 1) : 1;
    }
  }

  return rgbaToHsva(r, g, b, a);
}

function rgbaToHsva(r, g, b, a = 1) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  const v = max;
  return { h, s, v, a };
}

function hsvaToRgba(h, s, v, a = 1) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let rn = 0;
  let gn = 0;
  let bn = 0;
  if (h < 60) [rn, gn, bn] = [c, x, 0];
  else if (h < 120) [rn, gn, bn] = [x, c, 0];
  else if (h < 180) [rn, gn, bn] = [0, c, x];
  else if (h < 240) [rn, gn, bn] = [0, x, c];
  else if (h < 300) [rn, gn, bn] = [x, 0, c];
  else [rn, gn, bn] = [c, 0, x];
  return {
    r: Math.round((rn + m) * 255),
    g: Math.round((gn + m) * 255),
    b: Math.round((bn + m) * 255),
    a: clamp(a, 0, 1),
  };
}

function rgbaToHex({ r, g, b, a = 1 }) {
  const toHex = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  const base = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  if (a < 0.996) {
    return `${base}${toHex(a * 255)}`;
  }
  return base;
}

function rgbaToHsla({ r, g, b, a = 1 }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h /= 6;
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
    a,
  };
}

function formatColorDisplay(hsva, fmt) {
  const rgba = hsvaToRgba(hsva.h, hsva.s, hsva.v, hsva.a);
  if (fmt === 'RGB') {
    return rgba.a < 0.996
      ? `${rgba.r}, ${rgba.g}, ${rgba.b}, ${Number(rgba.a.toFixed(2))}`
      : `${rgba.r}, ${rgba.g}, ${rgba.b}`;
  }
  if (fmt === 'HSL') {
    const hsla = rgbaToHsla(rgba);
    return hsla.a < 0.996
      ? `${hsla.h}, ${hsla.s}%, ${hsla.l}%, ${Number(hsla.a.toFixed(2))}`
      : `${hsla.h}, ${hsla.s}%, ${hsla.l}%`;
  }
  return rgbaToHex(rgba);
}

/**
 * Animos-style Color Swatch Trigger + Floating HSV/Alpha Color Panel.
 */
export default function ColorPicker({
  id,
  value = '#FFFFFF',
  onChange,
  ariaLabel = 'Pick color',
  showHexChip = false,
  className = '',
}) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const svRef = useRef(null);
  const hueRef = useRef(null);
  const alphaRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState('HEX'); // 'HEX' | 'RGB' | 'HSL'
  const [hsva, setHsva] = useState(() => parseColorToHsva(value));
  const [textDraft, setTextDraft] = useState(value);
  const [menuStyle, setMenuStyle] = useState(null);
  const lastEmittedRef = useRef(value);

  useEffect(() => {
    if (value && value !== lastEmittedRef.current) {
      const next = parseColorToHsva(value);
      setHsva((prev) => ({
        h: next.s === 0 && next.v === 0 ? prev.h : next.h,
        s: next.s,
        v: next.v,
        a: next.a,
      }));
      lastEmittedRef.current = value;
    }
  }, [value]);

  useEffect(() => {
    setTextDraft(formatColorDisplay(hsva, format));
  }, [hsva, format]);

  const updateMenuPosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const gap = 6;
    const margin = 10;
    const menuWidth = 248;
    const estHeight = 256;

    const left = Math.round(
      Math.max(margin, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - margin))
    );
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUpward = spaceBelow < estHeight && spaceAbove > spaceBelow;

    setMenuStyle({
      position: 'fixed',
      left,
      width: menuWidth,
      ...(openUpward
        ? { bottom: Math.round(window.innerHeight - rect.top + gap) }
        : { top: Math.round(rect.bottom + gap) }),
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
  }, [open, updateMenuPosition]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e) {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }

    function handleScroll(e) {
      if (menuRef.current?.contains(e.target)) return;
      updateMenuPosition();
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', updateMenuPosition);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', updateMenuPosition);
    };
  }, [open, updateMenuPosition]);

  function emitHsva(next) {
    setHsva(next);
    const hex = rgbaToHex(hsvaToRgba(next.h, next.s, next.v, next.a));
    lastEmittedRef.current = hex;
    onChange?.(hex);
  }

  function startDrag(targetRef, onMovePoint) {
    return (e) => {
      e.preventDefault();
      const el = targetRef.current;
      if (!el) return;
      const updateFromEvent = (ev) => {
        const rect = el.getBoundingClientRect();
        const x = clamp((ev.clientX - rect.left) / rect.width, 0, 1);
        const y = clamp((ev.clientY - rect.top) / rect.height, 0, 1);
        onMovePoint(x, y);
      };
      updateFromEvent(e);

      const handleMove = (ev) => updateFromEvent(ev);
      const handleUp = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
      };
      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
    };
  }

  function commitManualText(rawText) {
    const t = rawText.trim();
    if (!t) {
      setTextDraft(formatColorDisplay(hsva, format));
      return;
    }

    if (format === 'HEX' || t.startsWith('#')) {
      const normalized = t.startsWith('#') ? t : `#${t}`;
      if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(normalized)) {
        const parsed = parseColorToHsva(normalized);
        emitHsva(parsed);
        return;
      }
    } else if (format === 'RGB') {
      const parts = t.replace(/rgba?\(|\)/gi, '').split(',').map((p) => Number(p.trim()));
      if (parts.length >= 3 && parts.slice(0, 3).every((n) => !Number.isNaN(n))) {
        const a = parts[3] !== undefined && !Number.isNaN(parts[3]) ? clamp(parts[3], 0, 1) : hsva.a;
        emitHsva(rgbaToHsva(clamp(parts[0], 0, 255), clamp(parts[1], 0, 255), clamp(parts[2], 0, 255), a));
        return;
      }
    } else if (format === 'HSL') {
      const parts = t
        .replace(/hsla?\(|%/gi, '')
        .split(',')
        .map((p) => Number(p.trim()));
      if (parts.length >= 3 && parts.slice(0, 3).every((n) => !Number.isNaN(n))) {
        const hh = ((parts[0] % 360) + 360) % 360;
        const ss = clamp(parts[1], 0, 100) / 100;
        const ll = clamp(parts[2], 0, 100) / 100;
        const a = parts[3] !== undefined && !Number.isNaN(parts[3]) ? clamp(parts[3], 0, 1) : hsva.a;
        const v = ll + ss * Math.min(ll, 1 - ll);
        const s = v === 0 ? 0 : 2 * (1 - ll / v);
        emitHsva({ h: hh, s, v, a });
        return;
      }
    }

    setTextDraft(formatColorDisplay(hsva, format));
  }

  const pureHueHex = `hsl(${hsva.h}, 100%, 50%)`;
  const solidRgba = hsvaToRgba(hsva.h, hsva.s, hsva.v, 1);
  const solidCss = `rgb(${solidRgba.r}, ${solidRgba.g}, ${solidRgba.b})`;
  const currentCss = value || '#FFFFFF';

  return (
    <div className={`animos-color-trigger-wrap ${className}`}>
      {showHexChip && (
        <input
          type="text"
          className="hex-chip"
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          aria-label={`${ariaLabel} hex`}
        />
      )}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`animos-swatch-trigger${open ? ' open' : ''}`}
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="animos-swatch-checker" />
        <span
          className="animos-swatch-fill"
          style={{ backgroundColor: currentCss }}
        />
      </button>

      {open &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            className="animos-color-popover"
            style={menuStyle}
            role="dialog"
            aria-label={ariaLabel}
          >
            {/* 2D Saturation / Brightness Field */}
            <div
              ref={svRef}
              className="animos-sv-field"
              style={{ backgroundColor: pureHueHex }}
              onPointerDown={startDrag(svRef, (x, y) => {
                emitHsva({ ...hsva, s: x, v: 1 - y });
              })}
            >
              <div className="animos-sv-white" />
              <div className="animos-sv-black" />
              <div
                className="animos-sv-thumb"
                style={{
                  left: `${hsva.s * 100}%`,
                  top: `${(1 - hsva.v) * 100}%`,
                  backgroundColor: solidCss,
                }}
              />
            </div>

            {/* Hue + Alpha Sliders */}
            <div className="animos-sliders-group">
              <div
                ref={hueRef}
                className="animos-hue-bar"
                onPointerDown={startDrag(hueRef, (x) => {
                  emitHsva({ ...hsva, h: Math.round(x * 360) % 360 });
                })}
              >
                <div
                  className="animos-bar-thumb"
                  style={{
                    left: `${(hsva.h / 360) * 100}%`,
                    backgroundColor: pureHueHex,
                  }}
                />
              </div>

              <div
                ref={alphaRef}
                className="animos-alpha-bar"
                onPointerDown={startDrag(alphaRef, (x) => {
                  emitHsva({ ...hsva, a: Number(x.toFixed(2)) });
                })}
              >
                <div
                  className="animos-alpha-gradient"
                  style={{
                    background: `linear-gradient(to right, transparent, ${solidCss})`,
                  }}
                />
                <div
                  className="animos-bar-thumb"
                  style={{
                    left: `${hsva.a * 100}%`,
                    backgroundColor: currentCss,
                  }}
                />
              </div>
            </div>

            {/* Format + Code Footer */}
            <div className="animos-color-footer">
              <button
                type="button"
                className="animos-format-btn"
                onClick={() =>
                  setFormat((f) => (f === 'HEX' ? 'RGB' : f === 'RGB' ? 'HSL' : 'HEX'))
                }
                title="Switch color format (HEX / RGB / HSL)"
              >
                <span>{format}</span>
                <ChevronDown size={11} />
              </button>

              <input
                type="text"
                className="animos-code-input"
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                onBlur={() => commitManualText(textDraft)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitManualText(textDraft);
                    e.currentTarget.blur();
                  }
                }}
                aria-label="Color value"
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

