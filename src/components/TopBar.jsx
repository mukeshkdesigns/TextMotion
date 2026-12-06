import { Undo2, Redo2, RotateCcw, Sun, Moon, Download, Keyboard } from 'lucide-react';

export default function TopBar({
  projectName,
  onProjectNameChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onReset,
  theme,
  onToggleTheme,
  onOpenExport,
  onOpenShortcuts,
}) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <a
          className="brand-group"
          href="https://mukeshkdesigns.com/tools/"
          title="Back to Mukesh K Designs Tools"
        >
          <span className="brand-mark">T</span>
          <span className="brand-name">TextMotion</span>
          <span className="brand-badge">STUDIO</span>
        </a>

        <span className="topbar-divider" />

        <button
          type="button"
          className="icon-btn"
          onClick={onReset}
          title="Reset workspace to default"
        >
          <RotateCcw size={14} />
          <span>Reset</span>
        </button>

        <span className="topbar-divider" />

        <button
          type="button"
          className="icon-btn"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <Undo2 size={14} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
        >
          <Redo2 size={14} />
        </button>
      </div>

      <div className="topbar-center">
        <input
          id="project-title-input"
          name="projectTitle"
          type="text"
          className="project-title-input"
          value={projectName}
          onChange={(e) => onProjectNameChange(e.target.value)}
          aria-label="Project title"
          maxLength={48}
        />
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="icon-btn"
          onClick={onOpenShortcuts}
          title="Keyboard shortcuts & tips"
          aria-label="Keyboard shortcuts"
        >
          <Keyboard size={15} />
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <button
          type="button"
          className="export-pill-btn"
          onClick={onOpenExport}
        >
          <Download size={14} />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
}

