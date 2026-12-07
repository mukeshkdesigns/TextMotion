import opentype from 'opentype.js';

import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/anton/400.css';
import '@fontsource/bebas-neue/400.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/pacifico/400.css';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/700.css';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/playfair-display/400.css';
import '@fontsource/playfair-display/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/700.css';
import '@fontsource/syne/700.css';
import '@fontsource/syne/800.css';
import '@fontsource/oswald/400.css';
import '@fontsource/oswald/700.css';

const WOFF_LOADERS = {
  'inter:400': () => import('@fontsource/inter/files/inter-latin-400-normal.woff?url'),
  'inter:500': () => import('@fontsource/inter/files/inter-latin-500-normal.woff?url'),
  'inter:600': () => import('@fontsource/inter/files/inter-latin-600-normal.woff?url'),
  'inter:700': () => import('@fontsource/inter/files/inter-latin-700-normal.woff?url'),
  'inter:800': () => import('@fontsource/inter/files/inter-latin-800-normal.woff?url'),
  'inter:900': () => import('@fontsource/inter/files/inter-latin-900-normal.woff?url'),
  'anton:400': () => import('@fontsource/anton/files/anton-latin-400-normal.woff?url'),
  'bebas-neue:400': () => import('@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff?url'),
  'instrument-serif:400': () => import('@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff?url'),
  'space-grotesk:400': () => import('@fontsource/space-grotesk/files/space-grotesk-latin-400-normal.woff?url'),
  'space-grotesk:500': () => import('@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.woff?url'),
  'space-grotesk:600': () => import('@fontsource/space-grotesk/files/space-grotesk-latin-600-normal.woff?url'),
  'space-grotesk:700': () => import('@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff?url'),
  'pacifico:400': () => import('@fontsource/pacifico/files/pacifico-latin-400-normal.woff?url'),
  'poppins:400': () => import('@fontsource/poppins/files/poppins-latin-400-normal.woff?url'),
  'poppins:500': () => import('@fontsource/poppins/files/poppins-latin-500-normal.woff?url'),
  'poppins:600': () => import('@fontsource/poppins/files/poppins-latin-600-normal.woff?url'),
  'poppins:700': () => import('@fontsource/poppins/files/poppins-latin-700-normal.woff?url'),
  'poppins:800': () => import('@fontsource/poppins/files/poppins-latin-800-normal.woff?url'),
  'poppins:900': () => import('@fontsource/poppins/files/poppins-latin-900-normal.woff?url'),
  'montserrat:400': () => import('@fontsource/montserrat/files/montserrat-latin-400-normal.woff?url'),
  'montserrat:500': () => import('@fontsource/montserrat/files/montserrat-latin-500-normal.woff?url'),
  'montserrat:600': () => import('@fontsource/montserrat/files/montserrat-latin-600-normal.woff?url'),
  'montserrat:700': () => import('@fontsource/montserrat/files/montserrat-latin-700-normal.woff?url'),
  'montserrat:800': () => import('@fontsource/montserrat/files/montserrat-latin-800-normal.woff?url'),
  'montserrat:900': () => import('@fontsource/montserrat/files/montserrat-latin-900-normal.woff?url'),
  'playfair-display:400': () => import('@fontsource/playfair-display/files/playfair-display-latin-400-normal.woff?url'),
  'playfair-display:500': () => import('@fontsource/playfair-display/files/playfair-display-latin-500-normal.woff?url'),
  'playfair-display:600': () => import('@fontsource/playfair-display/files/playfair-display-latin-600-normal.woff?url'),
  'playfair-display:700': () => import('@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff?url'),
  'playfair-display:800': () => import('@fontsource/playfair-display/files/playfair-display-latin-800-normal.woff?url'),
  'playfair-display:900': () => import('@fontsource/playfair-display/files/playfair-display-latin-900-normal.woff?url'),
  'jetbrains-mono:400': () => import('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff?url'),
  'jetbrains-mono:500': () => import('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff?url'),
  'jetbrains-mono:600': () => import('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff?url'),
  'jetbrains-mono:700': () => import('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff?url'),
  'jetbrains-mono:800': () => import('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-800-normal.woff?url'),
  'syne:400': () => import('@fontsource/syne/files/syne-latin-400-normal.woff?url'),
  'syne:500': () => import('@fontsource/syne/files/syne-latin-500-normal.woff?url'),
  'syne:600': () => import('@fontsource/syne/files/syne-latin-600-normal.woff?url'),
  'syne:700': () => import('@fontsource/syne/files/syne-latin-700-normal.woff?url'),
  'syne:800': () => import('@fontsource/syne/files/syne-latin-800-normal.woff?url'),
  'oswald:400': () => import('@fontsource/oswald/files/oswald-latin-400-normal.woff?url'),
  'oswald:500': () => import('@fontsource/oswald/files/oswald-latin-500-normal.woff?url'),
  'oswald:600': () => import('@fontsource/oswald/files/oswald-latin-600-normal.woff?url'),
  'oswald:700': () => import('@fontsource/oswald/files/oswald-latin-700-normal.woff?url'),
};

export const BUILTIN_FONTS = [
  {
    id: 'inter',
    name: 'Inter',
    family: '"Inter", sans-serif',
    category: 'Sans',
    weights: [400, 500, 600, 700, 800, 900],
    defaultWeight: 700,
    isJoinedScript: false,
  },
  {
    id: 'anton',
    name: 'Anton',
    family: '"Anton", sans-serif',
    category: 'Display',
    weights: [400],
    defaultWeight: 400,
    isJoinedScript: false,
  },
  {
    id: 'bebas-neue',
    name: 'Bebas Neue',
    family: '"Bebas Neue", sans-serif',
    category: 'Display',
    weights: [400],
    defaultWeight: 400,
    isJoinedScript: false,
  },
  {
    id: 'instrument-serif',
    name: 'Instrument Serif',
    family: '"Instrument Serif", serif',
    category: 'Serif',
    weights: [400],
    defaultWeight: 400,
    isJoinedScript: false,
  },
  {
    id: 'space-grotesk',
    name: 'Space Grotesk',
    family: '"Space Grotesk", sans-serif',
    category: 'Sans',
    weights: [400, 500, 600, 700],
    defaultWeight: 700,
    isJoinedScript: false,
  },
  {
    id: 'pacifico',
    name: 'Pacifico',
    family: '"Pacifico", cursive',
    category: 'Script',
    weights: [400],
    defaultWeight: 400,
    isJoinedScript: true,
  },
  {
    id: 'poppins',
    name: 'Poppins',
    family: '"Poppins", sans-serif',
    category: 'Sans',
    weights: [400, 500, 600, 700, 800, 900],
    defaultWeight: 700,
    isJoinedScript: false,
  },
  {
    id: 'montserrat',
    name: 'Montserrat',
    family: '"Montserrat", sans-serif',
    category: 'Sans',
    weights: [400, 500, 600, 700, 800, 900],
    defaultWeight: 700,
    isJoinedScript: false,
  },
  {
    id: 'playfair-display',
    name: 'Playfair Display',
    family: '"Playfair Display", serif',
    category: 'Serif',
    weights: [400, 500, 600, 700, 800, 900],
    defaultWeight: 700,
    isJoinedScript: false,
  },
  {
    id: 'jetbrains-mono',
    name: 'JetBrains Mono',
    family: '"JetBrains Mono", monospace',
    category: 'Mono',
    weights: [400, 500, 600, 700, 800],
    defaultWeight: 700,
    isJoinedScript: false,
  },
  {
    id: 'syne',
    name: 'Syne',
    family: '"Syne", sans-serif',
    category: 'Display',
    weights: [400, 500, 600, 700, 800],
    defaultWeight: 700,
    isJoinedScript: false,
  },
  {
    id: 'oswald',
    name: 'Oswald',
    family: '"Oswald", sans-serif',
    category: 'Display',
    weights: [400, 500, 600, 700],
    defaultWeight: 700,
    isJoinedScript: false,
  },
];

function makeGoogleFont(
  name,
  category,
  weights = [400, 500, 600, 700],
  defaultWeight = 700,
  isJoinedScript = false
) {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const fallback =
    category === 'Serif'
      ? 'serif'
      : category === 'Mono'
      ? 'monospace'
      : category === 'Script'
      ? 'cursive'
      : 'sans-serif';
  return {
    id: slug,
    name: name.trim(),
    family: `"${name.trim()}", ${fallback}`,
    category,
    weights,
    defaultWeight: weights.includes(defaultWeight) ? defaultWeight : weights[0],
    isJoinedScript,
    isGoogle: true,
  };
}

export const GOOGLE_FONTS = [
  // Sans
  makeGoogleFont('Roboto', 'Sans', [400, 500, 700, 900], 700),
  makeGoogleFont('Open Sans', 'Sans', [400, 500, 600, 700, 800], 700),
  makeGoogleFont('Lato', 'Sans', [400, 700, 900], 700),
  makeGoogleFont('Nunito', 'Sans', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Raleway', 'Sans', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Work Sans', 'Sans', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('DM Sans', 'Sans', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Plus Jakarta Sans', 'Sans', [400, 500, 600, 700, 800], 700),
  makeGoogleFont('Manrope', 'Sans', [400, 500, 600, 700, 800], 700),
  makeGoogleFont('Outfit', 'Sans', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Urbanist', 'Sans', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Sora', 'Sans', [400, 500, 600, 700, 800], 700),
  makeGoogleFont('Lexend', 'Sans', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Rubik', 'Sans', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Barlow', 'Sans', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Mulish', 'Sans', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Quicksand', 'Sans', [400, 500, 600, 700], 700),
  makeGoogleFont('Josefin Sans', 'Sans', [400, 500, 600, 700], 700),
  makeGoogleFont('Karla', 'Sans', [400, 500, 600, 700, 800], 700),
  makeGoogleFont('Figtree', 'Sans', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Kanit', 'Sans', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Titillium Web', 'Sans', [400, 600, 700, 900], 700),

  // Serif
  makeGoogleFont('Merriweather', 'Serif', [400, 700, 900], 700),
  makeGoogleFont('Lora', 'Serif', [400, 500, 600, 700], 700),
  makeGoogleFont('PT Serif', 'Serif', [400, 700], 700),
  makeGoogleFont('Libre Baskerville', 'Serif', [400, 700], 700),
  makeGoogleFont('Cormorant Garamond', 'Serif', [400, 500, 600, 700], 700),
  makeGoogleFont('DM Serif Display', 'Serif', [400], 400),
  makeGoogleFont('Fraunces', 'Serif', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Cinzel', 'Serif', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Bodoni Moda', 'Serif', [400, 500, 600, 700, 800, 900], 700),

  // Display
  makeGoogleFont('Abril Fatface', 'Display', [400], 400),
  makeGoogleFont('Righteous', 'Display', [400], 400),
  makeGoogleFont('Permanent Marker', 'Display', [400], 400),
  makeGoogleFont('Alfa Slab One', 'Display', [400], 400),
  makeGoogleFont('Titan One', 'Display', [400], 400),
  makeGoogleFont('Bangers', 'Display', [400], 400),
  makeGoogleFont('Luckiest Guy', 'Display', [400], 400),
  makeGoogleFont('Bungee', 'Display', [400], 400),
  makeGoogleFont('Archivo Black', 'Display', [400], 400),
  makeGoogleFont('Russo One', 'Display', [400], 400),
  makeGoogleFont('Chakra Petch', 'Display', [400, 500, 600, 700], 700),
  makeGoogleFont('Orbitron', 'Display', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('Audiowide', 'Display', [400], 400),
  makeGoogleFont('Press Start 2P', 'Display', [400], 400),

  // Script & Handwriting
  makeGoogleFont('Caveat', 'Script', [400, 500, 600, 700], 700, false),
  makeGoogleFont('Dancing Script', 'Script', [400, 500, 600, 700], 700, true),
  makeGoogleFont('Great Vibes', 'Script', [400], 400, true),
  makeGoogleFont('Lobster', 'Script', [400], 400, true),
  makeGoogleFont('Satisfy', 'Script', [400], 400, true),
  makeGoogleFont('Sacramento', 'Script', [400], 400, true),
  makeGoogleFont('Courgette', 'Script', [400], 400, true),
  makeGoogleFont('Kaushan Script', 'Script', [400], 400, true),
  makeGoogleFont('Indie Flower', 'Script', [400], 400, false),
  makeGoogleFont('Shadows Into Light', 'Script', [400], 400, false),

  // Monospace
  makeGoogleFont('Fira Code', 'Mono', [400, 500, 600, 700], 700),
  makeGoogleFont('Source Code Pro', 'Mono', [400, 500, 600, 700, 800, 900], 700),
  makeGoogleFont('IBM Plex Mono', 'Mono', [400, 500, 600, 700], 700),
  makeGoogleFont('Space Mono', 'Mono', [400, 700], 700),
  makeGoogleFont('Roboto Mono', 'Mono', [400, 500, 600, 700], 700),
  makeGoogleFont('Inconsolata', 'Mono', [400, 500, 600, 700, 800, 900], 700),
];

export const ALL_CATALOG_FONTS = [...BUILTIN_FONTS, ...GOOGLE_FONTS];

const parsedFontCache = new Map();
const loadedFontFaces = new Set();
const loadedGoogleStylesheets = new Set();

export function createAdhocGoogleFont(fontName) {
  const cleaned = (fontName || '').trim().replace(/\s+/g, ' ');
  return makeGoogleFont(cleaned, 'Google', [400, 500, 600, 700], 700, false);
}

export function resolveFontMeta(fontId, customFonts = []) {
  return (
    customFonts.find((f) => f.id === fontId) ||
    BUILTIN_FONTS.find((f) => f.id === fontId) ||
    GOOGLE_FONTS.find((f) => f.id === fontId) ||
    BUILTIN_FONTS[0]
  );
}

export function resolveSupportedWeight(fontMeta, requestedWeight) {
  if (!fontMeta?.weights?.length) return 400;
  if (fontMeta.weights.includes(requestedWeight)) return requestedWeight;
  return fontMeta.weights.reduce((prev, curr) =>
    Math.abs(curr - requestedWeight) < Math.abs(prev - requestedWeight) ? curr : prev
  );
}

function injectGoogleFontStylesheet(meta) {
  if (typeof document === 'undefined') return Promise.resolve();
  const weightsStr = (meta.weights?.length ? meta.weights : [400]).join(';');
  const key = `${meta.id}:${weightsStr}`;
  if (loadedGoogleStylesheets.has(key)) return Promise.resolve();

  const familyParam = encodeURIComponent(meta.name).replace(/%20/g, '+');
  const href = `https://fonts.googleapis.com/css2?family=${familyParam}:wght@${weightsStr}&display=swap`;

  return new Promise((resolve) => {
    const existing = document.querySelector(`link[data-google-font="${meta.id}"]`);
    if (existing) {
      loadedGoogleStylesheets.add(key);
      resolve();
      return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset.googleFont = meta.id;
    link.onload = () => {
      loadedGoogleStylesheets.add(key);
      resolve();
    };
    link.onerror = () => resolve();
    document.head.appendChild(link);
  });
}

export async function ensureFontFaceLoaded(fontId, weight, customFonts = []) {
  const meta = resolveFontMeta(fontId, customFonts);
  if (meta.isCustom) {
    if (document.fonts) await document.fonts.ready;
    return meta;
  }

  const resolvedWeight = resolveSupportedWeight(meta, weight);

  if (meta.isGoogle) {
    await injectGoogleFontStylesheet(meta);
    if (document.fonts) {
      try {
        await document.fonts.load(`${resolvedWeight} 48px "${meta.name}"`);
      } catch {
        // Fallback if specific weight isn't supported on an adhoc Google font
      }
      await document.fonts.ready;
    }
    return meta;
  }

  const key = `${meta.id}:${resolvedWeight}`;
  if (!loadedFontFaces.has(key)) {
    const loader = WOFF_LOADERS[key] || WOFF_LOADERS[`${meta.id}:${meta.defaultWeight}`];
    if (loader) {
      const mod = await loader();
      const face = new FontFace(meta.name, `url(${mod.default})`, {
        weight: String(resolvedWeight),
        style: 'normal',
      });
      await face.load();
      document.fonts.add(face);
      loadedFontFaces.add(key);
    }
  }
  if (document.fonts) await document.fonts.ready;
  return meta;
}

export async function loadOpentypeFont(fontId, weight, customFonts = []) {
  const meta = resolveFontMeta(fontId, customFonts);
  if (meta.isCustom && meta.opentypeFont) {
    return meta.opentypeFont;
  }
  const resolvedWeight = resolveSupportedWeight(meta, weight);
  const key = `${meta.id}:${resolvedWeight}`;
  if (parsedFontCache.has(key)) {
    return parsedFontCache.get(key);
  }

  if (meta.isGoogle) {
    const candidateWeights = Array.from(
      new Set([resolvedWeight, meta.defaultWeight, 400])
    );
    for (const w of candidateWeights) {
      const url = `https://cdn.jsdelivr.net/fontsource/fonts/${meta.id}@latest/latin-${w}-normal.woff`;
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const buf = await res.arrayBuffer();
        const parsed = opentype.parse(buf);
        parsedFontCache.set(key, parsed);
        return parsed;
      } catch {
        // Try next candidate weight
      }
    }
    throw new Error(
      `Vector outline data for "${meta.name}" could not be fetched for Lottie export. Export as GIF/MP4/WebM or upload a .ttf/.otf/.woff file.`
    );
  }

  const loader = WOFF_LOADERS[key] || WOFF_LOADERS[`${meta.id}:${meta.defaultWeight}`];
  if (!loader) {
    throw new Error(`Font buffer not found for ${key}`);
  }
  const mod = await loader();
  const res = await fetch(mod.default);
  const buf = await res.arrayBuffer();
  const parsed = opentype.parse(buf);
  parsedFontCache.set(key, parsed);
  return parsed;
}

export async function registerCustomFontFile(file) {
  const buf = await file.arrayBuffer();
  const parsed = opentype.parse(buf);
  const baseName = file.name.replace(/\.(ttf|otf|woff)$/i, '').replace(/[^\w\s-]/g, '').trim() || 'Custom Font';
  const id = `custom-${Date.now()}`;
  const familyName = `TM_${id}`;

  const blobUrl = URL.createObjectURL(new Blob([buf]));
  const face = new FontFace(familyName, `url(${blobUrl})`, { weight: '400', style: 'normal' });
  await face.load();
  document.fonts.add(face);

  return {
    id,
    name: baseName,
    family: `"${familyName}", sans-serif`,
    category: 'Custom',
    weights: [400],
    defaultWeight: 400,
    isJoinedScript: false,
    isCustom: true,
    opentypeFont: parsed,
  };
}
