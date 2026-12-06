import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { Muxer as Mp4Muxer, ArrayBufferTarget as Mp4Target } from 'mp4-muxer';
import { Muxer as WebmMuxer, ArrayBufferTarget as WebmTarget } from 'webm-muxer';
import {
  computeCanvasDimensions,
  computeLayout,
  computeTimeline,
  renderFrameToCanvas,
} from './animator.js';
import { ensureFontFaceLoaded } from './fonts.js';

export function computeExportDimensions(state, maxSideSetting, customFonts = [], capMax = null) {
  const base = computeCanvasDimensions(state, customFonts);
  let targetMax = maxSideSetting === 'full' ? Math.max(base.width, base.height) : Number(maxSideSetting);
  if (capMax && targetMax > capMax) {
    targetMax = capMax;
  }
  const currentMax = Math.max(base.width, base.height);
  const scale = currentMax > targetMax ? targetMax / currentMax : 1;
  // Ensure even pixel dimensions for H.264/VP9 encoders
  const width = Math.max(2, Math.round((base.width * scale) / 2) * 2);
  const height = Math.max(2, Math.round((base.height * scale) / 2) * 2);
  return { width, height };
}

function nextYield() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

export async function exportGifBlob(state, customFonts = [], { maxSide = 800, onProgress, signal } = {}) {
  await ensureFontFaceLoaded(state.fontId, state.fontWeight, customFonts);
  const { width, height } = computeExportDimensions(state, maxSide, customFonts, 800);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const layout = computeLayout(state, width, height, customFonts);
  const timeline = computeTimeline(state, layout.units);
  const fps = Math.min(30, state.fps || 30); // GIF max 30fps for reliable playback
  const totalFrames = Math.max(2, Math.round(timeline.totalDuration * fps));
  const delayMs = Math.round(1000 / fps);
  const isTransparent = state.bgType === 'transparent';

  const gif = GIFEncoder();

  for (let f = 0; f < totalFrames; f++) {
    if (signal?.aborted) throw new Error('Export cancelled');
    const t = (f / totalFrames) * timeline.totalDuration;
    renderFrameToCanvas(ctx, width, height, state, t, customFonts);
    const { data } = ctx.getImageData(0, 0, width, height);

    if (isTransparent) {
      // Reserve index 0 for transparency
      const palette = quantize(data, 255, { format: 'rgba4444' });
      const fullPalette = [[0, 0, 0, 0], ...palette];
      const index = new Uint8Array(width * height);
      const mapped = applyPalette(data, palette, 'rgba4444');
      for (let i = 0; i < width * height; i++) {
        const a = data[i * 4 + 3];
        index[i] = a < 90 ? 0 : mapped[i] + 1;
      }
      gif.writeFrame(index, width, height, {
        palette: fullPalette,
        delay: delayMs,
        transparent: true,
        transparentIndex: 0,
        dispose: 2,
      });
    } else {
      const palette = quantize(data, 256);
      const index = applyPalette(data, palette);
      gif.writeFrame(index, width, height, {
        palette,
        delay: delayMs,
      });
    }

    if (onProgress) {
      onProgress(Math.round(((f + 1) / totalFrames) * 100), `Rendering frame ${f + 1} / ${totalFrames}`);
    }
    if (f % 4 === 0) await nextYield();
  }

  gif.finish();
  return new Blob([gif.bytes()], { type: 'image/gif' });
}

async function renderVideoWithMediaRecorder({
  state,
  customFonts,
  width,
  height,
  loops,
  mimeType,
  forceOpaqueWhite,
  onProgress,
  signal,
}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const renderState = forceOpaqueWhite && state.bgType === 'transparent'
    ? { ...state, bgType: 'solid', bgColor: '#FFFFFF' }
    : state;

  const layout = computeLayout(renderState, width, height, customFonts);
  const timeline = computeTimeline(renderState, layout.units);
  const fps = renderState.fps || 30;
  const loopFrames = Math.max(2, Math.round(timeline.totalDuration * fps));
  const totalFrames = loopFrames * loops;
  const frameMs = 1000 / fps;

  const stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0];
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 8_000_000,
  });

  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopped = new Promise((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  recorder.start();

  for (let f = 0; f < totalFrames; f++) {
    if (signal?.aborted) {
      recorder.stop();
      throw new Error('Export cancelled');
    }
    const loopFrame = f % loopFrames;
    const t = (loopFrame / loopFrames) * timeline.totalDuration;
    renderFrameToCanvas(ctx, width, height, renderState, t, customFonts);
    if (typeof track.requestFrame === 'function') {
      track.requestFrame();
    }
    if (onProgress) {
      onProgress(Math.round(((f + 1) / totalFrames) * 100), `Capturing frame ${f + 1} / ${totalFrames}`);
    }
    await new Promise((r) => setTimeout(r, frameMs));
  }

  recorder.stop();
  return await stopped;
}

export async function exportMp4Blob(state, customFonts = [], { maxSide = 'full', loops = 1, onProgress, signal } = {}) {
  await ensureFontFaceLoaded(state.fontId, state.fontWeight, customFonts);
  const { width, height } = computeExportDimensions(state, maxSide, customFonts);

  // MP4 cannot store transparency — composite onto white when transparent
  const renderState =
    state.bgType === 'transparent'
      ? { ...state, bgType: 'solid', bgColor: '#FFFFFF' }
      : state;

  if (typeof VideoEncoder === 'undefined') {
    const fallbackMime = MediaRecorder.isTypeSupported('video/mp4')
      ? 'video/mp4'
      : 'video/webm;codecs=vp9';
    return renderVideoWithMediaRecorder({
      state: renderState,
      customFonts,
      width,
      height,
      loops,
      mimeType: fallbackMime,
      forceOpaqueWhite: true,
      onProgress,
      signal,
    });
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const layout = computeLayout(renderState, width, height, customFonts);
  const timeline = computeTimeline(renderState, layout.units);
  const fps = renderState.fps || 30;
  const loopFrames = Math.max(2, Math.round(timeline.totalDuration * fps));
  const totalFrames = loopFrames * loops;
  const frameDurationUs = Math.round(1_000_000 / fps);

  const muxer = new Mp4Muxer({
    target: new Mp4Target(),
    video: {
      codec: 'avc',
      width,
      height,
    },
    fastStart: 'in-memory',
  });

  let encoderError = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encoderError = err;
    },
  });

  const candidates = ['avc1.4d002a', 'avc1.420028', 'avc1.42E01E'];
  let selectedCodec = candidates[0];
  for (const c of candidates) {
    const support = await VideoEncoder.isConfigSupported({
      codec: c,
      width,
      height,
      bitrate: 8_000_000,
      framerate: fps,
    });
    if (support.supported) {
      selectedCodec = c;
      break;
    }
  }

  encoder.configure({
    codec: selectedCodec,
    width,
    height,
    bitrate: 8_000_000,
    framerate: fps,
  });

  for (let f = 0; f < totalFrames; f++) {
    if (signal?.aborted) throw new Error('Export cancelled');
    if (encoderError) throw encoderError;

    const loopFrame = f % loopFrames;
    const t = (loopFrame / loopFrames) * timeline.totalDuration;
    renderFrameToCanvas(ctx, width, height, renderState, t, customFonts);

    const frame = new VideoFrame(canvas, {
      timestamp: f * frameDurationUs,
      duration: frameDurationUs,
    });
    encoder.encode(frame, { keyFrame: f % fps === 0 });
    frame.close();

    if (onProgress) {
      onProgress(Math.round(((f + 1) / totalFrames) * 95), `Encoding frame ${f + 1} / ${totalFrames}`);
    }
    if (f % 6 === 0) await nextYield();
  }

  await encoder.flush();
  muxer.finalize();
  if (onProgress) onProgress(100, 'Finalizing MP4...');
  return new Blob([muxer.target.buffer], { type: 'video/mp4' });
}

export async function exportWebmBlob(state, customFonts = [], { maxSide = 'full', loops = 1, onProgress, signal } = {}) {
  await ensureFontFaceLoaded(state.fontId, state.fontWeight, customFonts);
  const { width, height } = computeExportDimensions(state, maxSide, customFonts);

  // Transparent WebM preserves alpha channel via MediaRecorder VP9/VP8
  if (state.bgType === 'transparent' || typeof VideoEncoder === 'undefined') {
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
      ? 'video/webm;codecs=vp8'
      : 'video/webm';
    return renderVideoWithMediaRecorder({
      state,
      customFonts,
      width,
      height,
      loops,
      mimeType: mime,
      forceOpaqueWhite: false,
      onProgress,
      signal,
    });
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const layout = computeLayout(state, width, height, customFonts);
  const timeline = computeTimeline(state, layout.units);
  const fps = renderStateFps(state);
  const loopFrames = Math.max(2, Math.round(timeline.totalDuration * fps));
  const totalFrames = loopFrames * loops;
  const frameDurationUs = Math.round(1_000_000 / fps);

  const muxer = new WebmMuxer({
    target: new WebmTarget(),
    video: {
      codec: 'V_VP9',
      width,
      height,
      frameRate: fps,
    },
  });

  let encoderError = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encoderError = err;
    },
  });

  encoder.configure({
    codec: 'vp09.00.10.08',
    width,
    height,
    bitrate: 8_000_000,
    framerate: fps,
  });

  for (let f = 0; f < totalFrames; f++) {
    if (signal?.aborted) throw new Error('Export cancelled');
    if (encoderError) throw encoderError;

    const loopFrame = f % loopFrames;
    const t = (loopFrame / loopFrames) * timeline.totalDuration;
    renderFrameToCanvas(ctx, width, height, state, t, customFonts);

    const frame = new VideoFrame(canvas, {
      timestamp: f * frameDurationUs,
      duration: frameDurationUs,
    });
    encoder.encode(frame, { keyFrame: f % fps === 0 });
    frame.close();

    if (onProgress) {
      onProgress(Math.round(((f + 1) / totalFrames) * 95), `Encoding WebM frame ${f + 1} / ${totalFrames}`);
    }
    if (f % 6 === 0) await nextYield();
  }

  await encoder.flush();
  muxer.finalize();
  if (onProgress) onProgress(100, 'Finalizing WebM...');
  return new Blob([muxer.target.buffer], { type: 'video/webm' });
}

function renderStateFps(state) {
  return state.fps || 30;
}

