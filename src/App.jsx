import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import TopBar from './components/TopBar.jsx';
import LeftSidebar from './components/LeftSidebar.jsx';
import CanvasStage from './components/CanvasStage.jsx';
import RightInspector from './components/RightInspector.jsx';
import ExportModal from './components/ExportModal.jsx';
import ShortcutsModal from './components/ShortcutsModal.jsx';
import { ANIMATION_PRESETS, DEFAULT_PROJECT_STATE } from './engine/presets.js';
import {
  createAdhocGoogleFont,
  ensureFontFaceLoaded,
  registerCustomFontFile,
} from './engine/fonts.js';
import { computeCanvasDimensions, computeLayout, computeTimeline } from './engine/animator.js';

function historyReducer(doc, action) {
  switch (action.type) {
    case 'COMMIT': {
      const next =
        typeof action.updater === 'function'
          ? action.updater(doc.present)
          : { ...doc.present, ...action.updater };
      return {
        past: [...doc.past.slice(-39), doc.present],
        present: next,
        future: [],
      };
    }
    case 'TRANSIENT': {
      const next =
        typeof action.updater === 'function'
          ? action.updater(doc.present)
          : { ...doc.present, ...action.updater };
      return { ...doc, present: next };
    }
    case 'UNDO': {
      if (doc.past.length === 0) return doc;
      const previous = doc.past[doc.past.length - 1];
      return {
        past: doc.past.slice(0, -1),
        present: previous,
        future: [doc.present, ...doc.future.slice(0, 39)],
      };
    }
    case 'REDO': {
      if (doc.future.length === 0) return doc;
      const next = doc.future[0];
      return {
        past: [...doc.past.slice(-39), doc.present],
        present: next,
        future: doc.future.slice(1),
      };
    }
    default:
      return doc;
  }
}

export default function App() {
  const [doc, dispatch] = useReducer(historyReducer, {
    past: [],
    present: DEFAULT_PROJECT_STATE,
    future: [],
  });
  const state = doc.present;

  const [customFonts, setCustomFonts] = useState([]);
  const [fontsReadyTick, setFontsReadyTick] = useState(0);

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('textmotion-theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [isPlaying, setIsPlaying] = useState(true);
  const [looping, setLooping] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [exportOpen, setExportOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [mobilePanel, setMobilePanel] = useState('stage'); // 'styles' | 'stage' | 'inspector'

  const textAreaRef = useRef(null);
  const lastFrameRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('textmotion-theme', theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    let alive = true;
    ensureFontFaceLoaded(state.fontId, state.fontWeight, customFonts)
      .then(() => {
        if (alive) setFontsReadyTick((n) => n + 1);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [state.fontId, state.fontWeight, customFonts]);

  const dims = computeCanvasDimensions(state, customFonts);
  const layout = computeLayout(state, dims.width, dims.height, customFonts);
  const timeline = computeTimeline(state, layout.units);
  const totalDuration = timeline.totalDuration;

  useEffect(() => {
    if (currentTime > totalDuration) {
      setCurrentTime(0);
    }
  }, [totalDuration, currentTime]);

  useEffect(() => {
    if (!isPlaying) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    function tick(now) {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(0.1, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          if (looping) {
            return next % totalDuration;
          }
          setIsPlaying(false);
          return totalDuration;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, looping, totalDuration]);

  const handleFieldChange = useCallback((key, value) => {
    dispatch({ type: 'COMMIT', updater: { [key]: value } });
  }, []);

  const handleBatchChange = useCallback((patch) => {
    dispatch({ type: 'COMMIT', updater: patch });
  }, []);

  const handleSelectStyle = useCallback((styleId) => {
    const preset = ANIMATION_PRESETS.find((p) => p.id === styleId);
    if (!preset) return;
    dispatch({
      type: 'COMMIT',
      updater: (prev) => ({
        ...prev,
        styleId,
        delayMs: preset.defaultDelayMs,
        easing: preset.supportsEasing ? preset.defaultEasing : prev.easing,
      }),
    });
    setCurrentTime(0);
    setIsPlaying(true);
  }, []);

  const handleUndo = useCallback(() => dispatch({ type: 'UNDO' }), []);
  const handleRedo = useCallback(() => dispatch({ type: 'REDO' }), []);

  const handleReset = useCallback(() => {
    dispatch({ type: 'COMMIT', updater: () => DEFAULT_PROJECT_STATE });
    setCurrentTime(0);
    setIsPlaying(true);
  }, []);

  const handleUpdateOffset = useCallback((offsetX, offsetY, recordHistory) => {
    dispatch({
      type: recordHistory ? 'COMMIT' : 'TRANSIENT',
      updater: { offsetX, offsetY },
    });
  }, []);

  const handleUploadFont = useCallback(async (file) => {
    try {
      const fontMeta = await registerCustomFontFile(file);
      setCustomFonts((prev) => [...prev, fontMeta]);
      dispatch({
        type: 'COMMIT',
        updater: { fontId: fontMeta.id, fontWeight: 400 },
      });
    } catch (err) {
      alert(`Could not load font file: ${err?.message || 'Unsupported format'}`);
    }
  }, []);

  const handleAddGoogleFont = useCallback(
    (fontName) => {
      const meta = createAdhocGoogleFont(fontName);
      if (!meta.name) return;
      setCustomFonts((prev) =>
        prev.some((f) => f.id === meta.id) ? prev : [...prev, meta]
      );
      dispatch({
        type: 'COMMIT',
        updater: { fontId: meta.id, fontWeight: meta.defaultWeight },
      });
    },
    []
  );

  useEffect(() => {
    function onKeyDown(e) {
      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (isTyping) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setExportOpen(true);
        return;
      }
      if (isTyping) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setCurrentTime(0);
        setIsPlaying(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  return (
    <div className="studio-shell">
      <TopBar
        projectName={state.projectName}
        onProjectNameChange={(val) => handleFieldChange('projectName', val)}
        canUndo={doc.past.length > 0}
        canRedo={doc.future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onReset={handleReset}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenExport={() => setExportOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <div className="mobile-panel-bar">
        <div className="segmented-control" style={{ width: '100%' }}>
          {[
            { id: 'styles', label: 'Styles' },
            { id: 'stage', label: 'Canvas' },
            { id: 'inspector', label: 'Inspector' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`segmented-btn${mobilePanel === t.id ? ' active' : ''}`}
              onClick={() => setMobilePanel(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="workspace-body">
        <LeftSidebar
          state={state}
          onSelectStyle={handleSelectStyle}
          mobileHidden={mobilePanel !== 'styles'}
          onFocusText={() => {
            setMobilePanel('inspector');
            setTimeout(() => textAreaRef.current?.focus(), 60);
          }}
        />

        <CanvasStage
          state={state}
          customFonts={customFonts}
          fontsReadyTick={fontsReadyTick}
          currentTime={currentTime}
          isPlaying={isPlaying}
          looping={looping}
          onTogglePlay={() => {
            if (!isPlaying && currentTime >= totalDuration - 0.01) {
              setCurrentTime(0);
            }
            setIsPlaying((p) => !p);
          }}
          onRestart={() => {
            setCurrentTime(0);
            setIsPlaying(true);
          }}
          onToggleLoop={() => setLooping((l) => !l)}
          onSeek={(t) => {
            setIsPlaying(false);
            setCurrentTime(t);
          }}
          onUpdateOffset={handleUpdateOffset}
          onChangeAspectRatio={(ratioId) => handleFieldChange('aspectRatio', ratioId)}
          mobileHidden={mobilePanel !== 'stage'}
        />

        <RightInspector
          state={state}
          customFonts={customFonts}
          onChange={handleFieldChange}
          onBatchChange={handleBatchChange}
          onUploadFont={handleUploadFont}
          onAddGoogleFont={handleAddGoogleFont}
          textAreaRef={textAreaRef}
          mobileHidden={mobilePanel !== 'inspector'}
        />
      </div>

      {exportOpen && (
        <ExportModal
          state={state}
          customFonts={customFonts}
          onChangeFps={(fpsVal) => handleFieldChange('fps', fpsVal)}
          onClose={() => setExportOpen(false)}
        />
      )}

      {shortcutsOpen && <ShortcutsModal onClose={() => setShortcutsOpen(false)} />}
    </div>
  );
}
