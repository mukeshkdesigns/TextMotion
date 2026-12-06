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

const parsedFontCache = new Map();
const loadedFontFaces = new Set();

export function resolveFontMeta(fontId, customFonts = []) {
  return (
    customFonts.find((f) => f.id === fontId) ||
    BUILTIN_FONTS.find((f) => f.id === fontId) ||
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

export async function ensureFontFaceLoaded(fontId, weight, customFonts = []) {
  const meta = resolveFontMeta(fontId, customFonts);
  if (meta.isCustom) {
    if (document.fonts) await document.fonts.ready;
    return meta;
  }
  const resolvedWeight = resolveSupportedWeight(meta, weight);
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

