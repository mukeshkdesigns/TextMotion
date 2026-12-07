import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Plus, Search } from 'lucide-react';

/**
 * Standard theme-aware custom dropdown used across inspector and modal controls.
 * Supports optional search filtering and an optional custom action for unmatched queries.
 */
export default function StudioSelect({
  id,
  ariaLabel,
  value,
  options = [],
  onChange,
  disabled = false,
  placeholder = 'Select...',
  searchable = false,
  searchPlaceholder = 'Search...',
  onCustomSearchAction,
  customSearchActionLabel,
}) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchInputRef = useRef(null);
  const optionRefs = useRef([]);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuStyle, setMenuStyle] = useState(null);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  const selectedOption = useMemo(
    () => options.find((o) => String(o.value) === String(value)) || null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    if (!searchable) return options;
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.meta && opt.meta.toLowerCase().includes(q))
    );
  }, [options, query, searchable]);

  const trimmedQuery = query.trim();
  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) return true;
    const q = trimmedQuery.toLowerCase();
    return options.some((opt) => opt.label.toLowerCase() === q);
  }, [options, trimmedQuery]);

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const gap = 4;
    const margin = 10;
    const maxAllowed = searchable ? 310 : 260;
    const menuWidth = Math.round(Math.min(rect.width, window.innerWidth - margin * 2));
    const left = Math.round(
      Math.max(margin, Math.min(rect.left, window.innerWidth - menuWidth - margin))
    );
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow;

    const maxHeight = Math.max(
      140,
      Math.min(maxAllowed, openUpward ? spaceAbove - gap : spaceBelow - gap)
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
  }, [searchable]);

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
  }, [open, filteredOptions.length, updateMenuPosition]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }

    const activeIdx = filteredOptions.findIndex(
      (o) => String(o.value) === String(value)
    );
    const initialIdx = activeIdx >= 0 ? activeIdx : filteredOptions.length > 0 ? 0 : -1;
    setHighlightedIdx(initialIdx);

    const raf = requestAnimationFrame(() => {
      if (searchable && searchInputRef.current) {
        searchInputRef.current.focus();
      } else if (initialIdx >= 0) {
        optionRefs.current[initialIdx]?.scrollIntoView({ block: 'nearest' });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setHighlightedIdx(filteredOptions.length > 0 ? 0 : -1);
  }, [query]);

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

  function handleCustomAction() {
    if (!onCustomSearchAction || !trimmedQuery) return;
    onCustomSearchAction(trimmedQuery);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleMenuKeyDown(e) {
    if (disabled) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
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
      if (!filteredOptions.length) return;
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      const base = highlightedIdx >= 0 ? highlightedIdx : 0;
      const next = (base + delta + filteredOptions.length) % filteredOptions.length;
      setHighlightedIdx(next);
      optionRefs.current[next]?.scrollIntoView({ block: 'nearest' });
      return;
    }

    if (e.key === 'Home' && open && !searchable && filteredOptions.length) {
      e.preventDefault();
      setHighlightedIdx(0);
      optionRefs.current[0]?.scrollIntoView({ block: 'nearest' });
      return;
    }

    if (e.key === 'End' && open && !searchable && filteredOptions.length) {
      e.preventDefault();
      const last = filteredOptions.length - 1;
      setHighlightedIdx(last);
      optionRefs.current[last]?.scrollIntoView({ block: 'nearest' });
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (highlightedIdx >= 0 && filteredOptions[highlightedIdx]) {
        commitSelection(filteredOptions[highlightedIdx]);
      } else if (onCustomSearchAction && trimmedQuery && !hasExactMatch) {
        handleCustomAction();
      }
      return;
    }

    if (e.key === ' ' && !searchable) {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (highlightedIdx >= 0 && filteredOptions[highlightedIdx]) {
        commitSelection(filteredOptions[highlightedIdx]);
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
        onKeyDown={handleMenuKeyDown}
      >
        <span className="studio-select-value" style={selectedOption?.style}>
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
            {searchable && (
              <div className="studio-select-search-wrap">
                <Search size={12} className="studio-select-search-icon" />
                <input
                  ref={searchInputRef}
                  type="text"
                  className="studio-select-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleMenuKeyDown}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                />
              </div>
            )}

            <div className="studio-select-list">
              {filteredOptions.map((opt, idx) => {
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

              {filteredOptions.length === 0 && !onCustomSearchAction && (
                <div className="studio-select-empty">No results found</div>
              )}

              {onCustomSearchAction && trimmedQuery && !hasExactMatch && (
                <button
                  type="button"
                  className="studio-select-custom-action"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleCustomAction}
                >
                  <Plus size={13} />
                  <span>
                    {customSearchActionLabel
                      ? customSearchActionLabel(trimmedQuery)
                      : `Load "${trimmedQuery}"`}
                  </span>
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
