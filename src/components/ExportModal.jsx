import { useRef, useState } from 'react';
import { X, Download, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';
import {
  computeCanvasDimensions,
  computeLayout,
  computeTimeline,
} from '../engine/animator.js';
import {
  computeExportDimensions,
  exportGifBlob,
  exportMp4Blob,
  exportWebmBlob,
} from '../engine/videoExporter.js';
import { generateLottieJson, exportDotLottieBlob } from '../engine/lottieExporter.js';
import StudioSelect from './StudioSelect.jsx';

const FORMATS = [
  { id: 'gif', label: 'GIF' },
  { id: 'mp4', label: 'MP4' },
  { id: 'webm', label: 'WebM' },
  { id: 'json', label: 'JSON' },
  { id: 'lottie', label: '.lottie' },
];

const SIZES = [
  { id: 'full', label: 'Full size' },
  { id: '1080', label: '1080 px' },
  { id: '720', label: '720 px' },
  { id: '480', label: '480 px' },
];

const LOOPS = [1, 2, 3, 5];

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function slugifyName(name) {
  return (name || 'textmotion')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'textmotion';
}

export default function ExportModal({ state, customFonts, onChangeFps, onClose }) {
  const [format, setFormat] = useState('gif');
  const [maxSide, setMaxSide] = useState('full');
  const [loops, setLoops] = useState(1);

  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [doneMsg, setDoneMsg] = useState('');

  const abortRef = useRef(null);

  const baseDims = computeCanvasDimensions(state, customFonts);
  const layout = computeLayout(state, baseDims.width, baseDims.height, customFonts);
  const timeline = computeTimeline(state, layout.units);

  const isGif = format === 'gif';
  const isMp4 = format === 'mp4';
  const isWebm = format === 'webm';
  const isLottie = format === 'json' || format === 'lottie';

  const outDims = isLottie
    ? baseDims
    : computeExportDimensions(state, maxSide, customFonts, isGif ? 800 : null);

  const effectiveFps = isGif ? Math.min(30, state.fps || 30) : state.fps || 30;
  const effectiveLoops = isMp4 || isWebm ? loops : 1;
  const totalSec = timeline.totalDuration * effectiveLoops;
  const totalFrames = Math.max(2, Math.round(totalSec * effectiveFps));

  async function handleExport() {
    setErrorMsg('');
    setDoneMsg('');
    setProgress(0);
    setStatusText('Preparing export...');
    setIsExporting(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const baseName = slugifyName(state.projectName);

    try {
      if (format === 'gif') {
        const blob = await exportGifBlob(state, customFonts, {
          maxSide,
          signal: controller.signal,
          onProgress: (pct, msg) => {
            setProgress(pct);
            setStatusText(msg);
          },
        });
        triggerDownload(blob, `${baseName}.gif`);
        setDoneMsg(`Exported ${baseName}.gif (${(blob.size / 1024).toFixed(1)} KB)`);
      } else if (format === 'mp4') {
        const blob = await exportMp4Blob(state, customFonts, {
          maxSide,
          loops,
          signal: controller.signal,
          onProgress: (pct, msg) => {
            setProgress(pct);
            setStatusText(msg);
          },
        });
        const ext = blob.type.includes('webm') ? 'webm' : 'mp4';
        triggerDownload(blob, `${baseName}.${ext}`);
        setDoneMsg(`Exported ${baseName}.${ext} (${(blob.size / 1024).toFixed(1)} KB)`);
      } else if (format === 'webm') {
        const blob = await exportWebmBlob(state, customFonts, {
          maxSide,
          loops,
          signal: controller.signal,
          onProgress: (pct, msg) => {
            setProgress(pct);
            setStatusText(msg);
          },
        });
        triggerDownload(blob, `${baseName}.webm`);
        setDoneMsg(`Exported ${baseName}.webm (${(blob.size / 1024).toFixed(1)} KB)`);
      } else if (format === 'json') {
        setStatusText('Converting glyphs to vector paths...');
        const lottieJson = await generateLottieJson(state, customFonts);
        const jsonStr = JSON.stringify(lottieJson);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        setProgress(100);
        triggerDownload(blob, `${baseName}.json`);
        setDoneMsg(`Exported ${baseName}.json (${(blob.size / 1024).toFixed(1)} KB)`);
      } else if (format === 'lottie') {
        setStatusText('Packaging .lottie vector archive...');
        const lottieJson = await generateLottieJson(state, customFonts);
        const blob = await exportDotLottieBlob(lottieJson);
        setProgress(100);
        triggerDownload(blob, `${baseName}.lottie`);
        setDoneMsg(`Exported ${baseName}.lottie (${(blob.size / 1024).toFixed(1)} KB)`);
      }
    } catch (err) {
      if (err?.message !== 'Export cancelled') {
        setErrorMsg(err?.message || 'Export failed in this browser.');
      } else {
        setStatusText('Cancelled');
      }
    } finally {
      setIsExporting(false);
      abortRef.current = null;
    }
  }

  function handleCancelOrClose() {
    if (isExporting && abortRef.current) {
      abortRef.current.abort();
      return;
    }
    onClose();
  }

  const ctaLabel =
    format === 'gif'
      ? 'Make GIF'
      : format === 'mp4'
      ? 'Make MP4'
      : format === 'webm'
      ? 'Make WebM'
      : format === 'json'
      ? 'Download JSON'
      : 'Download .lottie';

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && !isExporting && onClose()}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="export-modal-title">
        <div className="modal-header">
          <h3 id="export-modal-title" className="modal-title">
            Export animation
          </h3>
          <button
            type="button"
            className="icon-btn"
            onClick={handleCancelOrClose}
            aria-label="Close export modal"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div>
            <div className="field-label-row">
              <span>Format</span>
            </div>
            <div className="segmented-control">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  disabled={isExporting}
                  className={`segmented-btn${format === f.id ? ' active' : ''}`}
                  onClick={() => {
                    setFormat(f.id);
                    setDoneMsg('');
                    setErrorMsg('');
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {!isLottie && (
            <div className={isMp4 || isWebm ? 'two-col-grid' : ''}>
              <div>
                <div className="field-label-row">
                  <span>Size (longest side)</span>
                </div>
                <StudioSelect
                  id="export-size-select"
                  ariaLabel="Export size"
                  value={maxSide}
                  disabled={isExporting}
                  options={SIZES.map((s) => ({
                    value: s.id,
                    label: s.label,
                  }))}
                  onChange={(val) => setMaxSide(val)}
                />
              </div>

              {(isMp4 || isWebm) && (
                <div>
                  <div className="field-label-row">
                    <span>Loops</span>
                  </div>
                  <div className="segmented-control">
                    {LOOPS.map((l) => (
                      <button
                        key={l}
                        type="button"
                        disabled={isExporting}
                        className={`segmented-btn${loops === l ? ' active' : ''}`}
                        onClick={() => setLoops(l)}
                      >
                        {l}×
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <div className="field-label-row">
              <span>Frame rate</span>
              {isGif && (state.fps || 30) > 30 && (
                <span className="field-value">Capped at 30 fps for GIF</span>
              )}
            </div>
            <div className="segmented-control">
              {[30, 60].map((fpsVal) => (
                <button
                  key={fpsVal}
                  type="button"
                  disabled={isExporting || (isGif && fpsVal > 30)}
                  className={`segmented-btn${effectiveFps === fpsVal ? ' active' : ''}`}
                  onClick={() => onChangeFps?.(fpsVal)}
                >
                  {fpsVal} fps
                </button>
              ))}
            </div>
          </div>

          <div className="summary-pill">
            <span>
              Output: <strong>{outDims.width} × {outDims.height} px</strong>
            </span>
            <span>
              {isLottie
                ? `Vector · ${effectiveFps} fps · ${timeline.totalDuration.toFixed(1)}s`
                : `${totalFrames} frames · ${effectiveFps} fps · ${totalSec.toFixed(1)}s`}
            </span>
          </div>

          {isGif && (
            <div className="contextual-banner">
              <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
                <Info size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  GIFs are capped at 800 px on the longest side and 30 fps.
                  {state.bgType === 'transparent' &&
                    ' Transparent GIFs have binary alpha edges — pick a solid or gradient background for ultra-smooth anti-aliasing.'}
                </div>
              </div>
            </div>
          )}

          {isMp4 && state.bgType === 'transparent' && (
            <div className="contextual-banner warning">
              <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
                <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  MP4 does not support transparency, so transparent backgrounds export on solid white. Choose WebM, GIF, or Lottie for alpha transparency.
                </div>
              </div>
            </div>
          )}

          {isWebm && state.bgType === 'transparent' && (
            <div className="contextual-banner">
              <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
                <Info size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  Transparent WebM plays with alpha in Chrome, Edge, and Firefox. Safari displays transparent WebM on black — use GIF or Lottie for Safari.
                </div>
              </div>
            </div>
          )}

          {isLottie && (
            <div className="contextual-banner">
              <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
                <Info size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  Exports pure vector shapes using <code>opentype.js</code> so every letter scales crisply with zero font dependencies in lottie-web, dotLottie, iOS, and Android.
                </div>
              </div>
            </div>
          )}

          {isExporting && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="field-label-row" style={{ marginBottom: 0 }}>
                <span>{statusText}</span>
                <span className="field-value">{progress}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {doneMsg && (
            <div className="summary-pill" style={{ borderColor: 'rgba(48, 209, 88, 0.35)', color: '#4ade80' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={15} />
                {doneMsg}
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="contextual-banner warning">
              {errorMsg}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="pill-btn-secondary"
            onClick={handleCancelOrClose}
          >
            {isExporting ? 'Cancel' : 'Close'}
          </button>
          <button
            type="button"
            className="export-pill-btn"
            disabled={isExporting}
            onClick={handleExport}
          >
            <Download size={14} />
            <span>{isExporting ? 'Exporting...' : ctaLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

