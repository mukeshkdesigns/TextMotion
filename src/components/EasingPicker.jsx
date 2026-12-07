import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export const FIGMA_EASINGS = [
  {
    id: 'smooth',
    label: 'Ease out',
    bezierText: 'cubic-bezier(0, 0, 0.2, 1)',
    p1: [0, 0],
    p2: [0.2, 1],
  },
  {
    id: 'easeInOut',
    label: 'Ease in & out',
    bezierText: 'cubic-bezier(0.42, 0, 0.58, 1)',
    p1: [0.42, 0],
    p2: [0.58, 1],
  },
  {
    id: 'snappy',
    label: 'Snappy (Back)',
    bezierText: 'cubic-bezier(0.2, 1.32, 0.35, 1)',
    p1: [0.2, 1.32],
    p2: [0.35, 1],
  },
  {
    id: 'linear',
    label: 'Linear',
    bezierText: 'cubic-bezier(0, 0, 1, 1)',
    p1: [0, 0],
    p2: [1, 1],
  },
];

function mapCurvePoint(x, y, padLeft, padTop, plotW, plotH) {
  return [padLeft + x * plotW, padTop + (1 - y) * plotH];
}

function EasingMiniIcon({ easing }) {
  const w = 18;
  const h = 18;
  const padLeft = 3;
  const padTop = 4;
  const plotW = w - padLeft * 2;
  const plotH = h - 7;
  const [x0, y0] = mapCurvePoint(0, 0, padLeft, padTop, plotW, plotH);
  const [c1x, c1y] = mapCurvePoint(easing.p1[0], easing.p1[1], padLeft, padTop, plotW, plotH);
  const [c2x, c2y] = mapCurvePoint(easing.p2[0], easing.p2[1], padLeft, padTop, plotW, plotH);
  const [x1, y1] = mapCurvePoint(1, 1, padLeft, padTop, plotW, plotH);

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="figma-easing-mini-svg"
      aria-hidden="true"
    >
      <path
        d={`M ${x0} ${y0} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x1} ${y1}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </svg>
  );
}

function EasingGraphPreview({ easing }) {
  const w = 248;
  const h = 114;
  const padX = 24;
  const padTop = 30;
  const padBottom = 16;
  const plotW = w - padX * 2;
  const plotH = h - padTop - padBottom;

  const [x0, y0] = mapCurvePoint(0, 0, padX, padTop, plotW, plotH);
  const [c1x, c1y] = mapCurvePoint(easing.p1[0], easing.p1[1], padX, padTop, plotW, plotH);
  const [c2x, c2y] = mapCurvePoint(easing.p2[0], easing.p2[1], padX, padTop, plotW, plotH);
  const [x1, y1] = mapCurvePoint(1, 1, padX, padTop, plotW, plotH);

  return (
    <div className="figma-easing-graph-card">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="figma-easing-graph-svg"
        aria-hidden="true"
      >
        {/* Subtle 4x4 grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((g) => {
          const gx = padX + g * plotW;
          const gy = padTop + g * plotH;
          return (
            <g key={g}>
              <line
                x1={gx}
                y1={padTop}
                x2={gx}
                y2={padTop + plotH}
                stroke="currentColor"
                strokeOpacity={g === 0 || g === 1 ? 0.16 : 0.07}
                strokeWidth="1"
              />
              <line
                x1={padX}
                y1={gy}
                x2={padX + plotW}
                y2={gy}
                stroke="currentColor"
                strokeOpacity={g === 0 || g === 1 ? 0.16 : 0.07}
                strokeWidth="1"
              />
            </g>
          );
        })}

        {/* Linear reference diagonal */}
        <line
          x1={x0}
          y1={y0}
          x2={x1}
          y2={y1}
          stroke="currentColor"
          strokeOpacity="0.16"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Control handle arms */}
        <line
          x1={x0}
          y1={y0}
          x2={c1x}
          y2={c1y}
          className="figma-easing-handle-line"
        />
        <line
          x1={x1}
          y1={y1}
          x2={c2x}
          y2={c2y}
          className="figma-easing-handle-line"
        />

        {/* Main Bezier curve */}
        <path
          d={`M ${x0} ${y0} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x1} ${y1}`}
          fill="none"
          className="figma-easing-curve-path"
        />

        {/* Endpoints */}
        <circle cx={x0} cy={y0} r="3" className="figma-easing-anchor" />
        <circle cx={x1} cy={y1} r="3" className="figma-easing-anchor" />

        {/* Bezier control points */}
        <circle cx={c1x} cy={c1y} r="4" className="figma-easing-handle-dot" />
        <circle cx={c2x} cy={c2y} r="4" className="figma-easing-handle-dot" />
      </svg>

      <div className="figma-easing-graph-meta">
        <span className="figma-easing-graph-name">{easing.label}</span>
        <code className="figma-easing-graph-code">{easing.bezierText}</code>
      </div>
    </div>
  );
}

/**
 * Figma-style easing selector with cubic-bezier curve visualizer.
 */
export default function EasingPicker({ value, onChange, disabled = false }) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState(null);
  const [menuStyle, setMenuStyle] = useState(null);

  const activeEasing =
    FIGMA_EASINGS.find((e) => e.id === value) || FIGMA_EASINGS[0];
  const previewEasing =
    FIGMA_EASINGS.find((e) => e.id === hoveredId) || activeEasing;

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const gap = 4;
    const margin = 10;
    const menuWidth = Math.round(Math.min(Math.max(rect.width, 248), window.innerWidth - margin * 2));
    const left = Math.round(
      Math.max(margin, Math.min(rect.left, window.innerWidth - menuWidth - margin))
    );
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const estHeight = 290;
    const openUpward = spaceBelow < estHeight && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      160,
      Math.min(340, openUpward ? spaceAbove - gap : spaceBelow - gap)
    );

    setMenuStyle({
      position: 'fixed',
      left,
      width: menuWidth,
      maxHeight: Math.round(maxHeight),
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
    if (!open) {
      setHoveredId(null);
      return;
    }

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
        triggerRef.current?.focus();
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

  return (
    <div className={`studio-select${disabled ? ' disabled' : ''}`}>
      <button
        ref={triggerRef}
        id="motion-easing-select"
        type="button"
        className={`studio-select-trigger${open ? ' open' : ''}`}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Animation easing"
        onClick={() => !disabled && setOpen((prev) => !prev)}
      >
        <span className="figma-easing-trigger-label">
          <EasingMiniIcon easing={activeEasing} />
          <span>{activeEasing.label}</span>
        </span>
        <ChevronDown size={13} className="studio-select-chevron" />
      </button>

      {open &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            className="studio-select-menu figma-easing-menu"
            style={menuStyle}
            role="listbox"
            aria-label="Animation easing options"
          >
            <EasingGraphPreview easing={previewEasing} />

            <div
              className="figma-easing-list"
              onMouseLeave={() => setHoveredId(null)}
            >
              {FIGMA_EASINGS.map((opt) => {
                const isSelected = opt.id === activeEasing.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`studio-select-option${isSelected ? ' active' : ''}`}
                    onMouseEnter={() => setHoveredId(opt.id)}
                    onClick={() => {
                      onChange?.(opt.id);
                      setOpen(false);
                      triggerRef.current?.focus();
                    }}
                  >
                    <span className="figma-easing-trigger-label">
                      <EasingMiniIcon easing={opt} />
                      <span>{opt.label}</span>
                    </span>
                    {isSelected && <Check size={13} className="studio-select-check" />}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
