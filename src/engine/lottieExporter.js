import JSZip from 'jszip';
import {
  computeCanvasDimensions,
  computeLayout,
  computeTimeline,
  clamp,
} from './animator.js';
import { loadOpentypeFont } from './fonts.js';

function hexToLottieRgb(hex) {
  let clean = (hex || '#ffffff').replace('#', '').trim();
  if (clean.length === 3 || clean.length === 4) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const rgbHex = clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(rgbHex, 16);
  if (Number.isNaN(n)) return [1, 1, 1, 1];
  const alpha = clean.length >= 8 ? parseInt(clean.slice(6, 8), 16) / 255 : 1;
  return [
    ((n >> 16) & 255) / 255,
    ((n >> 8) & 255) / 255,
    (n & 255) / 255,
    Number.isNaN(alpha) ? 1 : alpha,
  ];
}

// Convert opentype.Path commands into Lottie shape contours centered around (originX, originY)
function pathToLottieShapes(otPath, originX, originY) {
  const shapes = [];
  let v = [];
  let inPts = [];
  let outPts = [];
  let curr = [0, 0];

  function flushContour(closed) {
    if (v.length === 0) return;
    // Remove duplicate closing point if opentype closed back onto start
    if (
      closed &&
      v.length > 1 &&
      Math.hypot(v[0][0] - v[v.length - 1][0], v[0][1] - v[v.length - 1][1]) < 0.01
    ) {
      inPts[0] = inPts[v.length - 1];
      v.pop();
      inPts.pop();
      outPts.pop();
    }
    shapes.push({
      ty: 'sh',
      ks: {
        a: 0,
        k: {
          i: inPts,
          o: outPts,
          v,
          c: closed,
        },
      },
    });
    v = [];
    inPts = [];
    outPts = [];
  }

  for (const cmd of otPath.commands) {
    if (cmd.type === 'M') {
      flushContour(false);
      const x = cmd.x - originX;
      const y = cmd.y - originY;
      v.push([x, y]);
      inPts.push([0, 0]);
      outPts.push([0, 0]);
      curr = [x, y];
    } else if (cmd.type === 'L') {
      const x = cmd.x - originX;
      const y = cmd.y - originY;
      v.push([x, y]);
      inPts.push([0, 0]);
      outPts.push([0, 0]);
      curr = [x, y];
    } else if (cmd.type === 'Q') {
      const qx = cmd.x1 - originX;
      const qy = cmd.y1 - originY;
      const x = cmd.x - originX;
      const y = cmd.y - originY;
      // Convert quadratic Bezier to cubic Bezier
      const c1x = curr[0] + (2 / 3) * (qx - curr[0]);
      const c1y = curr[1] + (2 / 3) * (qy - curr[1]);
      const c2x = x + (2 / 3) * (qx - x);
      const c2y = y + (2 / 3) * (qy - y);
      if (outPts.length > 0) {
        outPts[outPts.length - 1] = [c1x - curr[0], c1y - curr[1]];
      }
      v.push([x, y]);
      inPts.push([c2x - x, c2y - y]);
      outPts.push([0, 0]);
      curr = [x, y];
    } else if (cmd.type === 'C') {
      const c1x = cmd.x1 - originX;
      const c1y = cmd.y1 - originY;
      const c2x = cmd.x2 - originX;
      const c2y = cmd.y2 - originY;
      const x = cmd.x - originX;
      const y = cmd.y - originY;
      if (outPts.length > 0) {
        outPts[outPts.length - 1] = [c1x - curr[0], c1y - curr[1]];
      }
      v.push([x, y]);
      inPts.push([c2x - x, c2y - y]);
      outPts.push([0, 0]);
      curr = [x, y];
    } else if (cmd.type === 'Z') {
      flushContour(true);
    }
  }
  flushContour(false);
  return shapes;
}

function makeEasingHandle(easingMode) {
  if (easingMode === 'linear') {
    return { o: { x: 0.5, y: 0.5 }, i: { x: 0.5, y: 0.5 } };
  }
  if (easingMode === 'easeInOut') {
    return { o: { x: 0.42, y: 0.0 }, i: { x: 0.58, y: 1.0 } };
  }
  if (easingMode === 'snappy') {
    return { o: { x: 0.2, y: 1.0 }, i: { x: 0.25, y: 1.0 } };
  }
  return { o: { x: 0.33, y: 0.0 }, i: { x: 0.2, y: 1.0 } };
}

function buildAnimProperty(keyframes, isStatic, staticVal) {
  if (isStatic) {
    return { a: 0, k: staticVal };
  }
  return { a: 1, k: keyframes };
}

function buildKeyframe(t, s, easingMode, hold = false) {
  if (hold) {
    return { t, s, h: 1 };
  }
  const h = makeEasingHandle(easingMode);
  return { t, s, i: { x: [h.i.x], y: [h.i.y] }, o: { x: [h.o.x], y: [h.o.y] } };
}

function buildVecKeyframe(t, s, easingMode) {
  const h = makeEasingHandle(easingMode);
  return {
    t,
    s,
    i: { x: [h.i.x, h.i.x, h.i.x], y: [h.i.y, h.i.y, h.i.y] },
    o: { x: [h.o.x, h.o.x, h.o.x], y: [h.o.y, h.o.y, h.o.y] },
  };
}

export async function generateLottieJson(state, customFonts = []) {
  const { width, height } = computeCanvasDimensions(state, customFonts);
  const layout = computeLayout(state, width, height, customFonts);
  const timeline = computeTimeline(state, layout.units);
  const fps = state.fps || 30;
  const totalFrames = Math.max(12, Math.round(timeline.totalDuration * fps));

  const otFont = await loadOpentypeFont(state.fontId, state.fontWeight, customFonts);
  const fillColor = hexToLottieRgb(state.textColor);
  const fillColor2 = hexToLottieRgb(state.textColor2 || '#60A5FA');
  const ease = state.easing || 'snappy';
  const styleId = state.styleId;

  const layers = [];
  let layerIndex = 1;

  // Build vector path per unit using opentype.js
  const blockCenterX = layout.blockLeft + layout.blockWidth / 2;
  const outStartFrame = Math.round((timeline.inDuration + timeline.holdDuration) * fps);
  const outEndFrame = totalFrames;

  layout.units.forEach((unit, idx) => {
    const timing = timeline.tokenTimings[idx];
    const startF = Math.round(timing.start * fps);
    const endF = Math.max(startF + 2, Math.round(timing.end * fps));
    const unitOutStart = Math.min(
      outEndFrame - 2,
      outStartFrame + Math.round((idx / Math.max(1, layout.units.length)) * 0.32 * timeline.outDuration * fps)
    );

    // Measure exact opentype width so glyph aligns with unit.centerX
    const otWidth = otFont.getAdvanceWidth(unit.text, layout.fontSize, {
      kerning: true,
    });
    const pathStartX = unit.centerX - otWidth / 2;
    const otPath = otFont.getPath(unit.text, pathStartX, unit.baselineY, layout.fontSize, {
      kerning: true,
    });
    const glyphShapes = pathToLottieShapes(otPath, unit.centerX, unit.centerY);
    if (glyphShapes.length === 0) return;

    const posKeys = [];
    const scaleKeys = [];
    const rotKeys = [];
    const opKeys = [];

    const basePos = [unit.centerX, unit.centerY, 0];

    if (styleId === 'typewriter') {
      opKeys.push({ t: 0, s: [0], h: 1 });
      opKeys.push({ t: startF, s: [100], h: 1 });
      if (state.animateOut) {
        const typeOutF = Math.round(
          outStartFrame + (1 - idx / Math.max(1, layout.units.length)) * timeline.outDuration * fps
        );
        opKeys.push({ t: Math.max(startF + 1, typeOutF), s: [0], h: 1 });
      }
      opKeys.push({ t: totalFrames, s: [state.animateOut ? 0 : 100] });
    } else if (styleId === 'pop' || styleId === 'wordByWord' || styleId === 'elasticScale') {
      if (startF > 0) {
        scaleKeys.push(buildVecKeyframe(0, [0, 0, 100], ease));
        opKeys.push(buildKeyframe(0, [0], ease));
      }
      scaleKeys.push(buildVecKeyframe(startF, [0, 0, 100], ease));
      const peakF = Math.round(startF + (endF - startF) * 0.65);
      scaleKeys.push(buildVecKeyframe(peakF, [114, 114, 100], ease));
      scaleKeys.push(buildVecKeyframe(endF, [100, 100, 100], ease));

      opKeys.push(buildKeyframe(startF, [0], ease));
      opKeys.push(buildKeyframe(Math.min(endF, startF + 4), [100], ease));

      if (styleId === 'wordByWord') {
        posKeys.push(buildVecKeyframe(startF, [unit.centerX, unit.centerY + layout.fontSize * 0.35, 0], ease));
        posKeys.push(buildVecKeyframe(endF, basePos, ease));
      }

      if (state.animateOut) {
        scaleKeys.push(buildVecKeyframe(unitOutStart, [100, 100, 100], ease));
        scaleKeys.push(buildVecKeyframe(outEndFrame, [40, 40, 100], ease));
        opKeys.push(buildKeyframe(unitOutStart, [100], ease));
        opKeys.push(buildKeyframe(outEndFrame, [0], ease));
      }
    } else if (styleId === 'slideUp' || styleId === 'blurReveal' || styleId === 'splitReveal' || styleId === 'fadeUp' || styleId === 'dropStagger') {
      const startY =
        styleId === 'dropStagger'
          ? unit.centerY - layout.fontSize * 0.9
          : styleId === 'fadeUp'
          ? unit.centerY + layout.fontSize * 0.34
          : unit.centerY + layout.lineHeightPx * 0.85;
      if (startF > 0) {
        posKeys.push(buildVecKeyframe(0, [unit.centerX, startY, 0], ease));
        opKeys.push(buildKeyframe(0, [0], ease));
      }
      posKeys.push(buildVecKeyframe(startF, [unit.centerX, startY, 0], ease));
      posKeys.push(buildVecKeyframe(endF, basePos, ease));
      opKeys.push(buildKeyframe(startF, [0], ease));
      opKeys.push(buildKeyframe(Math.min(endF, startF + 5), [100], ease));

      if (state.animateOut) {
        posKeys.push(buildVecKeyframe(unitOutStart, basePos, ease));
        posKeys.push(buildVecKeyframe(outEndFrame, [unit.centerX, unit.centerY - layout.lineHeightPx * 0.7, 0], ease));
        opKeys.push(buildKeyframe(unitOutStart, [100], ease));
        opKeys.push(buildKeyframe(outEndFrame, [0], ease));
      }
    } else if (styleId === 'zoomOut') {
      if (startF > 0) {
        scaleKeys.push(buildVecKeyframe(0, [185, 185, 100], ease));
        opKeys.push(buildKeyframe(0, [0], ease));
      }
      scaleKeys.push(buildVecKeyframe(startF, [185, 185, 100], ease));
      scaleKeys.push(buildVecKeyframe(endF, [100, 100, 100], ease));
      opKeys.push(buildKeyframe(startF, [0], ease));
      opKeys.push(buildKeyframe(Math.min(endF, startF + 5), [100], ease));
      if (state.animateOut) {
        scaleKeys.push(buildVecKeyframe(unitOutStart, [100, 100, 100], ease));
        scaleKeys.push(buildVecKeyframe(outEndFrame, [72, 72, 100], ease));
        opKeys.push(buildKeyframe(unitOutStart, [100], ease));
        opKeys.push(buildKeyframe(outEndFrame, [0], ease));
      }
    } else if (styleId === 'flipIn') {
      if (startF > 0) {
        scaleKeys.push(buildVecKeyframe(0, [100, 0, 100], ease));
        opKeys.push(buildKeyframe(0, [0], ease));
      }
      scaleKeys.push(buildVecKeyframe(startF, [100, 0, 100], ease));
      scaleKeys.push(buildVecKeyframe(endF, [100, 100, 100], ease));
      opKeys.push(buildKeyframe(startF, [0], ease));
      opKeys.push(buildKeyframe(Math.min(endF, startF + 4), [100], ease));
      if (state.animateOut) {
        scaleKeys.push(buildVecKeyframe(unitOutStart, [100, 100, 100], ease));
        scaleKeys.push(buildVecKeyframe(outEndFrame, [100, 0, 100], ease));
        opKeys.push(buildKeyframe(unitOutStart, [100], ease));
        opKeys.push(buildKeyframe(outEndFrame, [0], ease));
      }
    } else if (styleId === 'slideLeft') {
      if (startF > 0) {
        posKeys.push(buildVecKeyframe(0, [unit.centerX + width * 0.14, unit.centerY, 0], ease));
        opKeys.push(buildKeyframe(0, [0], ease));
      }
      posKeys.push(buildVecKeyframe(startF, [unit.centerX + width * 0.14, unit.centerY, 0], ease));
      posKeys.push(buildVecKeyframe(endF, basePos, ease));
      opKeys.push(buildKeyframe(startF, [0], ease));
      opKeys.push(buildKeyframe(Math.min(endF, startF + 5), [100], ease));
      if (state.animateOut) {
        posKeys.push(buildVecKeyframe(unitOutStart, basePos, ease));
        posKeys.push(buildVecKeyframe(outEndFrame, [unit.centerX - width * 0.12, unit.centerY, 0], ease));
        opKeys.push(buildKeyframe(unitOutStart, [100], ease));
        opKeys.push(buildKeyframe(outEndFrame, [0], ease));
      }
    } else if (styleId === 'swing') {
      const m1 = Math.round(startF + (endF - startF) * 0.35);
      const m2 = Math.round(startF + (endF - startF) * 0.7);
      rotKeys.push(buildKeyframe(startF, [24], ease));
      rotKeys.push(buildKeyframe(m1, [-16], ease));
      rotKeys.push(buildKeyframe(m2, [8], ease));
      rotKeys.push(buildKeyframe(endF, [0], ease));
      opKeys.push(buildKeyframe(startF, [0], ease));
      opKeys.push(buildKeyframe(Math.min(endF, startF + 4), [100], ease));
      if (state.animateOut) {
        rotKeys.push(buildKeyframe(unitOutStart, [0], ease));
        rotKeys.push(buildKeyframe(outEndFrame, [18], ease));
        opKeys.push(buildKeyframe(unitOutStart, [100], ease));
        opKeys.push(buildKeyframe(outEndFrame, [0], ease));
      }
    } else if (styleId === 'neonPulse') {
      if (startF > 0) {
        scaleKeys.push(buildVecKeyframe(0, [75, 75, 100], ease));
        opKeys.push(buildKeyframe(0, [0], ease));
      }
      scaleKeys.push(buildVecKeyframe(startF, [75, 75, 100], ease));
      scaleKeys.push(buildVecKeyframe(endF, [100, 100, 100], ease));
      opKeys.push(buildKeyframe(startF, [0], ease));
      opKeys.push(buildKeyframe(Math.min(endF, startF + 4), [100], ease));
      if (state.animateOut) {
        opKeys.push(buildKeyframe(unitOutStart, [100], ease));
        opKeys.push(buildKeyframe(outEndFrame, [0], ease));
      }
    } else if (styleId === 'scramble') {
      opKeys.push({ t: 0, s: [0], h: 1 });
      opKeys.push({ t: startF, s: [100], h: 1 });
      if (state.animateOut) {
        opKeys.push(buildKeyframe(unitOutStart, [100], ease));
        opKeys.push(buildKeyframe(outEndFrame, [0], ease));
      }
    } else if (styleId === 'wave') {
      const waveCycles = Math.max(2, Math.round(timeline.totalDuration * (state.speed || 1) * 1.4));
      const amp = layout.fontSize * 0.18;
      const samples = Math.max(8, waveCycles * 4);
      for (let s = 0; s <= samples; s++) {
        const f = Math.round((s / samples) * totalFrames);
        const phase = (s / samples) * waveCycles * Math.PI * 2 - idx * 0.55;
        const env = state.animateOut && f > outStartFrame ? 1 - (f - outStartFrame) / Math.max(1, outEndFrame - outStartFrame) : 1;
        posKeys.push(buildVecKeyframe(f, [unit.centerX, unit.centerY + Math.sin(phase) * amp * env, 0], 'smooth'));
      }
      if (state.animateOut) {
        opKeys.push(buildKeyframe(outStartFrame, [100], 'smooth'));
        opKeys.push(buildKeyframe(outEndFrame, [0], 'smooth'));
      }
    } else if (styleId === 'trackIn') {
      const dist = (unit.centerX - blockCenterX) * 0.65;
      posKeys.push(buildVecKeyframe(startF, [unit.centerX + dist, unit.centerY, 0], ease));
      posKeys.push(buildVecKeyframe(endF, basePos, ease));
      opKeys.push(buildKeyframe(startF, [0], ease));
      opKeys.push(buildKeyframe(endF, [100], ease));
      if (state.animateOut) {
        posKeys.push(buildVecKeyframe(unitOutStart, basePos, ease));
        posKeys.push(buildVecKeyframe(outEndFrame, [unit.centerX + dist * 0.85, unit.centerY, 0], ease));
        opKeys.push(buildKeyframe(unitOutStart, [100], ease));
        opKeys.push(buildKeyframe(outEndFrame, [0], ease));
      }
    } else if (styleId === 'bounce') {
      const dropY = unit.centerY - layout.fontSize * 1.1;
      const dur = Math.max(6, endF - startF);
      posKeys.push(buildVecKeyframe(startF, [unit.centerX, dropY, 0], 'smooth'));
      posKeys.push(buildVecKeyframe(Math.round(startF + dur * 0.45), basePos, 'linear'));
      posKeys.push(buildVecKeyframe(Math.round(startF + dur * 0.65), [unit.centerX, unit.centerY - layout.fontSize * 0.24, 0], 'smooth'));
      posKeys.push(buildVecKeyframe(Math.round(startF + dur * 0.82), basePos, 'linear'));
      posKeys.push(buildVecKeyframe(Math.round(startF + dur * 0.92), [unit.centerX, unit.centerY - layout.fontSize * 0.07, 0], 'smooth'));
      posKeys.push(buildVecKeyframe(endF, basePos, 'linear'));
      opKeys.push(buildKeyframe(startF, [0], 'linear'));
      opKeys.push(buildKeyframe(startF + 2, [100], 'linear'));
      if (state.animateOut) {
        opKeys.push(buildKeyframe(unitOutStart, [100], 'smooth'));
        opKeys.push(buildKeyframe(outEndFrame, [0], 'smooth'));
      }
    } else if (styleId === 'rotateIn' || styleId === 'glitch') {
      rotKeys.push(buildKeyframe(startF, [-26], ease));
      rotKeys.push(buildKeyframe(endF, [0], ease));
      posKeys.push(buildVecKeyframe(startF, [unit.centerX, unit.centerY + layout.fontSize * 0.4, 0], ease));
      posKeys.push(buildVecKeyframe(endF, basePos, ease));
      opKeys.push(buildKeyframe(startF, [0], ease));
      opKeys.push(buildKeyframe(Math.min(endF, startF + 4), [100], ease));
      if (state.animateOut) {
        rotKeys.push(buildKeyframe(unitOutStart, [0], ease));
        rotKeys.push(buildKeyframe(outEndFrame, [20], ease));
        opKeys.push(buildKeyframe(unitOutStart, [100], ease));
        opKeys.push(buildKeyframe(outEndFrame, [0], ease));
      }
    }

    // Ensure final keyframes exist
    if (posKeys.length > 0 && posKeys[posKeys.length - 1].t < totalFrames) {
      const last = posKeys[posKeys.length - 1].s;
      posKeys.push({ t: totalFrames, s: last });
    }
    if (scaleKeys.length > 0 && scaleKeys[scaleKeys.length - 1].t < totalFrames) {
      const last = scaleKeys[scaleKeys.length - 1].s;
      scaleKeys.push({ t: totalFrames, s: last });
    }
    if (rotKeys.length > 0 && rotKeys[rotKeys.length - 1].t < totalFrames) {
      const last = rotKeys[rotKeys.length - 1].s;
      rotKeys.push({ t: totalFrames, s: last });
    }
    if (opKeys.length > 0 && opKeys[opKeys.length - 1].t < totalFrames) {
      const last = opKeys[opKeys.length - 1].s;
      opKeys.push({ t: totalFrames, s: last });
    }

    layers.push({
      ddd: 0,
      ind: layerIndex++,
      ty: 4,
      nm: `Glyph_${idx}_${unit.text}`,
      sr: 1,
      ks: {
        o: buildAnimProperty(opKeys, opKeys.length === 0, 100),
        r: buildAnimProperty(rotKeys, rotKeys.length === 0, 0),
        p: buildAnimProperty(posKeys, posKeys.length === 0, basePos),
        a: { a: 0, k: [0, 0, 0] },
        s: buildAnimProperty(scaleKeys, scaleKeys.length === 0, [100, 100, 100]),
      },
      ao: 0,
      shapes: [
        {
          ty: 'gr',
          it: [
            ...glyphShapes,
            state.textGradientEnabled
              ? {
                  ty: 'gf',
                  o: { a: 0, k: 100 },
                  r: 1,
                  bm: 0,
                  g: {
                    p: 2,
                    k: {
                      a: 0,
                      k: [
                        0,
                        fillColor[0],
                        fillColor[1],
                        fillColor[2],
                        1,
                        fillColor2[0],
                        fillColor2[1],
                        fillColor2[2],
                      ],
                    },
                  },
                  s: { a: 0, k: [layout.blockLeft - unit.centerX, layout.blockTop - unit.centerY] },
                  e: {
                    a: 0,
                    k: [
                      layout.blockLeft + layout.blockWidth - unit.centerX,
                      layout.blockTop + layout.totalTextHeight - unit.centerY,
                    ],
                  },
                  t: 1,
                  nm: 'Gradient Fill',
                }
              : {
                  ty: 'fl',
                  c: { a: 0, k: fillColor },
                  o: { a: 0, k: 100 },
                  r: 1,
                  bm: 0,
                  nm: 'Fill',
                },
            {
              ty: 'tr',
              p: { a: 0, k: [0, 0] },
              a: { a: 0, k: [0, 0] },
              s: { a: 0, k: [100, 100] },
              r: { a: 0, k: 0 },
              o: { a: 0, k: 100 },
            },
          ],
          nm: 'GlyphGroup',
        },
      ],
      ip: 0,
      op: totalFrames,
      st: 0,
      bm: 0,
    });
  });

  // Optional solid/gradient background layer at bottom of stack
  if (state.bgType === 'solid') {
    layers.push({
      ddd: 0,
      ind: layerIndex++,
      ty: 1,
      nm: 'Background',
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [width / 2, height / 2, 0] },
        a: { a: 0, k: [width / 2, height / 2, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      ao: 0,
      sw: width,
      sh: height,
      sc: state.bgColor || '#121214',
      ip: 0,
      op: totalFrames,
      st: 0,
      bm: 0,
    });
  } else if (state.bgType === 'gradient') {
    const c1 = hexToLottieRgb(state.bgGradFrom || '#1e1b4b');
    const c2 = hexToLottieRgb(state.bgGradTo || '#be185d');
    layers.push({
      ddd: 0,
      ind: layerIndex++,
      ty: 4,
      nm: 'Gradient Background',
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [width / 2, height / 2, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      ao: 0,
      shapes: [
        {
          ty: 'gr',
          it: [
            {
              ty: 'rc',
              d: 1,
              s: { a: 0, k: [width, height] },
              p: { a: 0, k: [0, 0] },
              r: { a: 0, k: 0 },
            },
            {
              ty: 'gf',
              o: { a: 0, k: 100 },
              r: 1,
              bm: 0,
              g: {
                p: 2,
                k: {
                  a: 0,
                  k: [0, c1[0], c1[1], c1[2], 1, c2[0], c2[1], c2[2]],
                },
              },
              s: { a: 0, k: [-width / 2, -height / 2] },
              e: { a: 0, k: [width / 2, height / 2] },
              t: 1,
            },
            {
              ty: 'tr',
              p: { a: 0, k: [0, 0] },
              a: { a: 0, k: [0, 0] },
              s: { a: 0, k: [100, 100] },
              r: { a: 0, k: 0 },
              o: { a: 0, k: 100 },
            },
          ],
          nm: 'BgGrad',
        },
      ],
      ip: 0,
      op: totalFrames,
      st: 0,
      bm: 0,
    });
  }

  return {
    v: '5.9.0',
    fr: fps,
    ip: 0,
    op: totalFrames,
    w: width,
    h: height,
    nm: state.projectName || 'TextMotion',
    ddd: 0,
    assets: [],
    layers,
    meta: {
      g: 'TextMotion by Mukesh K Designs',
      a: state.styleId,
    },
  };
}

export async function exportDotLottieBlob(lottieJson) {
  const zip = new JSZip();
  const manifest = {
    version: '1.0',
    generator: 'TextMotion',
    animations: [
      {
        id: 'textmotion',
        speed: 1,
        loop: true,
        direction: 1,
      },
    ],
  };
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('animations/textmotion.json', JSON.stringify(lottieJson));
  return await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

