import { X, ExternalLink } from 'lucide-react';

const SHORTCUTS = [
  { keys: 'Space', desc: 'Play / Pause animation' },
  { keys: 'R', desc: 'Restart playback from 0.0s' },
  { keys: 'Ctrl + Z', desc: 'Undo last change' },
  { keys: 'Ctrl + Shift + Z', desc: 'Redo change' },
  { keys: 'Ctrl + E', desc: 'Open Export modal' },
  { keys: 'Double-click canvas', desc: 'Recenter dragged text offset' },
];

export default function ShortcutsModal({ onClose }) {
  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title">
        <div className="modal-header">
          <h3 id="shortcuts-title" className="modal-title">
            Studio Shortcuts &amp; Ecosystem
          </h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {SHORTCUTS.map((s) => (
              <div className="summary-pill" key={s.keys}>
                <span>{s.desc}</span>
                <kbd
                  style={{
                    padding: '2px 7px',
                    borderRadius: 5,
                    background: 'var(--color-surface-2)',
                    border: '1px solid var(--color-line-strong)',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                >
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>

          <div className="helper-note" style={{ marginTop: 4 }}>
            100% client-side processing — your text, custom fonts, and exports never leave your browser.
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a
              href="https://mukeshkdesigns.com/typepair/"
              target="_blank"
              rel="noreferrer"
              className="pill-btn-secondary"
            >
              <span>TypePair Fonts</span>
              <ExternalLink size={12} />
            </a>
            <a
              href="https://mukeshkdesigns.com/tools/"
              target="_blank"
              rel="noreferrer"
              className="pill-btn-secondary"
            >
              <span>MKD Design Tools</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="pill-btn-secondary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

