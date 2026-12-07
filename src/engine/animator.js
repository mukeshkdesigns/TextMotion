import { ASPECT_RATIOS, ANIMATION_PRESETS } from './presets.js';
import { resolveFontMeta, resolveSupportedWeight } from './fonts.js';

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Easing functions
export function easeLinear(t) {
  return clamp(t, 0, 1);
}

export function easeSmooth(t) {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInSmooth(t) {
  const x = clamp(t, 0, 1);
  return x * x * x;
}

export function easeSnappy(t) {
  const x = clamp(t, 0, 1);
  if (x === 0 || x === 1) return x;
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function easeSnappySoft(t) {
  const x = clamp(t, 0, 1);
  if (x === 0 || x === 1) return x;
  const c1 = 1.25;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function easeOutBounce(t) {
  let x = clamp(t, 0, 1);
  const n1 = 7.5625;
  const d1 = 2.75;
  if (x < 1 / d1) {
    return n1 * x * x;
  } else if (x < 2 / d1) {
    x -= 1.5 / d1;
    return n1 * x * x + 0.75;
  } else if (x < 2.5 / d1) {
    x -= 2.25 / d1;
    return n1 * x * x + 0.9375;
  } else {
    x -= 2.625 / d1;
    return n1 * x * x + 0.984375;
  }
}

export function easeOutElastic(t) {
  const x = clamp(t, 0, 1);
  if (x === 0 || x === 1) return x;
  const c4 = (2 * Math.PI) / 3;
  return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1;
}

export function easeInOutSmooth(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function applyEasing(t, easingMode) {
  if (easingMode === 'linear') return easeLinear(t);
  if (easingMode === 'snappy') return easeSnappySoft(t);
  if (easingMode === 'easeInOut') return easeInOutSmooth(t);
  return easeSmooth(t);
}

let _measureCanvas = null;
function getMeasureCtx() {
  if (!_measureCanvas) {
    _measureCanvas = document.createElement('canvas');
    _measureCanvas.width = 16;
    _measureCanvas.height = 16;
  }
  return _measureCanvas.getContext('2d');
}

export function getEffectiveUnitMode(state, customFonts = []) {
  const preset = ANIMATION_PRESETS.find((p) => p.id === state.styleId) || ANIMATION_PRESETS[0];
  const fontMeta = resolveFontMeta(state.fontId, customFonts);
  if (preset.id === 'typewriter') return 'letter';
  if (preset.unitMode === 'word' || fontMeta.isJoinedScript) return 'word';
  return 'letter';
}

export function getNormalizedLines(state) {
  const raw = (state.text || 'Text in motion.').replace(/\r\n/g, '\n');
  const lines = raw.split('\n').slice(0, 5).map((l) => l.slice(0, 60));
  const nonEmpty = lines.some((l) => l.trim().length > 0);
  const finalLines = nonEmpty ? lines : ['Text in motion.'];
  return state.uppercase ? finalLines.map((l) => l.toUpperCase()) : finalLines;
}

export function computeCanvasDimensions(state, customFonts = []) {
  const ratio = ASPECT_RATIOS.find((r) => r.id === state.aspectRatio) || ASPECT_RATIOS[0];
  if (ratio.id !== 'fit') {
    return { width: ratio.width, height: ratio.height };
  }

  // Fit-to-text computation
  const ctx = getMeasureCtx();
  const fontMeta = resolveFontMeta(state.fontId, customFonts);
  const weight = resolveSupportedWeight(fontMeta, state.fontWeight);
  const baseSize = Math.round(130 * (clamp(state.textSizePct, 25, 200) / 100));
  const lines = getNormalizedLines(state);
  const letterSpacingPx = (state.letterSpacingPct / 100) * baseSize;
  const lineHeightPx = baseSize * (state.lineHeightPct / 100);

  ctx.font = `${weight} ${baseSize}px ${fontMeta.family}`;
  let maxLineW = 240;
  for (const line of lines) {
    const chars = Array.from(line);
    let w = 0;
    for (let i = 0; i < chars.length; i++) {
      w += ctx.measureText(chars[i]).width;
      if (i < chars.length - 1) w += letterSpacingPx;
    }
    maxLineW = Math.max(maxLineW, w);
  }

  const padX = Math.round(baseSize * 1.15);
  const padY = Math.round(baseSize * 0.95);
  const totalH = lines.length * lineHeightPx + padY * 2;
  const totalW = maxLineW + padX * 2;

  return {
    width: Math.max(360, Math.min(1920, Math.round(totalW / 2) * 2)),
    height: Math.max(200, Math.min(1920, Math.round(totalH / 2) * 2)),
  };
}

export function computeLayout(state, width, height, customFonts = []) {
  const ctx = getMeasureCtx();
  const fontMeta = resolveFontMeta(state.fontId, customFonts);
  const weight = resolveSupportedWeight(fontMeta, state.fontWeight);
  const lines = getNormalizedLines(state);
  const unitMode = getEffectiveUnitMode(state, customFonts);

  // Base font size scales gracefully with canvas short side
  const shortSide = Math.min(width, height);
  const baseFontScale = state.aspectRatio === 'fit'
    ? 130
    : clamp(shortSide * 0.135, 48, 175);

  let fontSize = baseFontScale * (clamp(state.textSizePct, 25, 200) / 100);
  const letterSpacingFactor = state.letterSpacingPct / 100;

  // Auto-fit if text overflows horizontally in fixed ratios
  const maxSafeWidth = width * 0.86;
  ctx.font = `${weight} ${fontSize}px ${fontMeta.family}`;
  let widest = 0;
  for (const line of lines) {
    const chars = Array.from(line);
    let w = 0;
    for (let i = 0; i < chars.length; i++) {
      w += ctx.measureText(chars[i]).width;
      if (i < chars.length - 1) w += fontSize * letterSpacingFactor;
    }
    widest = Math.max(widest, w);
  }
  if (state.aspectRatio !== 'fit' && widest > maxSafeWidth && widest > 0) {
    fontSize = fontSize * (maxSafeWidth / widest);
  }

  ctx.font = `${weight} ${fontSize}px ${fontMeta.family}`;
  const letterSpacingPx = fontSize * letterSpacingFactor;
  const lineHeightPx = fontSize * (state.lineHeightPct / 100);
  const totalTextHeight = lines.length * lineHeightPx;

  // Measure each line width first
  const measuredLines = lines.map((line) => {
    const chars = Array.from(line);
    let w = 0;
    for (let i = 0; i < chars.length; i++) {
      w += ctx.measureText(chars[i]).width;
      if (i < chars.length - 1) w += letterSpacingPx;
    }
    return { text: line, width: w };
  });
  const blockWidth = Math.max(...measuredLines.map((l) => l.width), 10);

  // Anchor calculation (3x3 grid)
  const padX = width * 0.08;
  const padY = height * 0.1;
  const anchor = state.anchor || 'center';

  let blockLeft = (width - blockWidth) / 2;
  if (anchor.includes('left')) blockLeft = padX;
  else if (anchor.includes('right')) blockLeft = width - padX - blockWidth;

  let blockTop = (height - totalTextHeight) / 2;
  if (anchor.includes('top')) blockTop = padY;
  else if (anchor.includes('bottom')) blockTop = height - padY - totalTextHeight;

  blockLeft += (state.offsetX || 0) * width;
  blockTop += (state.offsetY || 0) * height;

  // Tokenize each line into animated units (letters or words)
  const units = [];
  const lineLayouts = [];
  let unitIndex = 0;

  measuredLines.forEach((ml, lineIdx) => {
    let lineStartX = blockLeft;
    if (state.align === 'center') {
      lineStartX = blockLeft + (blockWidth - ml.width) / 2;
    } else if (state.align === 'right') {
      lineStartX = blockLeft + (blockWidth - ml.width);
    }

    const lineCenterY = blockTop + lineIdx * lineHeightPx + lineHeightPx / 2;
    const baselineY = lineCenterY + fontSize * 0.34;
    lineLayouts.push({
      lineIdx,
      startX: lineStartX,
      width: ml.width,
      centerY: lineCenterY,
      baselineY,
      height: lineHeightPx,
    });

    if (unitMode === 'word') {
      // Split preserving spaces as advances
      const parts = ml.text.split(/(\s+)/);
      let cursorX = lineStartX;
      for (const part of parts) {
        if (!part) continue;
        const partChars = Array.from(part);
        let partWidth = 0;
        for (let i = 0; i < partChars.length; i++) {
          partWidth += ctx.measureText(partChars[i]).width;
          if (i < partChars.length - 1) partWidth += letterSpacingPx;
        }
        if (part.trim().length > 0) {
          units.push({
            index: unitIndex++,
            lineIdx,
            text: part,
            x: cursorX,
            centerX: cursorX + partWidth / 2,
            centerY: lineCenterY,
            baselineY,
            width: partWidth,
            isSpace: false,
          });
        }
        cursorX += partWidth + letterSpacingPx;
      }
    } else {
      const chars = Array.from(ml.text);
      let cursorX = lineStartX;
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const cw = ctx.measureText(ch).width;
        if (ch !== ' ') {
          units.push({
            index: unitIndex++,
            lineIdx,
            text: ch,
            x: cursorX,
            centerX: cursorX + cw / 2,
            centerY: lineCenterY,
            baselineY,
            width: cw,
            isSpace: false,
          });
        }
        cursorX += cw + (i < chars.length - 1 ? letterSpacingPx : 0);
      }
    }
  });

  return {
    fontMeta,
    weight,
    fontSize,
    letterSpacingPx,
    lineHeightPx,
    blockLeft,
    blockTop,
    blockWidth,
    totalTextHeight,
    lineLayouts,
    units,
    unitMode,
  };
}

export function computeTimeline(state, units) {
  const speed = clamp(state.speed || 1, 0.25, 3);
  const count = Math.max(1, units.length);
  const staggerSec = (clamp(state.delayMs ?? 45, 0, 500) / 1000) / speed;
  const styleId = state.styleId;

  let baseUnitDur = 0.42 / speed;
  if (styleId === 'typewriter') baseUnitDur = 0.04 / speed;
  else if (styleId === 'bounce') baseUnitDur = 0.62 / speed;
  else if (styleId === 'elasticScale') baseUnitDur = 0.65 / speed;
  else if (styleId === 'wave') baseUnitDur = 0.36 / speed;
  else if (styleId === 'trackIn') baseUnitDur = 0.52 / speed;
  else if (styleId === 'swing') baseUnitDur = 0.62 / speed;
  else if (styleId === 'scramble') baseUnitDur = 0.34 / speed;
  else if (styleId === 'zoomOut') baseUnitDur = 0.48 / speed;

  const inDuration =
    styleId === 'wave'
      ? Math.max(0.35 / speed, (count - 1) * Math.min(staggerSec, 0.06) + 0.35 / speed)
      : (count - 1) * staggerSec + baseUnitDur;

  const holdDuration = clamp(state.holdSec ?? 1.2, 0, 8);
  const outDuration = state.animateOut
    ? styleId === 'typewriter'
      ? Math.min(0.9 / speed, Math.max(0.32 / speed, count * (0.032 / speed)))
      : 0.45 / speed
    : 0;

  const totalDuration = Math.max(0.4, inDuration + holdDuration + outDuration);

  const tokenTimings = units.map((_, idx) => {
    const start = idx * staggerSec;
    return {
      index: idx,
      start,
      end: start + baseUnitDur,
    };
  });

  return {
    inDuration,
    holdDuration,
    outDuration,
    totalDuration,
    baseUnitDur,
    staggerSec,
    tokenTimings,
  };
}

function drawBackground(ctx, width, height, state) {
  if (state.bgType === 'transparent') {
    return;
  }
  if (state.bgType === 'gradient') {
    const angleRad = ((state.bgGradAngle ?? 135) - 90) * (Math.PI / 180);
    const dx = Math.cos(angleRad) * (width / 2);
    const dy = Math.sin(angleRad) * (height / 2);
    const grad = ctx.createLinearGradient(
      width / 2 - dx,
      height / 2 - dy,
      width / 2 + dx,
      height / 2 + dy
    );
    grad.addColorStop(0, state.bgGradFrom || '#1e1b4b');
    grad.addColorStop(1, state.bgGradTo || '#be185d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    return;
  }
  ctx.fillStyle = state.bgColor || '#121214';
  ctx.fillRect(0, 0, width, height);
}

function createTextFill(ctx, layout, state) {
  if (!state.textGradientEnabled) {
    return state.textColor || '#FFFFFF';
  }
  const grad = ctx.createLinearGradient(
    layout.blockLeft,
    layout.blockTop,
    layout.blockLeft + layout.blockWidth,
    layout.blockTop + layout.totalTextHeight
  );
  grad.addColorStop(0, state.textColor || '#FFFFFF');
  grad.addColorStop(1, state.textColor2 || '#60A5FA');
  return grad;
}

// Local-space gradient for units rendered after ctx.translate(unit.centerX + dx, unit.centerY + dy)
function createUnitTextFill(ctx, layout, unit, state) {
  if (!state.textGradientEnabled) {
    return state.textColor || '#FFFFFF';
  }
  const x0 = layout.blockLeft - unit.centerX;
  const y0 = layout.blockTop - unit.centerY;
  const x1 = x0 + Math.max(1, layout.blockWidth);
  const y1 = y0 + Math.max(1, layout.totalTextHeight);
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, state.textColor || '#FFFFFF');
  grad.addColorStop(1, state.textColor2 || '#60A5FA');
  return grad;
}

function drawUnitText(ctx, unit, letterSpacingPx, overrideText) {
  const txt = overrideText ?? unit.text;
  const startX = -unit.width / 2;
  const y = unit.baselineY - unit.centerY;
  if (!letterSpacingPx || txt.length <= 1) {
    ctx.fillText(txt, startX, y);
    return;
  }
  const chars = Array.from(txt);
  let cx = startX;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cx, y);
    cx += ctx.measureText(chars[i]).width + letterSpacingPx;
  }
}

const SCRAMBLE_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#%&*';

export function renderFrameToCanvas(ctx, width, height, state, timeSec, customFonts = []) {
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  drawBackground(ctx, width, height, state);

  const layout = computeLayout(state, width, height, customFonts);
  const timeline = computeTimeline(state, layout.units);
  const t = clamp(timeSec, 0, timeline.totalDuration);

  const { inDuration, holdDuration, outDuration, totalDuration, tokenTimings } = timeline;
  const outStart = inDuration + holdDuration;
  const inOutPhase = state.animateOut && t > outStart;
  const outProgress = inOutPhase && outDuration > 0 ? clamp((t - outStart) / outDuration, 0, 1) : 0;

  ctx.font = `${layout.weight} ${layout.fontSize}px ${layout.fontMeta.family}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  const fillStyle = createTextFill(ctx, layout, state);
  const styleId = state.styleId;

  // Special handling for Typewriter cursor & reveal
  if (styleId === 'typewriter') {
    const count = layout.units.length;
    let visibleCount = 0;
    if (t <= inDuration) {
      visibleCount = layout.units.filter((_, i) => t >= tokenTimings[i].start).length;
    } else if (!inOutPhase) {
      visibleCount = count;
    } else {
      visibleCount = Math.max(0, Math.round(count * (1 - easeSmooth(outProgress))));
    }

    if (glowStrength > 0.02) {
      ctx.shadowColor = state.textColor2 || state.textColor || '#60A5FA';
      ctx.shadowBlur = layout.fontSize * 0.38 * glowStrength;
      ctx.shadowOffsetY = 0;
    } else if (state.textShadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
      ctx.shadowBlur = layout.fontSize * 0.16;
      ctx.shadowOffsetY = layout.fontSize * 0.05;
    }

    ctx.fillStyle = fillStyle;
    for (let i = 0; i < visibleCount; i++) {
      const u = layout.units[i];
      ctx.fillText(u.text, u.x, u.baselineY);
    }

    // Blinking cursor
    const blinkOn = Math.floor(t * 2.4) % 2 === 0 || t < inDuration;
    if (blinkOn && !(inOutPhase && visibleCount === 0)) {
      const lastUnit = visibleCount > 0 ? layout.units[visibleCount - 1] : null;
      const firstLine = layout.lineLayouts[0];
      const cursorX = lastUnit ? lastUnit.x + lastUnit.width + Math.max(3, layout.fontSize * 0.05) : firstLine.startX;
      const cursorTop = lastUnit
        ? lastUnit.centerY - layout.fontSize * 0.45
        : firstLine.centerY - layout.fontSize * 0.45;
      const cursorW = Math.max(3, layout.fontSize * 0.075);
      const cursorH = layout.fontSize * 0.92;
      ctx.fillRect(cursorX, cursorTop, cursorW, cursorH);
    }

    ctx.restore();
    return { layout, timeline };
  }

  // Global exit opacity/scale fallback for styles
  const count = layout.units.length;
  const blockCenterX = layout.blockLeft + layout.blockWidth / 2;

  for (let i = 0; i < count; i++) {
    const unit = layout.units[i];
    const timing = tokenTimings[i];
    const rawIn = clamp((t - timing.start) / Math.max(0.01, timing.end - timing.start), 0, 1);

    // Reverse stagger or unified out
    let rawOut = 0;
    if (inOutPhase && outDuration > 0) {
      const unitOutDelay = (i / Math.max(1, count)) * 0.32;
      rawOut = clamp((outProgress - unitOutDelay) / (1 - 0.32), 0, 1);
    }

    let dx = 0;
    let dy = 0;
    let sx = 1;
    let sy = 1;
    let rotDeg = 0;
    let alpha = 1;
    let blurPx = 0;
    let glowStrength = 0;
    let overrideText = null;
    let clipLineMask = false;
    let clipSplitMask = 1;

    if (styleId === 'pop') {
      const p = state.easing === 'snappy' ? easeSnappy(rawIn) : applyEasing(rawIn, state.easing);
      sx = p;
      sy = p;
      alpha = clamp(rawIn * 2.4, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        sx *= 1 - eo * 0.6;
        sy *= 1 - eo * 0.6;
        alpha *= 1 - eo;
      }
    } else if (styleId === 'slideUp') {
      clipLineMask = true;
      const p = applyEasing(rawIn, state.easing);
      dy = (1 - p) * layout.lineHeightPx * 0.95;
      alpha = clamp(rawIn * 2.2, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        dy -= eo * layout.lineHeightPx * 0.9;
        alpha *= 1 - eo;
      }
    } else if (styleId === 'wave') {
      const enterP = easeSmooth(clamp(t / Math.max(0.25, inDuration), 0, 1));
      const exitFade = inOutPhase ? 1 - easeInSmooth(outProgress) : 1;
      const phase = t * (state.speed || 1) * 5.2 - i * (0.45 + (state.delayMs / 300) * 0.6);
      const amp = layout.fontSize * 0.19 * enterP * exitFade;
      dy = Math.sin(phase) * amp;
      rotDeg = Math.cos(phase) * 3.5 * enterP * exitFade;
      alpha = enterP * exitFade;
    } else if (styleId === 'trackIn') {
      const p = applyEasing(rawIn, state.easing);
      const distFromCenter = unit.centerX - blockCenterX;
      dx = distFromCenter * (1 - p) * 0.65;
      alpha = clamp(p, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        dx += distFromCenter * eo * 0.55;
        alpha *= 1 - eo;
      }
    } else if (styleId === 'wordByWord') {
      const p = applyEasing(rawIn, state.easing);
      dy = (1 - p) * layout.fontSize * 0.36;
      const sc = lerp(0.86, 1, p);
      sx = sc;
      sy = sc;
      alpha = clamp(rawIn * 2.2, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        dy -= eo * layout.fontSize * 0.25;
        alpha *= 1 - eo;
      }
    } else if (styleId === 'bounce') {
      const p = easeOutBounce(rawIn);
      dy = -(1 - p) * layout.fontSize * 1.15;
      alpha = clamp(rawIn * 3, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        dy += eo * layout.fontSize * 0.65;
        alpha *= 1 - eo;
      }
    } else if (styleId === 'rotateIn') {
      const p = applyEasing(rawIn, state.easing);
      rotDeg = lerp(-26, 0, p);
      dy = (1 - p) * layout.fontSize * 0.42;
      alpha = clamp(rawIn * 2, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        rotDeg += eo * 22;
        dy -= eo * layout.fontSize * 0.3;
        alpha *= 1 - eo;
      }
    } else if (styleId === 'blurReveal') {
      const p = applyEasing(rawIn, state.easing);
      blurPx = (1 - p) * (layout.fontSize * 0.16);
      dy = (1 - p) * layout.fontSize * 0.22;
      sx = lerp(1.08, 1, p);
      sy = sx;
      alpha = clamp(p, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        blurPx += eo * (layout.fontSize * 0.14);
        alpha *= 1 - eo;
      }
    } else if (styleId === 'glitch') {
      const activeIn = rawIn < 1 && rawIn > 0;
      const seed = Math.sin((t * 60 + i * 19.3) * 12.9898) * 43758.5453;
      const rand = seed - Math.floor(seed);
      alpha = rawIn > 0 ? 1 : 0;
      if (activeIn) {
        dx = (rand - 0.5) * layout.fontSize * 0.28 * (1 - rawIn);
        dy = ((rand * 7) % 1 - 0.5) * layout.fontSize * 0.14 * (1 - rawIn);
      }
      if (inOutPhase) {
        alpha *= 1 - easeInSmooth(rawOut);
        dx += (rand - 0.5) * layout.fontSize * 0.2 * rawOut;
      }
    } else if (styleId === 'splitReveal') {
      const p = applyEasing(rawIn, state.easing);
      clipSplitMask = p;
      sx = lerp(1.06, 1, p);
      alpha = clamp(rawIn * 3, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        clipSplitMask = 1 - eo;
        alpha *= 1 - eo;
      }
    } else if (styleId === 'elasticScale') {
      const p = easeOutElastic(rawIn);
      sx = lerp(0.55, 1, p);
      sy = lerp(1.45, 1, p);
      alpha = clamp(rawIn * 2.5, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        sx *= 1 - eo * 0.5;
        sy *= 1 + eo * 0.3;
        alpha *= 1 - eo;
      }
    } else if (styleId === 'fadeUp') {
      const p = applyEasing(rawIn, state.easing);
      dy = (1 - p) * layout.fontSize * 0.34;
      alpha = clamp(p, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        dy -= eo * layout.fontSize * 0.25;
        alpha *= 1 - eo;
      }
    } else if (styleId === 'zoomOut') {
      const p = applyEasing(rawIn, state.easing);
      const sc = lerp(1.85, 1, p);
      sx = sc;
      sy = sc;
      alpha = clamp(rawIn * 2.2, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        const esc = lerp(1, 0.72, eo);
        sx *= esc;
        sy *= esc;
        alpha *= 1 - eo;
      }
    } else if (styleId === 'flipIn') {
      const p = applyEasing(rawIn, state.easing);
      sy = clamp(p, 0.01, 1.15);
      rotDeg = lerp(-10, 0, p);
      alpha = clamp(rawIn * 2.5, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        sy *= Math.max(0.01, 1 - eo);
        alpha *= 1 - eo;
      }
    } else if (styleId === 'slideLeft') {
      const p = applyEasing(rawIn, state.easing);
      dx = (1 - p) * width * 0.14;
      alpha = clamp(rawIn * 2.4, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        dx -= eo * width * 0.12;
        alpha *= 1 - eo;
      }
    } else if (styleId === 'swing') {
      const decay = Math.pow(1 - rawIn, 1.6);
      rotDeg = Math.sin(rawIn * Math.PI * 3.5) * 28 * decay;
      dy = (1 - easeSmooth(rawIn)) * layout.fontSize * 0.25;
      alpha = clamp(rawIn * 3, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        rotDeg += eo * 18;
        alpha *= 1 - eo;
      }
    } else if (styleId === 'neonPulse') {
      const p = applyEasing(rawIn, state.easing);
      const sc = lerp(0.75, 1, p);
      sx = sc;
      sy = sc;
      alpha = clamp(rawIn * 2.5, 0, 1);
      glowStrength = Math.sin(clamp(rawIn, 0, 1) * Math.PI) * 1.15;
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        alpha *= 1 - eo;
        glowStrength *= 1 - eo;
      }
    } else if (styleId === 'scramble') {
      alpha = rawIn > 0 ? 1 : 0;
      if (rawIn > 0 && rawIn < 1) {
        const step = Math.floor(t * 24) + i * 7;
        overrideText = Array.from(unit.text)
          .map((ch, ci) =>
            ch === ' '
              ? ' '
              : SCRAMBLE_GLYPHS[(step + ci * 13) % SCRAMBLE_GLYPHS.length]
          )
          .join('');
      }
      if (inOutPhase) {
        alpha *= 1 - easeInSmooth(rawOut);
      }
    } else if (styleId === 'dropStagger') {
      const p = applyEasing(rawIn, state.easing);
      dy = -(1 - p) * layout.fontSize * 0.95;
      rotDeg = lerp(8, 0, p);
      alpha = clamp(rawIn * 2.4, 0, 1);
      if (inOutPhase) {
        const eo = easeInSmooth(rawOut);
        dy += eo * layout.fontSize * 0.6;
        alpha *= 1 - eo;
      }
    }

    if (alpha <= 0.005 || Math.abs(sx) <= 0.002 || Math.abs(sy) <= 0.002) {
      continue;
    }

    ctx.save();

    if (clipLineMask) {
      const lineBox = layout.lineLayouts[unit.lineIdx];
      ctx.beginPath();
      ctx.rect(
        0,
        lineBox.centerY - layout.lineHeightPx * 0.58,
        width,
        layout.lineHeightPx * 1.16
      );
      ctx.clip();
    } else if (styleId === 'splitReveal' && clipSplitMask < 0.999) {
      const halfW = (unit.width * 0.65) * clipSplitMask;
      ctx.beginPath();
      ctx.rect(
        unit.centerX - halfW,
        unit.centerY - layout.lineHeightPx * 0.7,
        halfW * 2,
        layout.lineHeightPx * 1.4
      );
      ctx.clip();
    }

    ctx.globalAlpha = clamp(alpha, 0, 1);
    if (blurPx > 0.3 && typeof ctx.filter === 'string') {
      ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
    }
    if (glowStrength > 0.02) {
      ctx.shadowColor = state.textColor2 || state.textColor || '#60A5FA';
      ctx.shadowBlur = layout.fontSize * 0.38 * glowStrength;
      ctx.shadowOffsetY = 0;
    } else if (state.textShadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
      ctx.shadowBlur = layout.fontSize * 0.16;
      ctx.shadowOffsetY = layout.fontSize * 0.05;
    }

    // Glitch chromatic aberration ghosts during entrance
    if (styleId === 'glitch' && rawIn > 0 && rawIn < 0.92) {
      const splitOffset = layout.fontSize * 0.06 * (1 - rawIn);
      ctx.save();
      ctx.translate(unit.centerX + dx - splitOffset, unit.centerY + dy);
      ctx.fillStyle = 'rgba(255, 45, 85, 0.75)';
      drawUnitText(ctx, unit, layout.letterSpacingPx);
      ctx.restore();

      ctx.save();
      ctx.translate(unit.centerX + dx + splitOffset, unit.centerY + dy);
      ctx.fillStyle = 'rgba(0, 212, 255, 0.75)';
      drawUnitText(ctx, unit, layout.letterSpacingPx);
      ctx.restore();
    }

    ctx.translate(unit.centerX + dx, unit.centerY + dy);
    if (rotDeg !== 0) ctx.rotate((rotDeg * Math.PI) / 180);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);

    ctx.fillStyle = createUnitTextFill(ctx, layout, unit, state);
    drawUnitText(ctx, unit, layout.letterSpacingPx, overrideText);

    ctx.restore();
  }

  ctx.restore();
  return { layout, timeline, totalDuration };
}
