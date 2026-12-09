import React from 'react';
import {
  BlockAdvancedSettings,
  BlockStyleSettings,
  BlockTypographySettings,
  ContentBlock,
  FONT_FAMILIES,
  FONT_PRESETS,
  ShadowPreset,
  ThemeSettings,
} from '../types/portfolio';
import { escapeHtml, safeUrl } from './helpers';

const ALLOWED_TAGS = new Set([
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'BR',
  'P',
  'DIV',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'A',
  'SPAN',
]);

/**
 * Strictly sanitizes rich HTML using DOMParser so only basic formatting tags
 * (bold, italic, underline, lists, quotes, safe links) survive. Zero script/event injection.
 */
export function sanitizeRichHtml(input: string): string {
  if (!input) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return escapeHtml(input).replace(/\n/g, '<br>');
  }
  const doc = new DOMParser().parseFromString(input, 'text/html');

  const cleanNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeHtml(node.textContent || '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }
    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();
    const childrenHtml = Array.from(el.childNodes).map(cleanNode).join('');

    if (tag === 'BR') return '<br>';
    if (!ALLOWED_TAGS.has(tag)) {
      return childrenHtml;
    }
    if (tag === 'A') {
      const rawHref = el.getAttribute('href') || '';
      const cleanHref = rawHref.startsWith('#') ? rawHref : safeUrl(rawHref);
      if (!cleanHref || cleanHref === '#') return childrenHtml;
      const isExt = /^https?:/i.test(cleanHref);
      return `<a href="${escapeHtml(cleanHref)}"${
        isExt ? ' target="_blank" rel="noopener noreferrer"' : ''
      }>${childrenHtml}</a>`;
    }
    const lower = tag === 'DIV' ? 'p' : tag.toLowerCase();
    return `<${lower}>${childrenHtml}</${lower}>`;
  };

  return Array.from(doc.body.childNodes).map(cleanNode).join('');
}

export function plainTextToHtml(text: string): string {
  if (!text) return '';
  return escapeHtml(text).replace(/\n/g, '<br>');
}

export function resolveFontCss(fontName?: string): string | undefined {
  if (!fontName) return undefined;
  const found = FONT_FAMILIES.find((f) => f.id === fontName);
  return found ? found.css : undefined;
}

export function resolveThemeFonts(theme: ThemeSettings): { display: string; body: string } {
  const preset = FONT_PRESETS[theme.fontFamily] || FONT_PRESETS.sans;
  const display = resolveFontCss(theme.displayFont) || preset.display;
  const body = resolveFontCss(theme.bodyFont) || preset.body;
  return { display, body };
}

export function shadowPresetToCss(shadow?: ShadowPreset): string | undefined {
  switch (shadow) {
    case 'sm':
      return '0 2px 8px rgba(0, 0, 0, 0.06)';
    case 'md':
      return '0 8px 24px rgba(0, 0, 0, 0.1)';
    case 'lg':
      return '0 18px 42px rgba(0, 0, 0, 0.16)';
    default:
      return undefined;
  }
}

export function computeTypographyStyle(
  typo?: BlockTypographySettings
): React.CSSProperties {
  if (!typo) return {};
  const css: React.CSSProperties = {};
  const ff = resolveFontCss(typo.fontFamily);
  if (ff) css.fontFamily = ff;
  if (typo.fontSize && typo.fontSize > 0) {
    css.fontSize = `${typo.fontSize}${typo.fontSizeUnit || 'px'}`;
  }
  if (typo.fontWeight) css.fontWeight = Number(typo.fontWeight);
  if (typo.textTransform && typo.textTransform !== 'none') {
    css.textTransform = typo.textTransform;
  }
  if (typo.lineHeight && typo.lineHeight > 0) {
    css.lineHeight = typo.lineHeight;
  }
  if (typo.letterSpacing !== undefined && typo.letterSpacing !== 0) {
    css.letterSpacing = `${typo.letterSpacing}em`;
  }
  return css;
}

export function computeBlockBoxStyle(block: ContentBlock): {
  outerMargin: React.CSSProperties;
  surfaceStyle: React.CSSProperties;
  textStyle: React.CSSProperties;
  hasSurfaceBox: boolean;
  bgVideoUrl: string;
  bgOverlayOpacity: number;
} {
  const st: BlockStyleSettings | undefined = block.style;
  const adv: BlockAdvancedSettings | undefined = block.advanced;

  const mTop = adv?.margin?.top ?? block.marginTop;
  const mRight = adv?.margin?.right;
  const mBottom = adv?.margin?.bottom ?? block.marginBottom;
  const mLeft = adv?.margin?.left;

  const outerMargin: React.CSSProperties = {};
  if (mTop !== undefined && mTop !== 0) outerMargin.marginTop = `${mTop}px`;
  if (mRight !== undefined && mRight !== 0) outerMargin.marginRight = `${mRight}px`;
  if (mBottom !== undefined && mBottom !== 0) outerMargin.marginBottom = `${mBottom}px`;
  if (mLeft !== undefined && mLeft !== 0) outerMargin.marginLeft = `${mLeft}px`;

  const surfaceStyle: React.CSSProperties = {};
  let hasSurfaceBox = false;

  const pad = adv?.padding;
  if (pad) {
    if (pad.top) {
      surfaceStyle.paddingTop = `${pad.top}px`;
      hasSurfaceBox = true;
    }
    if (pad.right) {
      surfaceStyle.paddingRight = `${pad.right}px`;
      hasSurfaceBox = true;
    }
    if (pad.bottom) {
      surfaceStyle.paddingBottom = `${pad.bottom}px`;
      hasSurfaceBox = true;
    }
    if (pad.left) {
      surfaceStyle.paddingLeft = `${pad.left}px`;
      hasSurfaceBox = true;
    }
  }

  let bgVideoUrl = '';
  let bgOverlayOpacity = 0;

  const bg = st?.background;
  if (bg && bg.type && bg.type !== 'none') {
    hasSurfaceBox = true;
    if (bg.type === 'color' && bg.color) {
      surfaceStyle.backgroundColor = bg.color;
    } else if (bg.type === 'gradient') {
      const from = bg.gradientFrom || '#f4f4f5';
      const to = bg.gradientTo || '#e4e4e7';
      const angle = bg.gradientAngle ?? 135;
      surfaceStyle.backgroundImage = `linear-gradient(${angle}deg, ${from}, ${to})`;
    } else if (bg.type === 'image' && bg.imageUrl) {
      const cleanBg = safeUrl(bg.imageUrl);
      if (cleanBg) {
        surfaceStyle.backgroundImage = `url("${cleanBg.replace(/"/g, '\\"')}")`;
        surfaceStyle.backgroundSize = 'cover';
        surfaceStyle.backgroundPosition = 'center';
        bgOverlayOpacity = bg.overlayOpacity ?? 0.25;
      }
    } else if (bg.type === 'video' && bg.videoUrl) {
      bgVideoUrl = safeUrl(bg.videoUrl);
      bgOverlayOpacity = bg.overlayOpacity ?? 0.35;
    }
  }

  const brd = st?.border;
  if (brd) {
    if (brd.style && brd.style !== 'none' && (brd.width ?? 1) > 0) {
      surfaceStyle.borderStyle = brd.style;
      surfaceStyle.borderWidth = `${brd.width ?? 1}px`;
      surfaceStyle.borderColor = brd.color || 'var(--border-color)';
      hasSurfaceBox = true;
    }
    if (brd.radius !== undefined && brd.radius > 0) {
      surfaceStyle.borderRadius = `${brd.radius}px`;
      surfaceStyle.overflow = 'hidden';
      hasSurfaceBox = true;
    }
    const sh = shadowPresetToCss(brd.shadow);
    if (sh) {
      surfaceStyle.boxShadow = sh;
      hasSurfaceBox = true;
    }
  }

  const textStyle: React.CSSProperties = {
    ...computeTypographyStyle(st?.typography),
  };
  if (st?.textColor) {
    textStyle.color = st.textColor;
  }

  return {
    outerMargin,
    surfaceStyle,
    textStyle,
    hasSurfaceBox,
    bgVideoUrl,
    bgOverlayOpacity,
  };
}

export function buildOpenStreetMapEmbedUrl(lat: number, lng: number, zoom: number): string {
  const safeLat = Number.isFinite(lat) ? lat : 41.9028;
  const safeLng = Number.isFinite(lng) ? lng : 12.4964;
  const safeZoom = Math.max(3, Math.min(18, Math.round(zoom || 14)));
  const delta = 180 / Math.pow(2, safeZoom);
  const left = (safeLng - delta * 1.4).toFixed(5);
  const right = (safeLng + delta * 1.4).toFixed(5);
  const bottom = Math.max(-85, safeLat - delta * 0.9).toFixed(5);
  const top = Math.min(85, safeLat + delta * 0.9).toFixed(5);
  return `https://www.openstreetmap.org/export/embed.html?bbox=${left}%2C${bottom}%2C${right}%2C${top}&layer=mapnik&marker=${safeLat.toFixed(
    5
  )}%2C${safeLng.toFixed(5)}`;
}

export async function geocodeAddressOsm(
  address: string
): Promise<{ lat: number; lng: number; displayName: string } | null> {
  const q = address.trim();
  if (!q) return null;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ lat: string; lon: string; display_name?: string }>;
    if (!rows || rows.length === 0) return null;
    const lat = parseFloat(rows[0].lat);
    const lng = parseFloat(rows[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng, displayName: rows[0].display_name || q };
  } catch {
    return null;
  }
}
