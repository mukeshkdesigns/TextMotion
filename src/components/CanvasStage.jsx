import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Repeat, ChevronUp, ChevronDown } from 'lucide-react';
import {
  computeCanvasDimensions,
  computeLayout,
  computeTimeline,
  renderFrameToCanvas,
} from '../engine/animator.js';

export default function CanvasStage({
  state,
  customFonts,
  fontsReadyTick,
  currentTime,
  isPlaying,
  looping,
  onTogglePlay,
  onRestart,
  onToggleLoop,
  onSeek,
  onUpdateOffset,
  mobileHidden,
}) {
  const viewportRef = useRef(null);
  const canvasRef = useRef(null);
  const dragRef = useRef(null);

  const [viewportSize, setViewportSize] = useState({ width: 720, height: 480 });
  const [zoomMode, setZoomMode] = useState('fit'); // 'fit' | '0.5' | '0.75' | '1'
  const [timelineOpen, setTimelineOpen] = useState(false);

  const dims = computeCanvasDimensions(state, customFonts);
  const layout = computeLayout(state, dims.width, dims.height, customFonts);
  const timeline = computeTimeline(state, layout.units);
  const fps = state.fps || 30;
  const totalFrames = Math.max(2, Math.round(timeline.totalDuration * fps));

  // Observe available stage size
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setViewportSize({ width, height });
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute display artboard scale
  const padW = 56;
  const padH = 44;
  const availW = Math.max(160, viewportSize.width - padW);
  const availH = Math.max(140, viewportSize.height - padH);
  const fitScale = Math.min(availW / dims.width, availH / dims.height, 1);
  const scale = zoomMode === 'fit' ? fitScale : Math.min(Number(zoomMode), availW / dims.width, availH / dims.height);

  const displayW = Math.max(120, Math.round(dims.width * scale));
  const displayH = Math.max(90, Math.round(dims.height * scale));

  // Render live canvas frame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(displayW * dpr);
    const targetH = Math.round(displayH * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale((targetW / dims.width), (targetH / dims.height));
    renderFrameToCanvas(ctx, dims.width, dims.height, state, currentTime, customFonts);
    ctx.restore();
  }, [state, customFonts, fontsReadyTick, currentTime, displayW, displayH, dims.width, dims.height]);

  function handlePointerDown(e) {
    if (e.shiftKey) {
      onUpdateOffset(0, 0, true);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initOffsetX: state.offsetX || 0,
      initOffsetY: state.offsetY || 0,
    };
  }

  function handlePointerMove(e) {
    if (!dragRef.current) return;
    const dx = (e.clientX - dragRef.current.startX) / displayW;
    const dy = (e.clientY - dragRef.current.startY) / displayH;
    let nextX = Math.max(-0.45, Math.min(0.45, dragRef.current.initOffsetX + dx));
    let nextY = Math.max(-0.45, Math.min(0.45, dragRef.current.initOffsetY + dy));
    if (Math.abs(nextX) < 0.015) nextX = 0;
    if (Math.abs(nextY) < 0.015) nextY = 0;
    onUpdateOffset(Number(nextX.toFixed(3)), Number(nextY.toFixed(3)), false);
  }

  function handlePointerUp() {
    if (!dragRef.current) return;
    dragRef.current = null;
  }

  const playheadPct = timeline.totalDuration > 0 ? (currentTime / timeline.totalDuration) * 100 : 0;
  const inPct = (timeline.inDuration / timeline.totalDuration) * 100;
  const holdPct = (timeline.holdDuration / timeline.totalDuration) * 100;
  const outPct = Math.max(0, 100 - inPct - holdPct);

  return (
    <main className={`center-stage${mobileHidden ? ' mobile-hidden' : ''}`}>
      <div className="stage-top-hud">
        <div className="stage-hud-pill">
          <span className="stage-live-dot" />
          <span>Preview</span>
          <span style={{ opacity: 0.45 }}>·</span>
          <span>
            {dims.width} × {dims.height}
          </span>
        </div>

        <div className="stage-hud-pill">
          <span>Zoom</span>
          <select
            id="canvas-zoom-select"
            name="canvasZoom"
            value={zoomMode}
            onChange={(e) => setZoomMode(e.target.value)}
            aria-label="Canvas zoom"
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontSize: '11.5px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <option value="fit">Fit ({Math.round(scale * 100)}%)</option>
            <option value="0.5">50%</option>
            <option value="0.75">75%</option>
            <option value="1">100%</option>
          </select>
        </div>
      </div>

      <div className="canvas-viewport" ref={viewportRef}>
        <div
          className={`artboard-frame${state.bgType === 'transparent' ? ' is-transparent' : ''}`}
          style={{ width: displayW, height: displayH }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onDoubleClick={() => onUpdateOffset(0, 0, true)}
          title="Drag to reposition text · Double-click or Shift+click to recenter"
        >
          <canvas ref={canvasRef} className="artboard-canvas" />
          <div className="artboard-drag-hint">
            Drag to move · Double-click to center
          </div>
        </div>
      </div>

      <div className="timeline-pill-row">
        <button
          type="button"
          className="timeline-toggle-pill"
          onClick={() => setTimelineOpen((v) => !v)}
        >
          <span>Timeline</span>
          <span className="timeline-badge">{layout.units.length} {layout.unitMode === 'word' ? 'words' : 'chars'}</span>
          {timelineOpen ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
        </button>
      </div>

      {timelineOpen && (
        <div className="timeline-drawer">
          <div className="timeline-ruler">
            <div className="timeline-playhead-chip">
              <span>PHASES</span>
              <span className="playhead-sec">{currentTime.toFixed(2)}s</span>
            </div>
            <div className="timeline-phases-track">
              <div className="phase-seg phase-in" style={{ width: `${inPct}%` }}>
                {inPct > 12 ? `In (${timeline.inDuration.toFixed(1)}s)` : ''}
              </div>
              {holdPct > 0 && (
                <div className="phase-seg phase-hold" style={{ width: `${holdPct}%` }}>
                  {holdPct > 12 ? `Hold (${timeline.holdDuration.toFixed(1)}s)` : ''}
                </div>
              )}
              {outPct > 0 && (
                <div className="phase-seg phase-out" style={{ width: `${outPct}%` }}>
                  {outPct > 10 ? `Out` : ''}
                </div>
              )}
              <div
                className="timeline-playhead-line"
                style={{ left: `${playheadPct}%` }}
              />
            </div>
          </div>

          <div className="timeline-stagger-row">
            <div className="timeline-playhead-chip">
              <span>STAGGER TRACK</span>
            </div>
            <div className="timeline-stagger-bars">
              {timeline.tokenTimings.slice(0, 40).map((tk) => {
                const left = (tk.start / timeline.totalDuration) * 100;
                const widthPct = Math.max(1.5, ((tk.end - tk.start) / timeline.totalDuration) * 100);
                return (
                  <span
                    key={tk.index}
                    className="stagger-dot"
                    style={{ left: `${left}%`, width: `${widthPct}%` }}
                  />
                );
              })}
              <div
                className="timeline-playhead-line"
                style={{ left: `${playheadPct}%` }}
              />
            </div>
          </div>
        </div>
      )}

      <div className="transport-bar">
        <button
          type="button"
          className="transport-play-btn"
          onClick={onTogglePlay}
          title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <Pause size={14} /> : <Play size={14} style={{ marginLeft: 1 }} />}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onRestart}
          title="Restart from 0.0s (R)"
          aria-label="Restart"
        >
          <RotateCcw size={14} />
        </button>

        <button
          type="button"
          className={`icon-btn${looping ? ' active' : ''}`}
          onClick={onToggleLoop}
          title={looping ? 'Loop playback enabled' : 'Loop playback disabled'}
          aria-label="Toggle loop"
        >
          <Repeat size={14} />
        </button>

        <div className="scrubber-wrap">
          <input
            id="timeline-scrubber"
            name="timelineScrubber"
            type="range"
            className="scrubber-range"
            min={0}
            max={timeline.totalDuration}
            step={0.01}
            value={Math.min(currentTime, timeline.totalDuration)}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Timeline scrubber"
          />
        </div>

        <div className="transport-readout">
          {currentTime.toFixed(1)}s / {timeline.totalDuration.toFixed(1)}s · {totalFrames}f
        </div>
      </div>
    </main>
  );
}

