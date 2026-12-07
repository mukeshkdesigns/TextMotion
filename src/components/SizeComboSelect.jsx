import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';

const SIZE_PRESETS = [32, 40, 48, 56, 64, 72, 86, 96, 110, 120, 140, 160, 180, 200];

/**
 * Affinity-style editable size combo-box with preset dropdown menu.
 */
export default function SizeComboSelect({ id, value, onChange, min = 25, max = 200 }) {
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const menuRef = useRef(null);
  const activeOptionRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(`${value}%`);
  const [menuStyle, setMenuStyle] = useState(null);

  useEffect(() => {
    setDraft(`${value}%`);
  }, [value]);

  const updateMenuPosition = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const gap = 4;
    const margin = 10;
    const menuWidth = Math.round(Math.min(Math.max(rect.width, 110), window.innerWidth - margin * 2));
    const left = Math.round(
      Math.max(margin, Math.min(rect.left, window.innerWidth - menuWidth - margin))
    );
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      140,
      Math.min(280, openUpward ? spaceAbove - gap : spaceBelow - gap)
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
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      activeOptionRef.current?.scrollIntoView({ block: 'nearest' });
    });

    function handlePointerDown(e) {
      if (wrapRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) {
        return;
      }
      setOpen(false);
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setOpen(false);
        inputRef.current?.blur();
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
      cancelAnimationFrame(raf);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', updateMenuPosition);
    };
  }, [open, updateMenuPosition]);

  function commitDraft(rawStr) {
    const parsed = parseFloat(String(rawStr).replace(/[^0-9.]/g, ''));
    if (Number.isNaN(parsed)) {
      setDraft(`${value}%`);
      return;
    }
    const clamped = Math.round(Math.max(min, Math.min(max, parsed)));
    onChange?.(clamped);
    setDraft(`${clamped}%`);
  }

  return (
    <div className="affinity-size-wrap" ref={wrapRef}>
      <div className={`affinity-size-combo${open ? ' open' : ''}`}>
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="numeric"
          className="affinity-size-input"
          value={draft}
          aria-label="Text size percentage"
          onFocus={(e) => e.target.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => commitDraft(draft)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitDraft(draft);
              setOpen(false);
              e.currentTarget.blur();
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
            }
          }}
        />
        <button
          type="button"
          className="affinity-size-toggle"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label="Toggle text size presets"
          onClick={() => setOpen((prev) => !prev)}
        >
          <ChevronDown size={13} className="studio-select-chevron" />
        </button>
      </div>

      {open &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            className="studio-select-menu affinity-size-menu"
            style={menuStyle}
            role="listbox"
            aria-label="Text size presets"
          >
            {SIZE_PRESETS.map((sz) => {
              const isSelected = Number(value) === sz;
              return (
                <button
                  key={sz}
                  ref={isSelected ? activeOptionRef : null}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`affinity-size-option${isSelected ? ' active' : ''}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange?.(sz);
                    setDraft(`${sz}%`);
                    setOpen(false);
                  }}
                >
                  {sz}%
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}

