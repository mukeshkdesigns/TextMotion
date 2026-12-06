import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

/**
 * Standard theme-aware custom dropdown used across inspector and modal controls.
 */
export default function StudioSelect({
  id,
  ariaLabel,
  value,
  options = [],
  onChange,
  disabled = false,
  placeholder = 'Select...',
}) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const optionRefs = useRef([]);

  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  const selectedIndex = options.findIndex((o) => String(o.value) === String(value));
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const gap = 4;
    const margin = 10;
    const maxAllowed = 260;
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUpward = spaceBelow < 160 && spaceAbove > spaceBelow;

    const maxHeight = Math.max(
      110,
      Math.min(maxAllowed, openUpward ? spaceAbove - gap : spaceBelow - gap)
    );

    setMenuStyle({
      position: 'fixed',
      left: Math.round(rect.left),
      width: Math.round(rect.width),
      maxHeight: Math.round(maxHeight),
      ...(openUpward
        ? { bottom: Math.round(window.innerHeight - rect.top + gap) }
        : { top: Math.round(rect.bottom + gap) }),
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
  }, [open, options.length, updateMenuPosition]);

  useEffect(() => {
    if (!open) return;
    const initialIdx = selectedIndex >= 0 ? selectedIndex : 0;
    setHighlightedIdx(initialIdx);
    const raf = requestAnimationFrame(() => {
      optionRefs.current[initialIdx]?.scrollIntoView({ block: 'nearest' });
    });
    return () => cancelAnimationFrame(raf);
  }, [open, selectedIndex]);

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

    function handleScroll(e) {
      if (menuRef.current?.contains(e.target)) return;
      updateMenuPosition();
    }

    function handleResize() {
      updateMenuPosition();
    }

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [open, updateMenuPosition]);

  function commitSelection(option) {
    if (!option) return;
    onChange?.(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleTriggerKeyDown(e) {
    if (disabled) return;

    if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        setOpen(false);
      }
      return;
    }

    if (e.key === 'Tab') {
      setOpen(false);
      return;
    }

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (!options.length) return;
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      const base = highlightedIdx >= 0 ? highlightedIdx : Math.max(0, selectedIndex);
      const next = (base + delta + options.length) % options.length;
      setHighlightedIdx(next);
      optionRefs.current[next]?.scrollIntoView({ block: 'nearest' });
      return;
    }

    if (e.key === 'Home' && open && options.length) {
      e.preventDefault();
      setHighlightedIdx(0);
      optionRefs.current[0]?.scrollIntoView({ block: 'nearest' });
      return;
    }

    if (e.key === 'End' && open && options.length) {
      e.preventDefault();
      const last = options.length - 1;
      setHighlightedIdx(last);
      optionRefs.current[last]?.scrollIntoView({ block: 'nearest' });
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (highlightedIdx >= 0 && options[highlightedIdx]) {
        commitSelection(options[highlightedIdx]);
      }
    }
  }

  return (
    <div className={`studio-select${disabled ? ' disabled' : ''}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`studio-select-trigger${open ? ' open' : ''}`}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
      >
        <span
          className="studio-select-value"
          style={selectedOption?.style}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span className="studio-select-end">
          {selectedOption?.meta && (
            <span className="studio-select-meta">{selectedOption.meta}</span>
          )}
          <ChevronDown size={13} className="studio-select-chevron" />
        </span>
      </button>

      {open &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            className="studio-select-menu"
            style={menuStyle}
            role="listbox"
            aria-label={ariaLabel ? `${ariaLabel} options` : 'Options'}
          >
            {options.map((opt, idx) => {
              const isSelected = String(opt.value) === String(value);
              const isHighlighted = idx === highlightedIdx;
              return (
                <button
                  key={opt.value}
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`studio-select-option${isSelected ? ' active' : ''}${
                    isHighlighted ? ' highlighted' : ''
                  }`}
                  onMouseEnter={() => setHighlightedIdx(idx)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => commitSelection(opt)}
                >
                  <span className="studio-select-option-label" style={opt.style}>
                    {opt.label}
                  </span>
                  <span className="studio-select-end">
                    {opt.meta && (
                      <span className="studio-select-meta">{opt.meta}</span>
                    )}
                    {isSelected && <Check size={13} className="studio-select-check" />}
                  </span>
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}

