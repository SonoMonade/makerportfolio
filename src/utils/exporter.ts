import {
  DEFAULT_PORTFOLIO_DATA,
  FONT_FAMILIES,
  PortfolioData,
  THEME_PRESETS,
} from '../types/portfolio';
import {
  createGraphicPlaceholderSvg,
  escapeHtml,
  resolveThemeColors,
  safeUrl,
  slugify,
} from './helpers';
import { resolveThemeFonts, sanitizeRichHtml } from './richText';
import { DirectoryHandleLike } from './storage';

export interface AssetBundleFile {
  fileName: string;
  relPath: string;
  bytes: Uint8Array;
}

function dataUrlToUint8Array(dataUrl: string): { bytes: Uint8Array; ext: string } {
  const match = dataUrl.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.*)$/);
  if (!match) return { bytes: new Uint8Array(0), ext: 'bin' };
  let ext = match[1].toLowerCase();
  if (ext === 'jpeg') ext = 'jpg';
  if (ext === 'svg+xml') ext = 'svg';
  const binaryStr = atob(match[2]);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return { bytes, ext };
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function computeCrc32(u8: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < u8.length; i++) {
    crc = CRC32_TABLE[(crc ^ u8[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildZipArchive(files: Array<{ name: string; content: string | Uint8Array }>): Blob {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const centralDir: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = enc.encode(file.name);
    const dataBytes = file.content instanceof Uint8Array ? file.content : enc.encode(file.content);
    const crc = computeCrc32(dataBytes);
    const size = dataBytes.length;

    const lh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lh.set(nameBytes, 30);
    chunks.push(lh, dataBytes);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);
    centralDir.push(cd);

    offset += lh.length + dataBytes.length;
  }

  const cdOffset = offset;
  let cdSize = 0;
  for (const cd of centralDir) {
    chunks.push(cd);
    cdSize += cd.length;
  }

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, cdOffset, true);
  chunks.push(eocd);

  return new Blob(chunks as BlobPart[], { type: 'application/zip' });
}

export function buildExportableHtmlString(dataObj: PortfolioData): string {
  const publicData: PortfolioData = JSON.parse(JSON.stringify(dataObj));
  publicData.projects = (publicData.projects || []).filter((p) => p.status !== 'draft');
  publicData.customPages = (publicData.customPages || []).filter((p) => p.status !== 'draft');

  const pubProjIds = new Set(publicData.projects.map((p) => p.id));
  const pubPageIds = new Set(publicData.customPages.map((p) => p.id));

  publicData.menu = (publicData.menu || []).filter((m) => {
    if (!m.visible) return false;
    if (m.type === 'page') return pubPageIds.has(m.target);
    if (m.type === 'project') return pubProjIds.has(m.target);
    if (m.type === 'next') return publicData.projects.length > 0;
    return true;
  });

  // Sanitize any richHtml blocks before embedding into static HTML
  const sanitizeBlockList = (blocks?: PortfolioData['projects'][number]['blocks']) => {
    for (const bl of blocks || []) {
      if (bl.type === 'text' && bl.richHtml) {
        bl.richHtml = sanitizeRichHtml(bl.richHtml);
      } else if (bl.type === 'caseStudy') {
        for (const it of bl.items || []) {
          if (it.richHtml) {
            it.richHtml = sanitizeRichHtml(it.richHtml);
          }
        }
      } else if (bl.type === 'container') {
        for (const col of bl.columns || []) {
          sanitizeBlockList(col.blocks);
        }
      }
    }
  };
  sanitizeBlockList(publicData.home?.blocks);
  for (const p of publicData.customPages) sanitizeBlockList(p.blocks);
  for (const p of publicData.projects) sanitizeBlockList(p.blocks);

  // Escape "<" so embedded JSON can never close the <script> tag prematurely
  const embeddedData = JSON.stringify(publicData).replace(/</g, '\\u003c');
  const fontMapJson = JSON.stringify(
    Object.fromEntries(FONT_FAMILIES.map((f) => [f.id, f.css]))
  ).replace(/</g, '\\u003c');
  const t = publicData.theme || DEFAULT_PORTFOLIO_DATA.theme;
  const pal = resolveThemeColors(t, THEME_PRESETS);
  const fnt = resolveThemeFonts(t);
  const maxW = t.maxWidth || '1040px';
  const pagePadX = t.pagePaddingX ?? 24;
  const pagePadY = t.pagePaddingY ?? 0;
  const bodySize = t.bodyFontSize ?? 14;
  const bodyLh = t.bodyLineHeight ?? 1.6;
  const bodyW = t.bodyFontWeight || '400';
  const headW = t.headingWeight || '600';
  const headScale = t.headingScale ?? 1;
  const headTransform = t.headingTransform || 'none';
  const headLs = t.headingLetterSpacing ?? -0.02;
  const sectionGap = t.sectionGap ?? 24;
  const columnGap = t.columnGap ?? 18;
  const headerGap = t.headerGap ?? 28;
  const pageBottomGap = t.pageBottomGap ?? 36;
  const headerPadding = t.headerPadding ?? 14;
  const hasContentBox = Boolean(
    t.contentBoxBg || (t.contentBoxPadding && t.contentBoxPadding > 0) || t.contentBoxBorder
  );
  const stageBoxStyle = hasContentBox
    ? [
        t.contentBoxBg ? `background:${escapeHtml(t.contentBoxBg)};` : '',
        t.contentBoxPadding ? `padding:${Number(t.contentBoxPadding)}px;` : '',
        t.contentBoxRadius ? `border-radius:${Number(t.contentBoxRadius)}px;` : '',
        t.contentBoxBorder ? 'border:1px solid var(--border-color);' : '',
      ].join('')
    : '';

  const footerImg = safeUrl(publicData.footerImageUrl);
  const footerAspect = publicData.footerImageAspect || 'auto';
  const footerBoxStyle =
    footerAspect !== 'auto'
      ? `aspect-ratio:${escapeHtml(footerAspect)};--img-height:100%;`
      : '--img-height:auto;';
  const footerVisual = footerImg
    ? `<img src="${escapeHtml(footerImg)}" alt="${escapeHtml(publicData.siteTitle)}">`
    : createGraphicPlaceholderSvg('#f2f2f0', '#111111', '#868e96', 'Colophon', 'abstract');

  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(publicData.siteTitle)} — ${escapeHtml(publicData.siteSubtitle || 'Visual Design')}</title>
  <meta name="description" content="${escapeHtml(publicData.siteDescription || '')}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=IBM+Plex+Mono:wght@400;500;600&family=Lora:ital,wght@0,400;0,600;0,700;1,400&family=Manrope:wght@400;500;600;700&family=Outfit:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    :root { --bg-color:${pal.bg}; --surface-color:${pal.surface}; --text-primary:${pal.text}; --text-secondary:${pal.secondary}; --border-color:${pal.border}; --accent-color:${pal.accent}; --accent-contrast:${pal.accentContrast}; --max-width:${maxW}; --page-pad-x:${pagePadX}px; --page-pad-y:${pagePadY}px; --font-body:${fnt.body}; --font-display:${fnt.display}; --body-font-size:${bodySize}px; --body-line-height:${bodyLh}; --body-font-weight:${bodyW}; --heading-weight:${headW}; --heading-scale:${headScale}; --heading-transform:${headTransform}; --heading-letter-spacing:${headLs}em; --section-gap:${sectionGap}px; --col-gap:${columnGap}px; --header-gap:${headerGap}px; --page-bottom-gap:${pageBottomGap}px; --header-pad:${headerPadding}px; }
    * { box-sizing:border-box; margin:0; padding:0; }
    html { scroll-behavior:smooth; }
    body { background:var(--bg-color); color:var(--text-primary); font-family:var(--font-body); font-size:var(--body-font-size); line-height:var(--body-line-height); font-weight:var(--body-font-weight); -webkit-font-smoothing:antialiased; padding:var(--page-pad-y) var(--page-pad-x) 4rem var(--page-pad-x); }
    button, a { color:inherit; text-decoration:none; font-family:inherit; cursor:pointer; background:none; border:none; transition:opacity .18s ease, background-color .18s ease, border-color .18s ease; }
    a:hover, button:hover { opacity:.72; }
    .site-header { position:sticky; top:0; z-index:500; background:var(--bg-color); max-width:var(--max-width); margin:0 auto var(--header-gap) auto; padding:var(--header-pad) 0; border-bottom:1px solid var(--text-primary); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; }
    .brand-title { font-family:var(--font-display); font-size:15px; font-weight:700; letter-spacing:-0.01em; }
    .top-nav { display:flex; align-items:center; flex-wrap:wrap; gap:1.25rem; font-size:13px; color:var(--text-secondary); }
    .top-nav button.active, .top-nav a.active { color:var(--accent-color); font-weight:600; text-decoration:underline; text-underline-offset:6px; text-decoration-color:var(--accent-color); }
    .project-stage { max-width:var(--max-width); margin:0 auto var(--page-bottom-gap) auto; ${stageBoxStyle} }
    .home-hero { padding:.25rem 0; }
    .home-hero.layout-wireframe { display:grid; grid-template-columns:1fr 1.15fr; gap:var(--hero-gap, 36px); align-items:center; }
    .home-hero.layout-wireframe.media-right { grid-template-columns:1.15fr 1fr; }
    .home-hero.layout-wireframe.media-right .home-media-col { order:2; }
    .home-hero.layout-wireframe.media-right .home-wireframe-content { order:1; }
    .home-media-col { display:flex; flex-direction:column; }
    .home-wireframe-media { width:100%; background:var(--surface-color); border:1px solid var(--border-color); border-radius:4px; overflow:hidden; }
    .home-wireframe-media img, .home-wireframe-media svg { width:100%; height:var(--img-height, auto); object-fit:var(--img-fit, cover); display:block; }
    .home-wireframe-content { display:flex; flex-direction:column; justify-content:center; }
    .home-hero.layout-left { max-width:72ch; }
    .home-hero.layout-center { max-width:68ch; margin:0 auto; text-align:center; }
    .home-hero.layout-center .home-actions { justify-content:center; }
    .home-hero.layout-split { display:grid; grid-template-columns:1.15fr 1fr; gap:var(--hero-gap, 36px); align-items:end; }
    .home-eyebrow { font-size:12px; color:var(--text-secondary); margin-bottom:.65rem; }
    .home-headline { font-family:var(--font-display); font-size:clamp(26px, 3.4vw, 38px); font-weight:600; letter-spacing:-0.025em; line-height:1.2; margin-bottom:1rem; text-wrap:balance; }
    .home-intro { font-size:15px; color:var(--text-secondary); line-height:1.7; margin-bottom:1.5rem; white-space:pre-line; }
    .home-actions { display:flex; flex-wrap:wrap; gap:.7rem; align-items:center; }
    .btn-primary { padding:.55rem 1.15rem; background:var(--accent-color); color:var(--accent-contrast); border-radius:4px; font-size:12.5px; font-weight:500; display:inline-flex; align-items:center; gap:.45rem; }
    .btn-secondary { padding:.55rem 1.05rem; border:1px solid var(--border-color); border-radius:4px; font-size:12.5px; font-weight:500; color:var(--text-primary); display:inline-flex; align-items:center; gap:.45rem; }
    .el-buttons-row { display:flex; flex-wrap:wrap; gap:.65rem; align-items:center; }
    .el-buttons-row.align-left { justify-content:flex-start; }
    .el-buttons-row.align-center { justify-content:center; }
    .el-buttons-row.align-right { justify-content:flex-end; }
    .el-buttons-row.align-justify { justify-content:space-between; }
    .el-buttons-row.align-justify .el-btn { flex:1; }
    .el-btn { display:inline-flex; align-items:center; justify-content:center; gap:.45rem; border-radius:4px; font-weight:500; line-height:1.25; transition:opacity .18s ease, transform .12s ease; }
    .el-btn--sm { padding:.4rem .8rem; font-size:11.5px; }
    .el-btn--md { padding:.55rem 1.15rem; font-size:12.5px; }
    .el-btn--lg { padding:.72rem 1.45rem; font-size:14px; }
    .el-btn--accent { background:var(--accent-color); color:var(--accent-contrast); border:1px solid var(--accent-color); }
    .el-btn--solid { background:var(--text-primary); color:var(--bg-color); border:1px solid var(--text-primary); }
    .el-btn--outline { background:transparent; color:var(--text-primary); border:1px solid var(--border-color); }
    .el-btn--ghost { background:transparent; color:var(--accent-color); border:1px solid transparent; padding-left:.25rem; padding-right:.25rem; text-decoration:underline; text-underline-offset:4px; }
    .project-header { margin-bottom:var(--section-gap); max-width:68ch; }
    .project-title { font-family:var(--font-display); font-size:26px; font-weight:var(--heading-weight); letter-spacing:var(--heading-letter-spacing); text-transform:var(--heading-transform); margin-bottom:.35rem; }
    .project-meta { font-size:12.5px; color:var(--text-secondary); margin-bottom:.85rem; }
    .project-description { font-size:14.5px; line-height:1.68; white-space:pre-line; }
    .media-stream { display:flex; flex-direction:column; gap:var(--section-gap); }
    .block-wrap { width:100%; position:relative; }
    .block-surface { width:100%; position:relative; }
    .block-bg-video { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; pointer-events:none; }
    .block-bg-overlay { position:absolute; inset:0; pointer-events:none; }
    .block-surface-inner { position:relative; z-index:2; }
    .el-motion { transition:opacity .65s cubic-bezier(.16,1,.3,1), transform .65s cubic-bezier(.16,1,.3,1); will-change:opacity, transform; }
    .el-motion.motion-hidden.motion-fade-in { opacity:0; }
    .el-motion.motion-hidden.motion-slide-up { opacity:0; transform:translateY(26px); }
    .el-motion.motion-hidden.motion-slide-down { opacity:0; transform:translateY(-26px); }
    .el-motion.motion-hidden.motion-slide-left { opacity:0; transform:translateX(26px); }
    .el-motion.motion-hidden.motion-slide-right { opacity:0; transform:translateX(-26px); }
    .el-motion.motion-hidden.motion-zoom-in { opacity:0; transform:scale(.94); }
    .el-motion.motion-visible { opacity:1; transform:none; }
    .media-item { width:100%; max-width:var(--block-width, 100%); }
    .align-left { margin-right:auto; margin-left:0; }
    .align-center { margin-left:auto; margin-right:auto; }
    .align-right { margin-left:auto; margin-right:0; }
    .align-justify { margin-right:auto; margin-left:0; text-align:justify; }
    .media-frame { width:100%; background:var(--surface-color); border-radius:4px; overflow:hidden; border:1px solid var(--border-color); }
    .media-frame img, .media-frame svg { width:100%; height:var(--img-height, auto); object-fit:var(--img-fit, cover); display:block; }
    .media-frame img, .home-wireframe-media img, .bio-portrait-frame img { cursor:zoom-in; }
    .media-caption { font-size:12px; color:var(--text-secondary); margin-top:.45rem; }
    .media-row-2 { display:grid; grid-template-columns:var(--row-ratio, 1fr 1fr); gap:var(--pair-gap, var(--col-gap)); align-items:start; }
    .el-grid { display:grid; grid-template-columns:var(--grid-cols, 1fr 1fr 1fr); gap:var(--grid-gap, var(--col-gap)); align-items:start; }
    .el-col { display:flex; flex-direction:column; gap:.55rem; min-width:0; }
    .el-heading-wrap { width:100%; max-width:var(--block-width, 100%); }
    .el-heading-wrap.align-center { margin:0 auto; text-align:center; }
    .el-heading-wrap.align-right { margin-left:auto; text-align:right; }
    .el-heading-wrap.align-justify { text-align:justify; }
    .el-heading-tag { font-family:var(--font-display); font-weight:var(--heading-weight); text-transform:var(--heading-transform); letter-spacing:var(--heading-letter-spacing); line-height:1.2; text-wrap:balance; }
    .el-text-block { max-width:var(--block-width, 68ch); }
    .el-text-block.align-center { margin:0 auto; text-align:center; }
    .el-text-block.align-right { margin-left:auto; text-align:right; }
    .el-text-block.align-justify { text-align:justify; }
    .el-text-heading { font-family:var(--font-display); font-size:18px; font-weight:600; margin-bottom:.4rem; }
    .el-text-heading.is-accent { color:var(--accent-color); }
    .el-text-body { font-size:14px; line-height:1.7; white-space:pre-line; }
    .rich-text-content p { margin-bottom:.65em; }
    .rich-text-content p:last-child { margin-bottom:0; }
    .rich-text-content ul { list-style:disc; padding-left:1.35rem; margin:.5em 0; }
    .rich-text-content ol { list-style:decimal; padding-left:1.35rem; margin:.5em 0; }
    .rich-text-content blockquote { border-left:2px solid var(--accent-color); padding-left:.9rem; margin:.75em 0; font-style:italic; color:var(--text-secondary); }
    .rich-text-content a { color:var(--accent-color); text-decoration:underline; text-underline-offset:3px; }
    .el-gallery-grid { display:grid; align-items:start; }
    .el-carousel-viewport { overflow:hidden; width:100%; }
    .el-carousel-track { display:grid; grid-auto-flow:column; transition:transform .3s ease; }
    .el-carousel-bar { display:flex; align-items:center; justify-content:space-between; gap:.75rem; margin-top:.75rem; }
    .el-carousel-dots { display:flex; align-items:center; gap:.4rem; }
    .el-carousel-dot { height:8px; width:8px; border-radius:999px; background:var(--border-color); transition:all .2s ease; }
    .el-carousel-dot.active { width:22px; background:var(--accent-color); }
    .el-carousel-btn { width:32px; height:32px; border-radius:4px; border:1px solid var(--border-color); display:inline-flex; align-items:center; justify-content:center; }
    .el-accordion { width:100%; max-width:var(--block-width, 100%); border-top:1px solid var(--border-color); }
    .el-acc-item { border-bottom:1px solid var(--border-color); }
    .el-acc-trigger { width:100%; display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:.9rem 0; text-align:left; font-size:14.5px; font-weight:600; }
    .el-acc-arrow { transition:transform .2s ease; font-size:12px; color:var(--text-secondary); }
    .el-acc-item.open .el-acc-arrow { transform:rotate(180deg); }
    .el-acc-body { display:none; padding:0 1.5rem 1rem 0; font-size:13.5px; line-height:1.65; color:var(--text-secondary); white-space:pre-line; }
    .el-acc-item.open .el-acc-body { display:block; }
    .el-tabs { width:100%; max-width:var(--block-width, 100%); display:flex; flex-direction:column; gap:1rem; }
    .el-tabs.is-vertical { display:grid; grid-template-columns:200px 1fr; gap:1.5rem; }
    .el-tabs-list { display:flex; flex-wrap:wrap; gap:1.25rem; border-bottom:1px solid var(--border-color); }
    .el-tabs.is-vertical .el-tabs-list { flex-direction:column; gap:.35rem; border-bottom:0; border-right:1px solid var(--border-color); padding-right:.75rem; }
    .el-tab-btn { padding:.45rem 0 .65rem 0; font-size:13px; color:var(--text-secondary); border-bottom:2px solid transparent; text-align:left; }
    .el-tab-btn.active { color:var(--accent-color); font-weight:600; border-bottom-color:var(--accent-color); }
    .el-tabs.is-vertical .el-tab-btn { border-bottom:0; padding:.45rem .65rem; border-radius:4px; }
    .el-tabs.is-vertical .el-tab-btn.active { background:var(--surface-color); }
    .el-tab-panel { display:none; }
    .el-tab-panel.active { display:block; }
    .el-map-wrap { width:100%; border:1px solid var(--border-color); border-radius:4px; overflow:hidden; background:var(--surface-color); }
    .el-map-wrap iframe { width:100%; height:100%; border:0; display:block; }
    .el-map-foot { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:.5rem; margin-top:.45rem; font-size:12px; color:var(--text-secondary); }
    .el-form-box { width:100%; max-width:var(--block-width, 680px); padding:1.5rem; background:var(--surface-color); border:1px solid var(--border-color); border-radius:4px; }
    .el-form-grid { display:grid; grid-template-columns:1fr 1fr; gap:.75rem; }
    .el-form-field { width:100%; padding:.55rem .75rem; border:1px solid var(--border-color); border-radius:4px; background:var(--bg-color); color:var(--text-primary); font-family:inherit; font-size:13.5px; }
    .el-form-label { display:block; font-size:12px; color:var(--text-secondary); margin-bottom:.25rem; }
    .el-video-wrap { position:relative; width:100%; aspect-ratio:16/9; background:#111; border-radius:4px; overflow:hidden; border:1px solid var(--border-color); }
    .el-video-wrap iframe, .el-video-wrap video { position:absolute; inset:0; width:100%; height:100%; border:0; }
    .el-divider { width:100%; min-height:var(--spacer-h, 40px); display:flex; align-items:center; gap:.9rem; color:var(--divider-color, var(--border-color)); }
    .el-divider.align-left { justify-content:flex-start; }
    .el-divider.align-center { justify-content:center; }
    .el-divider.align-right { justify-content:flex-end; }
    .el-divider-line { flex:1; height:0; border-top:1px solid currentColor; }
    .el-divider-line.dashed { border-top-style:dashed; }
    .el-divider-line.dotted { border-top-style:dotted; border-top-width:2px; }
    .el-divider-line.double { border-top-style:double; border-top-width:3px; }
    .el-divider-line.short { flex:0 0 96px; border-top-width:2px; }
    .el-divider-glyph { font-size:15px; line-height:1; letter-spacing:.12em; color:var(--divider-glyph-color, var(--text-primary)); flex-shrink:0; }
    .el-divider-label { font-size:11px; letter-spacing:.08em; text-transform:uppercase; color:var(--divider-label-color, var(--text-secondary)); flex-shrink:0; }
    .media-callout { width:100%; max-width:var(--block-width, 100%); padding:1.35rem 1.65rem; background:var(--surface-color); border-radius:4px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; }
    .callout-link { padding:.55rem 1.05rem; border:1px solid var(--accent-color); color:var(--accent-color); border-radius:4px; font-size:12.5px; font-weight:500; display:inline-flex; align-items:center; }
    .bio-grid { display:grid; grid-template-columns:1.2fr 1fr; gap:2.5rem; margin-top:2rem; }
    .bio-top-split { display:grid; grid-template-columns:1fr 240px; gap:2.25rem; align-items:start; margin-bottom:2rem; }
    .bio-top-split.portrait-left { grid-template-columns:240px 1fr; }
    .bio-top-split.portrait-left .bio-portrait-wrap { order:1; }
    .bio-top-split.portrait-left .bio-head-wrap { order:2; }
    .bio-top-split.no-portrait { grid-template-columns:1fr; }
    .bio-portrait-wrap { display:flex; flex-direction:column; }
    .bio-portrait-frame { width:100%; background:var(--surface-color); border:1px solid var(--border-color); border-radius:4px; overflow:hidden; }
    .bio-portrait-frame img, .bio-portrait-frame svg { width:100%; height:var(--img-height, auto); object-fit:cover; display:block; }
    .bio-block h2 { font-size:12px; font-weight:600; color:var(--text-secondary); margin-bottom:1rem; }
    .bio-block p { margin-bottom:1rem; line-height:1.7; white-space:pre-line; }
    .contact-list { list-style:none; display:flex; flex-direction:column; gap:.65rem; }
    .contact-list li { display:flex; justify-content:space-between; gap:1rem; border-bottom:1px solid var(--border-color); padding-bottom:.5rem; }
    .contact-list a { color:var(--accent-color); }
    .cv-section { margin-top:2.5rem; padding-top:1.75rem; border-top:1px solid var(--border-color); }
    .cv-section h2 { font-size:12px; font-weight:600; color:var(--text-secondary); margin-bottom:1rem; }
    .cv-list { list-style:none; display:flex; flex-direction:column; gap:.75rem; }
    .cv-list li { display:grid; grid-template-columns:130px 1fr; gap:1.25rem; border-bottom:1px solid var(--border-color); padding-bottom:.65rem; align-items:baseline; }
    .cv-period { font-size:12px; color:var(--text-secondary); font-variant-numeric:tabular-nums; }
    .cv-role { font-weight:600; font-size:13.5px; }
    .cv-org { font-size:12.5px; color:var(--text-secondary); }
    .index-section { max-width:var(--max-width); margin:0 auto var(--page-bottom-gap) auto; padding-top:2rem; border-top:1px solid var(--border-color); }
    .index-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem; }
    .index-label { font-size:12.5px; color:var(--text-secondary); }
    .project-index { display:grid; grid-template-columns:repeat(4, 1fr); gap:2rem 1.25rem; align-items:start; }
    .project-index.layout-cols-3 { grid-template-columns:repeat(3, 1fr); gap:2.25rem 1.5rem; }
    .project-index.layout-cols-2 { grid-template-columns:repeat(2, 1fr); gap:2.5rem 2rem; }
    .project-index.layout-list { grid-template-columns:1fr; gap:.85rem; }
    .project-index.layout-list .project-card { flex-direction:row; align-items:center; justify-content:space-between; border-bottom:1px solid var(--border-color); padding-bottom:.85rem; }
    .project-index.layout-list .card-select-btn { display:flex; align-items:center; gap:1.15rem; text-align:left; }
    .project-index.layout-list .card-thumb { width:96px; flex-shrink:0; }
    .project-card { text-align:left; display:flex; flex-direction:column; gap:.55rem; }
    .project-card.is-hidden { display:none; }
    .card-thumb { width:100%; background:var(--surface-color); border-radius:3px; overflow:hidden; border:1px solid var(--border-color); }
    .card-thumb img, .card-thumb svg { width:100%; height:var(--img-height, auto); object-fit:cover; display:block; }
    .card-title { font-size:13.5px; font-weight:600; margin-top:.55rem; }
    .project-card.active-project .card-title::before { content:"• "; color:var(--accent-color); }
    .card-tags { display:flex; flex-wrap:wrap; gap:.35rem; font-size:11.5px; color:var(--text-secondary); }
    .tag-link { cursor:pointer; }
    .tag-link:hover, .tag-link.active-tag { color:var(--accent-color); text-decoration:underline; }
    .site-footer { max-width:var(--max-width); margin:0 auto; padding:1.75rem 0; border-top:1px solid var(--text-primary); border-bottom:1px solid var(--text-primary); display:grid; grid-template-columns:220px 1fr; gap:2.25rem; align-items:center; font-size:12.5px; color:var(--text-secondary); }
    .footer-media-box { width:100%; background:var(--surface-color); border:1px solid var(--border-color); border-radius:3px; overflow:hidden; }
    .footer-media-box img, .footer-media-box svg { width:100%; height:var(--img-height, auto); object-fit:cover; display:block; }
    .footer-text-box { display:flex; flex-direction:column; gap:.4rem; }
    .footer-title-line { font-size:13.5px; font-weight:600; color:var(--text-primary); }
    .lb-overlay { position:fixed; inset:0; background:rgba(12,12,13,.94); z-index:2000; display:none; flex-direction:column; justify-content:space-between; padding:1.5rem; color:#fff; }
    .lb-overlay.open { display:flex; }
    .lb-top { display:flex; justify-content:space-between; align-items:center; font-size:12px; color:rgba(255,255,255,.75); }
    .lb-stage { flex:1; display:flex; align-items:center; justify-content:center; position:relative; min-height:0; padding:1rem 2.75rem; }
    .lb-stage img { max-width:100%; max-height:78vh; object-fit:contain; border-radius:3px; }
    .lb-nav { position:absolute; top:50%; transform:translateY(-50%); color:#fff; background:rgba(255,255,255,.14); border-radius:999px; width:38px; height:38px; display:flex; align-items:center; justify-content:center; font-size:16px; }
    .lb-prev { left:.25rem; } .lb-next { right:.25rem; }
    .lb-cap { text-align:center; font-size:13px; color:rgba(255,255,255,.85); }
    .el-container { display:grid; width:100%; max-width:var(--block-width, 100%); }
    .el-container-box { display:flex; flex-direction:column; min-width:0; }
    .el-cs { width:100%; max-width:var(--block-width, 100%); container-type:inline-size; overflow-wrap:break-word; }
    .el-cs-list { border-top:1px solid var(--border-color); }
    .el-cs-row { border-bottom:1px solid var(--border-color); }
    .el-cs-row-trigger { width:100%; display:flex; flex-direction:column; align-items:flex-start; gap:.75rem; padding:1.1rem 0; text-align:left; }
    .el-cs-eyebrow { font-size:11px; text-transform:uppercase; letter-spacing:.08em; color:var(--text-secondary); margin-bottom:.25rem; }
    .el-cs-title { font-family:var(--font-display); font-size:17.5px; font-weight:var(--heading-weight); letter-spacing:var(--heading-letter-spacing); line-height:1.25; color:var(--text-primary); }
    .el-cs-summary { font-size:13.5px; color:var(--text-secondary); margin-top:.3rem; line-height:1.55; max-width:68ch; }
    .el-cs-cta { flex-shrink:0; display:inline-flex; align-items:center; gap:.4rem; font-size:12px; font-weight:500; color:var(--accent-color); padding:.35rem .7rem; border:1px solid var(--border-color); border-radius:4px; white-space:nowrap; }
    .el-cs-chev { display:inline-block; transition:transform .2s ease; }
    .el-cs-row.open .el-cs-chev { transform:rotate(180deg); }
    .el-cs-row-panel { display:none; padding:.25rem 0 1.5rem 0; }
    .el-cs-row.open .el-cs-row-panel { display:block; }
    .el-cs-grid { display:grid; grid-template-columns:minmax(0, 1fr); gap:1rem; }
    .el-cs-card { display:flex; flex-direction:column; justify-content:space-between; gap:1rem; padding:1.15rem; border:1px solid var(--border-color); border-radius:4px; background:var(--surface-color); text-align:left; transition:border-color .18s ease; }
    .el-cs-card:hover, .el-cs-card.active { border-color:var(--accent-color); }
    .el-cs-card-thumb { width:100%; aspect-ratio:16/10; border-radius:3px; overflow:hidden; border:1px solid var(--border-color); background:var(--bg-color); margin-bottom:.75rem; }
    .el-cs-card-thumb img { width:100%; height:100%; object-fit:cover; display:block; }
    .el-cs-grid-panel { display:none; margin-top:1rem; padding:1.25rem; border:1px solid var(--border-color); border-radius:4px; background:var(--surface-color); }
    .el-cs-grid-panel.open { display:block; }
    .el-cs-grid-panel-head { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; padding-bottom:.9rem; margin-bottom:1.15rem; border-bottom:1px solid var(--border-color); }
    .el-cs-detail { display:grid; grid-template-columns:minmax(0, 1fr); gap:1.25rem; align-items:start; }
    .el-cs-meta { border-top:1px solid var(--border-color); }
    .el-cs-meta-row { padding:.6rem 0; border-bottom:1px solid var(--border-color); display:flex; flex-direction:column; gap:.15rem; }
    .el-cs-meta-row dt { font-size:10.5px; text-transform:uppercase; letter-spacing:.08em; color:var(--text-secondary); }
    .el-cs-meta-row dd { font-size:13px; color:var(--text-primary); font-weight:500; }
    .el-cs-content-col { display:flex; flex-direction:column; gap:1rem; min-width:0; }
    .el-cs-modal-overlay { position:fixed; inset:0; z-index:1600; background:rgba(12,12,13,.62); backdrop-filter:blur(3px); display:none; align-items:center; justify-content:center; padding:1.25rem; }
    .el-cs-modal-overlay.open { display:flex; }
    .el-cs-modal-sheet { width:100%; max-width:960px; max-height:90vh; background:var(--bg-color); color:var(--text-primary); border:1px solid var(--border-color); border-radius:6px; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 24px 60px rgba(0,0,0,.28); }
    .el-cs-modal-head { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; padding:1.15rem 1.5rem; border-bottom:1px solid var(--border-color); flex-shrink:0; }
    .el-cs-modal-title { font-family:var(--font-display); font-size:22px; font-weight:var(--heading-weight); letter-spacing:var(--heading-letter-spacing); line-height:1.2; }
    .el-cs-modal-controls { display:flex; align-items:center; gap:.45rem; flex-shrink:0; }
    .el-cs-modal-btn { width:32px; height:32px; border:1px solid var(--border-color); border-radius:4px; display:inline-flex; align-items:center; justify-content:center; font-size:14px; color:var(--text-primary); }
    .el-cs-modal-body { flex:1; overflow-y:auto; padding:1.5rem; container-type:inline-size; }
    @container (min-width:520px) { .el-cs-row-trigger { flex-direction:row; align-items:center; justify-content:space-between; gap:1.5rem; } }
    @container (min-width:580px) { .el-cs-detail { grid-template-columns:var(--cs-meta-w, 240px) minmax(0, 1fr); gap:2rem; } .el-cs-meta-col.is-sticky { position:sticky; top:1rem; } }
    @container (min-width:480px) { .el-cs-grid.cols-2, .el-cs-grid.cols-3 { grid-template-columns:repeat(2, minmax(0, 1fr)); } }
    @container (min-width:720px) { .el-cs-grid.cols-3 { grid-template-columns:repeat(3, minmax(0, 1fr)); } }
    .el-code-wrap { width:100%; max-width:var(--block-width, 100%); }
    .el-code-box { width:100%; border-radius:6px; border:1px solid #272930; overflow:hidden; }
    .el-code-dark { background:#141518; color:#e6e7ea; border-color:#272930; }
    .el-code-dark .el-code-head { background:#1b1d22; border-bottom:1px solid #272930; color:#a1a6b3; }
    .el-code-dark .el-code-nums { color:#5c6375; border-right:1px solid #23262e; }
    .el-code-dark .el-code-copy { border:1px solid #353844; color:#e6e7ea; }
    .el-code-dark .tok-comment { color:#7d8699; font-style:italic; }
    .el-code-dark .tok-string { color:#98d4a2; }
    .el-code-dark .tok-keyword { color:#93c5fd; font-weight:500; }
    .el-code-dark .tok-builtin { color:#f6c97a; }
    .el-code-dark .tok-number { color:#f0a986; }
    .el-code-light { background:var(--surface-color); color:var(--text-primary); border-color:var(--border-color); }
    .el-code-light .el-code-head { background:var(--bg-color); border-bottom:1px solid var(--border-color); color:var(--text-secondary); }
    .el-code-light .el-code-nums { color:var(--text-secondary); opacity:.55; border-right:1px solid var(--border-color); }
    .el-code-light .el-code-copy { border:1px solid var(--border-color); color:var(--text-primary); }
    .el-code-light .tok-comment { color:#6b7280; font-style:italic; }
    .el-code-light .tok-string { color:#15803d; }
    .el-code-light .tok-keyword { color:#1d4ed8; font-weight:500; }
    .el-code-light .tok-builtin { color:#b45309; }
    .el-code-light .tok-number { color:#c2410c; }
    .el-code-head { display:flex; align-items:center; justify-content:space-between; gap:.75rem; padding:.5rem .9rem; font-size:11.5px; }
    .el-code-title { font-family:"IBM Plex Mono",ui-monospace,monospace; font-weight:500; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .el-code-meta { display:flex; align-items:center; gap:.55rem; flex-shrink:0; }
    .el-code-lang { font-size:10.5px; text-transform:uppercase; letter-spacing:.06em; opacity:.75; }
    .el-code-copy { border-radius:4px; padding:.2rem .55rem; font-size:10.5px; font-weight:500; }
    .el-code-scroll { overflow:auto; }
    .el-code-grid { display:flex; min-width:100%; font-family:"IBM Plex Mono",ui-monospace,SFMono-Regular,Menlo,monospace; font-size:12.5px; line-height:1.65; }
    .el-code-nums { user-select:none; text-align:right; padding:.85rem .75rem; font-variant-numeric:tabular-nums; flex-shrink:0; }
    .el-code-pre { margin:0; padding:.85rem 1rem; flex:1; tab-size:2; white-space:pre; font-family:inherit; }
    @media (min-width:1024px) { .hide-on-desktop { display:none !important; } }
    @media (min-width:640px) and (max-width:1023px) { .hide-on-tablet { display:none !important; } }
    @media (max-width:639px) { .hide-on-mobile { display:none !important; } }
    @media (max-width:820px) { .project-index,.project-index.layout-cols-3,.project-index.layout-cols-2 { grid-template-columns:repeat(2,1fr); } .project-index.layout-list { grid-template-columns:1fr; } .media-row-2,.el-grid,.el-container,.el-gallery-grid,.el-tabs.is-vertical,.el-form-grid,.el-cs-detail,.el-cs-grid.cols-2,.el-cs-grid.cols-3,.bio-grid,.bio-top-split,.home-hero.layout-split,.home-hero.layout-wireframe,.site-footer { grid-template-columns:1fr !important; } .el-cs-meta-col.is-sticky { position:static; } .home-hero.layout-wireframe.media-right .home-media-col,.home-hero.layout-wireframe.media-right .home-wireframe-content,.bio-top-split.portrait-left .bio-portrait-wrap,.bio-top-split.portrait-left .bio-head-wrap { order:unset; } .bio-portrait-wrap { max-width:240px; } .cv-list li { grid-template-columns:1fr; gap:.25rem; } }
    @media (max-width:520px) { .project-index,.project-index.layout-cols-3,.project-index.layout-cols-2 { grid-template-columns:1fr; } }
  </style>
</head>
<body>
  <header class="site-header">
    <button type="button" class="brand-title" id="btn-home">${escapeHtml(publicData.siteTitle)}</button>
    <nav class="top-nav" id="top-nav"></nav>
  </header>
  <main id="project-stage" class="project-stage"></main>
  <section class="index-section" id="index-section" hidden>
    <div class="index-header"><span class="index-label" id="index-status"></span><button type="button" id="btn-reset-filter" style="font-size:12px;text-decoration:underline;color:var(--accent-color);" hidden>Mostra tutti</button></div>
    <div class="project-index layout-${escapeHtml(t.gridLayout || 'cols-4')}" id="project-grid"></div>
  </section>
  <footer class="site-footer">
    <div class="footer-media-box" style="${footerBoxStyle}">${footerVisual}</div>
    <div class="footer-text-box"><div class="footer-title-line">${escapeHtml(publicData.footerCopy)}</div><div>${escapeHtml(publicData.footerNote)}</div></div>
  </footer>
  <div class="el-cs-modal-overlay" id="cs-modal" role="dialog" aria-modal="true" aria-labelledby="cs-modal-title"><div class="el-cs-modal-sheet"><div class="el-cs-modal-head"><div style="min-width:0;"><div class="el-cs-eyebrow" id="cs-modal-eyebrow"></div><h2 class="el-cs-modal-title" id="cs-modal-title"></h2></div><div class="el-cs-modal-controls"><button type="button" class="el-cs-modal-btn" id="cs-prev" aria-label="Precedente">←</button><span id="cs-counter" style="font-size:11.5px;color:var(--text-secondary);font-variant-numeric:tabular-nums;"></span><button type="button" class="el-cs-modal-btn" id="cs-next" aria-label="Successivo">→</button><button type="button" class="el-cs-modal-btn" id="cs-close" aria-label="Chiudi">✕</button></div></div><div class="el-cs-modal-body" id="cs-modal-body"></div></div></div>
  <div class="lb-overlay" id="lb-overlay"><div class="lb-top"><span id="lb-count"></span><button type="button" id="lb-close" style="color:#fff;font-size:20px;">✕</button></div><div class="lb-stage"><button type="button" class="lb-nav lb-prev" id="lb-prev">←</button><img id="lb-img" src="" alt=""><button type="button" class="lb-nav lb-next" id="lb-next">→</button></div><div class="lb-cap" id="lb-cap"></div></div>
  <script>
    const DATA = ${embeddedData};
    const FONT_MAP = ${fontMapJson};
    const HEADING_SIZES = { h1:'calc(2.15rem * var(--heading-scale,1))', h2:'calc(1.6rem * var(--heading-scale,1))', h3:'calc(1.25rem * var(--heading-scale,1))', h4:'calc(1.05rem * var(--heading-scale,1))', h5:'calc(0.95rem * var(--heading-scale,1))', h6:'calc(0.85rem * var(--heading-scale,1))' };
    const SHADOW_MAP = { sm:'0 1px 4px rgba(0,0,0,.07)', md:'0 8px 24px rgba(0,0,0,.10)', lg:'0 18px 44px rgba(0,0,0,.16)' };
    let state = { view: 'home', projectIndex: 0, pageIndex: 0, activeTag: null, lb: [], lbIdx: 0, csBlocks: [], csModalBlockIdx: -1, csModalItemIdx: -1, codeSnippets: [] };
    const stageEl = document.getElementById('project-stage'), indexSecEl = document.getElementById('index-section'), gridEl = document.getElementById('project-grid'), statusEl = document.getElementById('index-status'), resetBtn = document.getElementById('btn-reset-filter'), navEl = document.getElementById('top-nav');
    const esc = s => s == null ? '' : String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
    const safeHref = u => { if (!u) return ''; const v = String(u).trim(); if (v.startsWith('#')) return v; if (v.startsWith('data:image/')) return v; if (/^(https?:|mailto:|tel:|\\/|\\.\\/|\\.\\.\\/)/i.test(v)) return v; if (!v.includes(':')) return v; return '#'; };
    const visual = (url, svg, alt, click) => { const c = safeHref(url); return c ? '<img src="' + esc(c) + '" alt="' + esc(alt || '') + '" loading="lazy"' + (click ? ' data-lb="' + esc(c) + '"' : '') + '>' : (svg || ''); };
    const frameStyle = (aspect, maxHeight, imgFit) => {
      const fit = esc(imgFit || 'cover');
      const mh = Number(maxHeight);
      if (mh > 0) return '--img-height:' + mh + 'px;--img-fit:' + fit + ';';
      if (aspect && aspect !== 'auto') return 'aspect-ratio:' + esc(aspect) + ';--img-height:100%;--img-fit:' + fit + ';';
      return '--img-height:auto;--img-fit:' + fit + ';';
    };
    const buildOsmUrl = (lat, lng, zoom) => {
      const z = Math.max(3, Math.min(18, Number(zoom) || 13));
      const d = 180 / Math.pow(2, z + 1);
      const la = Number(lat) || 41.9028, ln = Number(lng) || 12.4964;
      const bbox = [ln - d, la - d * 0.65, ln + d, la + d * 0.65].map(n => n.toFixed(5)).join('%2C');
      return 'https://www.openstreetmap.org/export/embed.html?bbox=' + bbox + '&layer=mapnik&marker=' + la.toFixed(5) + '%2C' + ln.toFixed(5);
    };
    const wrapBlockSurface = (bl, innerHtml) => {
      if (!innerHtml) return '';
      const adv = bl.advanced || {};
      const st = bl.style || {};
      const m = adv.margin || {};
      const p = adv.padding || {};
      const mt = m.top != null ? Number(m.top) : (bl.marginTop != null && bl.marginTop !== '' ? Number(bl.marginTop) : 0);
      const mr = m.right != null ? Number(m.right) : 0;
      const mb = m.bottom != null ? Number(m.bottom) : (bl.marginBottom != null && bl.marginBottom !== '' ? Number(bl.marginBottom) : 0);
      const ml = m.left != null ? Number(m.left) : 0;
      const outerS = (mt ? 'margin-top:' + mt + 'px;' : '') + (mr ? 'margin-right:' + mr + 'px;' : '') + (mb ? 'margin-bottom:' + mb + 'px;' : '') + (ml ? 'margin-left:' + ml + 'px;' : '');
      const surf = [];
      if (p.top) surf.push('padding-top:' + Number(p.top) + 'px');
      if (p.right) surf.push('padding-right:' + Number(p.right) + 'px');
      if (p.bottom) surf.push('padding-bottom:' + Number(p.bottom) + 'px');
      if (p.left) surf.push('padding-left:' + Number(p.left) + 'px');
      if (st.textColor) surf.push('color:' + esc(st.textColor));
      const ty = st.typography || {};
      if (ty.fontFamily && FONT_MAP[ty.fontFamily]) surf.push('font-family:' + FONT_MAP[ty.fontFamily]);
      if (ty.fontSize) surf.push('font-size:' + Number(ty.fontSize) + (ty.fontSizeUnit || 'px'));
      if (ty.fontWeight) surf.push('font-weight:' + esc(ty.fontWeight));
      if (ty.textTransform && ty.textTransform !== 'none') surf.push('text-transform:' + esc(ty.textTransform));
      if (ty.lineHeight) surf.push('line-height:' + Number(ty.lineHeight));
      if (ty.letterSpacing != null && ty.letterSpacing !== 0) surf.push('letter-spacing:' + Number(ty.letterSpacing) + 'em');
      const bg = st.background || {};
      let bgVid = '', bgOv = '';
      if (bg.type === 'color' && bg.color) surf.push('background-color:' + esc(bg.color));
      else if (bg.type === 'gradient') surf.push('background-image:linear-gradient(' + (Number(bg.gradientAngle) || 135) + 'deg,' + esc(bg.gradientFrom || '#f4f4f3') + ',' + esc(bg.gradientTo || '#e5e7eb') + ')');
      else if (bg.type === 'image' && bg.imageUrl) { surf.push('background-image:url("' + esc(safeHref(bg.imageUrl)) + '");background-size:cover;background-position:center;overflow:hidden'); if (bg.overlayOpacity > 0) bgOv = '<div class="block-bg-overlay" style="background:rgba(0,0,0,' + Number(bg.overlayOpacity) + ');"></div>'; }
      else if (bg.type === 'video' && bg.videoUrl) { surf.push('overflow:hidden'); bgVid = '<video class="block-bg-video" src="' + esc(safeHref(bg.videoUrl)) + '" autoplay muted loop playsinline></video>'; if (bg.overlayOpacity > 0) bgOv = '<div class="block-bg-overlay" style="background:rgba(0,0,0,' + Number(bg.overlayOpacity) + ');"></div>'; }
      const bd = st.border || {};
      if (bd.style && bd.style !== 'none') surf.push('border:' + (Number(bd.width) || 1) + 'px ' + esc(bd.style) + ' ' + esc(bd.color || 'var(--border-color)'));
      if (bd.radius) surf.push('border-radius:' + Number(bd.radius) + 'px;overflow:hidden');
      if (bd.shadow && SHADOW_MAP[bd.shadow]) surf.push('box-shadow:' + SHADOW_MAP[bd.shadow]);
      const cls = ['block-wrap'];
      if (adv.hideDesktop) cls.push('hide-on-desktop');
      if (adv.hideTablet) cls.push('hide-on-tablet');
      if (adv.hideMobile) cls.push('hide-on-mobile');
      if (adv.motion && adv.motion !== 'none') cls.push('el-motion', 'motion-' + esc(adv.motion), 'motion-hidden');
      return '<div class="' + cls.join(' ') + '"' + (outerS ? ' style="' + outerS + '"' : '') + '><div class="block-surface"' + (surf.length ? ' style="' + surf.join(';') + '"' : '') + '>' + bgVid + bgOv + '<div class="block-surface-inner">' + innerHtml + '</div></div></div>';
    };
    const renderActionBtn = (btn) => {
      const variant = ['accent','solid','outline','ghost'].includes(btn.variant) ? btn.variant : 'accent';
      const size = ['sm','md','lg'].includes(btn.size) ? btn.size : 'md';
      const sym = btn.symbol ? '<span>' + esc(btn.symbol) + '</span>' : '';
      const rawUrl = String(btn.url || '').trim();
      const cls = 'el-btn el-btn--' + variant + ' el-btn--' + size;
      const customS = [btn.customBg ? 'background:' + esc(btn.customBg) + ';border-color:' + esc(btn.customBg) : '', btn.customColor ? 'color:' + esc(btn.customColor) : '', typeof btn.borderRadius === 'number' ? 'border-radius:' + btn.borderRadius + 'px' : ''].filter(Boolean).join(';');
      const sAttr = customS ? ' style="' + customS + '"' : '';
      if (rawUrl.startsWith('#')) {
        return '<button type="button" class="' + cls + '"' + sAttr + ' data-nav-hash="' + esc(rawUrl) + '"><span>' + esc(btn.label || 'Bottone') + '</span>' + sym + '</button>';
      }
      const href = safeHref(rawUrl) || '#';
      const target = btn.newTab && /^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
      return '<a href="' + esc(href) + '"' + target + ' class="' + cls + '"' + sAttr + '><span>' + esc(btn.label || 'Bottone') + '</span>' + sym + '</a>';
    };
    const renderSpacerBlock = (bl) => {
      const h = Number(bl.height) || 40;
      const align = ['left','center','right'].includes(bl.align) ? bl.align : 'center';
      const style = bl.lineStyle || (bl.showLine ? 'solid' : 'none');
      const hasGlyph = Boolean(bl.symbol || bl.label);
      const colStyle = bl.useAccentColor ? '--divider-color:var(--accent-color);--divider-glyph-color:var(--accent-color);--divider-label-color:var(--accent-color);' : '';
      if (style === 'none' && !hasGlyph) return '<div class="el-divider" style="--spacer-h:' + h + 'px;"></div>';
      if (style === 'short' && !hasGlyph) return '<div class="el-divider align-' + align + '" style="--spacer-h:' + h + 'px;' + colStyle + '"><span class="el-divider-line short"></span></div>';
      if (style !== 'symbol' && !hasGlyph) return '<div class="el-divider align-' + align + '" style="--spacer-h:' + h + 'px;' + colStyle + '"><span class="el-divider-line ' + esc(style) + '"></span></div>';
      const showLines = bl.showLine !== false && style !== 'none';
      const lineCls = (style === 'dashed' || style === 'dotted' || style === 'double') ? style : '';
      const leftLine = showLines && align !== 'left' ? '<span class="el-divider-line ' + lineCls + '"></span>' : '';
      const rightLine = showLines && align !== 'right' ? '<span class="el-divider-line ' + lineCls + '"></span>' : '';
      const glyphHtml = bl.symbol ? '<span class="el-divider-glyph">' + esc(bl.symbol) + '</span>' : '';
      const labelHtml = bl.label ? '<span class="el-divider-label">' + esc(bl.label) + '</span>' : '';
      return '<div class="el-divider align-' + align + '" style="--spacer-h:' + h + 'px;' + colStyle + '">' + leftLine + glyphHtml + labelHtml + rightLine + '</div>';
    };
    const videoHtml = bl => {
      const u = (bl.videoUrl || '').trim();
      const yt = u.match(/(?:youtube\\.com\\/(?:watch\\?v=|embed\\/|shorts\\/)|youtu\\.be\\/)([a-zA-Z0-9_-]{6,})/);
      if (yt) return '<div class="el-video-wrap"><iframe src="https://www.youtube-nocookie.com/embed/' + esc(yt[1]) + '" allowfullscreen loading="lazy"></iframe></div>';
      const vm = u.match(/vimeo\\.com\\/(?:video\\/)?(\\d+)/);
      if (vm) return '<div class="el-video-wrap"><iframe src="https://player.vimeo.com/video/' + esc(vm[1]) + '" allowfullscreen loading="lazy"></iframe></div>';
      if (/\\.(mp4|webm|ogg)(\\?.*)?$/i.test(u)) return '<div class="el-video-wrap"><video src="' + esc(safeHref(u)) + '" controls playsinline' + (bl.autoplay ? ' autoplay muted' : (bl.muted ? ' muted' : '')) + (bl.loop ? ' loop' : '') + '></video></div>';
      return '';
    };
    const CODE_LANG_LABELS = { 'apps-script':'Google Apps Script', javascript:'JavaScript', typescript:'TypeScript', python:'Python', html:'HTML', css:'CSS', json:'JSON', sql:'SQL', prompt:'Prompt AI', text:'Testo' };
    const CODE_TOK_RE = /(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/|#[^\\n]*|\`(?:\\\\[\\s\\S]|[^\`])*\`|'(?:\\\\.|[^'\\\\])*'|"(?:\\\\.|[^"\\\\])*"|\\b(?:const|let|var|function|return|if|else|for|while|switch|case|break|continue|throw|try|catch|finally|new|async|await|class|extends|import|export|from|default|typeof|instanceof|in|of|true|false|null|undefined|def|elif|pass|None|True|False|SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|JOIN|ORDER|BY|GROUP|AS|AND|OR|NOT)\\b|\\b(?:CalendarApp|SpreadsheetApp|DocumentApp|DriveApp|GmailApp|MailApp|FormApp|SlidesApp|Utilities|Logger|PropertiesService|ScriptApp|UrlFetchApp|HtmlService|ContentService|Date|Math|JSON|Object|Array|String|Number|Boolean|Promise|Error|console)\\b|\\b\\d+(?:\\.\\d+)?\\b)/g;
    const highlightCode = (raw, lang) => {
      const code = String(raw || '');
      if (!code) return '';
      if (lang === 'text' || lang === 'prompt') return esc(code);
      let out = '', last = 0, m;
      CODE_TOK_RE.lastIndex = 0;
      while ((m = CODE_TOK_RE.exec(code)) !== null) {
        if (m.index > last) out += esc(code.slice(last, m.index));
        const tok = m[0];
        let cls = '';
        if (tok.startsWith('//') || tok.startsWith('/*') || (tok.startsWith('#') && lang === 'python')) cls = 'tok-comment';
        else if (tok.startsWith("'") || tok.startsWith('"') || tok.startsWith('\`')) cls = 'tok-string';
        else if (/^\\d/.test(tok)) cls = 'tok-number';
        else if (/^(CalendarApp|SpreadsheetApp|DocumentApp|DriveApp|GmailApp|MailApp|FormApp|SlidesApp|Utilities|Logger|PropertiesService|ScriptApp|UrlFetchApp|HtmlService|ContentService|Date|Math|JSON|Object|Array|String|Number|Boolean|Promise|Error|console)$/.test(tok)) cls = 'tok-builtin';
        else if (!tok.startsWith('#')) cls = 'tok-keyword';
        out += cls ? '<span class="' + cls + '">' + esc(tok) + '</span>' : esc(tok);
        last = m.index + tok.length;
      }
      if (last < code.length) out += esc(code.slice(last));
      return out;
    };
    const renderCodeBox = (cfg) => {
      const raw = String(cfg.code || '');
      const idx = state.codeSnippets.length;
      state.codeSnippets.push(raw);
      const isDark = cfg.theme !== 'light';
      const lang = cfg.language || 'apps-script';
      const langLbl = CODE_LANG_LABELS[lang] || lang;
      const lines = raw.split('\\n');
      const numsHtml = cfg.showLineNumbers !== false ? '<div class="el-code-nums" aria-hidden="true">' + lines.map((_, i) => '<div>' + (i + 1) + '</div>').join('') + '</div>' : '';
      const copyHtml = cfg.showCopyButton !== false ? '<button type="button" class="el-code-copy" data-copy-code="' + idx + '">Copia</button>' : '';
      const mh = Number(cfg.maxHeight);
      const scrollStyle = mh > 0 ? ' style="max-height:' + mh + 'px;"' : '';
      const capHtml = cfg.caption ? '<figcaption class="media-caption">' + esc(cfg.caption) + '</figcaption>' : '';
      return '<figure class="el-code-wrap align-' + esc(cfg.align || 'left') + '" style="--block-width:' + esc(cfg.width || '100%') + ';"><div class="el-code-box ' + (isDark ? 'el-code-dark' : 'el-code-light') + '"><div class="el-code-head"><span class="el-code-title">' + esc(cfg.title || langLbl) + '</span><div class="el-code-meta">' + (cfg.title ? '<span class="el-code-lang">' + esc(langLbl) + '</span>' : '') + copyHtml + '</div></div><div class="el-code-scroll"' + scrollStyle + '><div class="el-code-grid">' + numsHtml + '<pre class="el-code-pre"><code>' + highlightCode(raw, lang) + '</code></pre></div></div></div>' + capHtml + '</figure>';
    };
    const renderCaseStudyDetail = (item, metaW, stickyMeta) => {
      const mw = Math.max(160, Math.min(360, Number(metaW) || 240));
      const metaRows = (item.metadata || []).map(m => '<div class="el-cs-meta-row"><dt>' + esc(m.label) + '</dt><dd>' + esc(m.value) + '</dd></div>').join('');
      const metaHtml = '<aside class="el-cs-meta-col' + (stickyMeta ? ' is-sticky' : '') + '"><dl class="el-cs-meta">' + metaRows + '</dl></aside>';
      const imgUrl = safeHref(item.imageUrl);
      const imgHtml = imgUrl ? '<figure class="media-item"><div class="media-frame"><img src="' + esc(imgUrl) + '" alt="' + esc(item.imageCaption || item.title || '') + '" loading="lazy" data-lb="' + esc(imgUrl) + '"></div>' + (item.imageCaption ? '<figcaption class="media-caption">' + esc(item.imageCaption) + '</figcaption>' : '') + '</figure>' : '';
      const bodyHtml = item.richHtml ? '<div class="rich-text-content">' + item.richHtml + '</div>' : (item.body ? '<p class="el-text-body">' + esc(item.body) + '</p>' : '');
      const codeHtml = item.code && String(item.code).trim() ? renderCodeBox({ title: item.codeTitle || '', language: item.codeLanguage || 'apps-script', code: item.code, theme: 'dark', showLineNumbers: true, showCopyButton: true, maxHeight: 380, width: '100%', align: 'left' }) : '';
      const btnsHtml = (item.buttons && item.buttons.length) ? '<div class="el-buttons-row align-left" style="margin-top:.35rem;">' + item.buttons.map(renderActionBtn).join('') + '</div>' : '';
      return '<div class="el-cs-detail" style="--cs-meta-w:' + mw + 'px;">' + metaHtml + '<div class="el-cs-content-col">' + imgHtml + bodyHtml + codeHtml + btnsHtml + '</div></div>';
    };
    const renderBlocksStream = (blocks) => (blocks || []).map((bl, bIdx) => {
      let inner = '';
      if (bl.type === 'heading') {
        const tag = ['h1','h2','h3','h4','h5','h6'].includes(bl.tag) ? bl.tag : 'h2';
        const col = (bl.style && (bl.style.headingColor || bl.style.textColor)) || (bl.useAccentColor ? 'var(--accent-color)' : '');
        const hasFs = bl.style && bl.style.typography && bl.style.typography.fontSize;
        const hS = (!hasFs ? 'font-size:' + HEADING_SIZES[tag] + ';' : '') + (col ? 'color:' + esc(col) + ';' : '');
        const raw = '<' + tag + ' class="el-heading-tag" style="' + hS + '">' + esc(bl.text) + '</' + tag + '>';
        const link = String(bl.linkUrl || '').trim();
        const body = link ? (link.startsWith('#') ? '<button type="button" data-nav-hash="' + esc(link) + '" style="width:100%;text-align:inherit;">' + raw + '</button>' : '<a href="' + esc(safeHref(link)) + '" target="_blank" rel="noopener noreferrer">' + raw + '</a>') : raw;
        inner = '<div class="el-heading-wrap align-' + esc(bl.align || 'left') + '" style="--block-width:' + esc(bl.width || '100%') + ';">' + body + '</div>';
      } else if (bl.type === 'single') {
        inner = '<figure class="media-item align-' + esc(bl.align || 'left') + '" style="--block-width:' + esc(bl.width || '100%') + ';"><div class="media-frame" style="' + frameStyle(bl.aspect || 'auto', bl.maxHeight, bl.imgFit) + '">' + visual(bl.imageUrl, bl.svg, bl.caption, true) + '</div>' + (bl.caption ? '<figcaption class="media-caption">' + esc(bl.caption) + '</figcaption>' : '') + '</figure>';
      } else if (bl.type === 'pair') {
        const pairGap = bl.gap !== undefined && bl.gap !== '' ? '--pair-gap:' + esc(bl.gap) + ';' : '';
        const l = bl.layout || {};
        const lStyle = (l.direction === 'column' ? 'display:flex;flex-direction:column;' : '') + (l.alignItems ? 'align-items:' + esc(l.alignItems) + ';' : '') + (l.justifyContent ? 'justify-content:' + esc(l.justifyContent) + ';' : '');
        inner = '<div class="media-row-2" style="--row-ratio:' + esc(bl.ratio || '1fr 1fr') + ';' + pairGap + lStyle + '">' + (bl.items || []).map(i => '<figure class="media-item align-' + esc(i.align || 'left') + '" style="--block-width:' + esc(i.width || '100%') + ';"><div class="media-frame" style="' + frameStyle(i.aspect || 'auto', i.maxHeight, i.imgFit) + '">' + visual(i.imageUrl, i.svg, i.caption, true) + '</div>' + (i.caption ? '<figcaption class="media-caption">' + esc(i.caption) + '</figcaption>' : '') + '</figure>').join('') + '</div>';
      } else if (bl.type === 'container') {
        const l = bl.layout || {};
        const isCol = l.direction === 'column';
        const cGap = Number(bl.gap ?? 16);
        const cStyle = '--block-width:' + esc(bl.width || '100%') + ';gap:' + cGap + 'px;' + (isCol ? 'display:flex;flex-direction:column;' : 'grid-template-columns:' + esc(bl.cols || '1fr') + ';') + 'align-items:' + esc(l.alignItems || (bl.equalHeight !== false ? 'stretch' : 'start')) + ';' + (l.justifyContent ? 'justify-content:' + esc(l.justifyContent) + ';' : '');
        const boxesHtml = (bl.columns || []).map(col => {
          const bg = col.bgColor || (col.useSurfaceBg ? 'var(--surface-color)' : 'transparent');
          const bdr = col.bordered !== false ? '1px solid ' + esc(col.borderColor || 'var(--border-color)') : 'none';
          const pad = Number(col.padding ?? 20);
          const ig = Number(col.gap ?? 12);
          const rad = Number(col.borderRadius ?? 6);
          const va = col.verticalAlign || 'flex-start';
          return '<div class="el-container-box" style="background:' + esc(bg) + ';border:' + bdr + ';border-radius:' + rad + 'px;padding:' + pad + 'px;gap:' + ig + 'px;justify-content:' + esc(va) + ';">' + renderBlocksStream(col.blocks || []) + '</div>';
        }).join('');
        inner = '<div class="el-container align-' + esc(bl.align || 'left') + '" style="' + cStyle + '">' + boxesHtml + '</div>';
      } else if (bl.type === 'grid') {
        const gridGap = bl.gap !== undefined && bl.gap !== '' ? '--grid-gap:' + esc(bl.gap) + ';' : '';
        const l = bl.layout || {};
        const lStyle = (l.direction === 'column' ? 'display:flex;flex-direction:column;' : '') + (l.alignItems ? 'align-items:' + esc(l.alignItems) + ';' : '') + (l.justifyContent ? 'justify-content:' + esc(l.justifyContent) + ';' : '');
        inner = '<div class="el-grid" style="--grid-cols:' + esc(bl.cols || '1fr 1fr 1fr') + ';' + gridGap + lStyle + '">' + (bl.items || []).map(i => {
          if (i.kind === 'text') {
            const colBtns = (i.buttons && i.buttons.length) ? '<div class="el-buttons-row align-' + esc(i.align || 'left') + '" style="margin-top:.75rem;">' + i.buttons.map(renderActionBtn).join('') + '</div>' : '';
            return '<div class="el-col">' + (i.heading ? '<h3 class="el-text-heading">' + esc(i.heading) + '</h3>' : '') + '<p class="el-text-body">' + esc(i.text) + '</p>' + colBtns + '</div>';
          }
          return '<div class="el-col"><div class="media-item align-' + esc(i.align || 'left') + '" style="--block-width:' + esc(i.width || '100%') + ';"><div class="media-frame" style="' + frameStyle(i.aspect || 'auto', i.maxHeight, i.imgFit) + '">' + visual(i.imageUrl, i.svg, i.caption, true) + '</div>' + (i.caption ? '<div class="media-caption">' + esc(i.caption) + '</div>' : '') + '</div></div>';
        }).join('') + '</div>';
      } else if (bl.type === 'text') {
        const hCol = bl.style && bl.style.headingColor ? ' style="color:' + esc(bl.style.headingColor) + ';"' : '';
        const bodyHtml = bl.richHtml ? '<div class="rich-text-content">' + bl.richHtml + '</div>' : '<p class="el-text-body">' + esc(bl.text) + '</p>';
        const txtBtns = (bl.buttons && bl.buttons.length) ? '<div class="el-buttons-row align-' + esc(bl.align || 'left') + '" style="margin-top:.85rem;">' + bl.buttons.map(renderActionBtn).join('') + '</div>' : '';
        inner = '<div class="el-text-block align-' + esc(bl.align || 'left') + '" style="--block-width:' + esc(bl.width || '68ch') + ';">' + (bl.heading ? '<h3 class="el-text-heading ' + (bl.accentHeading ? 'is-accent' : '') + '"' + hCol + '>' + esc(bl.heading) + '</h3>' : '') + bodyHtml + txtBtns + '</div>';
      } else if (bl.type === 'gallery') {
        const items = bl.items || [];
        const gap = Number(bl.gap ?? 16);
        const fStyle = frameStyle(bl.aspect || '4/3', '', bl.imgFit || 'cover');
        const cards = items.map(it => '<figure class="media-item"><div class="media-frame" style="' + fStyle + '">' + visual(it.imageUrl, it.svg, it.caption, true) + '</div>' + (it.caption ? '<figcaption class="media-caption">' + esc(it.caption) + '</figcaption>' : '') + '</figure>').join('');
        if (bl.displayMode === 'carousel') {
          const pv = Math.max(1, Math.min(3, Number(bl.slidesPerView) || 1));
          const maxI = Math.max(0, items.length - pv);
          const colCss = pv === 1 ? '100%' : 'calc((100% - ' + ((pv - 1) * gap) + 'px) / ' + pv + ')';
          const dots = maxI > 0 ? Array.from({ length: maxI + 1 }).map((_, di) => '<button type="button" class="el-carousel-dot' + (di === 0 ? ' active' : '') + '" data-car-dot="' + di + '" aria-label="Slide ' + (di + 1) + '"></button>').join('') : '';
          inner = '<div class="el-carousel" data-car-idx="0" data-car-pv="' + pv + '" data-car-gap="' + gap + '" data-car-max="' + maxI + '"><div class="el-carousel-viewport"><div class="el-carousel-track" style="grid-auto-columns:' + colCss + ';gap:' + gap + 'px;">' + cards + '</div></div>' + (maxI > 0 ? '<div class="el-carousel-bar"><div class="el-carousel-dots">' + dots + '</div><div style="display:flex;gap:.35rem;"><button type="button" class="el-carousel-btn" data-car-nav="-1" aria-label="Precedente">←</button><button type="button" class="el-carousel-btn" data-car-nav="1" aria-label="Successiva">→</button></div></div>' : '') + '</div>';
        } else {
          const cols = Math.max(1, Math.min(5, Number(bl.columns) || 3));
          inner = '<div class="el-gallery-grid" style="grid-template-columns:repeat(' + cols + ',minmax(0,1fr));gap:' + gap + 'px;">' + cards + '</div>';
        }
      } else if (bl.type === 'accordion') {
        const allowM = bl.allowMultiple ? '1' : '0';
        inner = '<div class="el-accordion align-' + esc(bl.align || 'left') + '" data-acc-multi="' + allowM + '" style="--block-width:' + esc(bl.width || '100%') + ';">' + (bl.items || []).map((it, idx) => '<div class="el-acc-item' + (bl.firstOpen !== false && idx === 0 ? ' open' : '') + '"><button type="button" class="el-acc-trigger"><span>' + esc(it.title) + '</span><span class="el-acc-arrow">▾</span></button><div class="el-acc-body">' + esc(it.content) + '</div></div>').join('') + '</div>';
      } else if (bl.type === 'tabs') {
        const isV = bl.orientation === 'vertical';
        const items = bl.items || [];
        inner = '<div class="el-tabs align-' + esc(bl.align || 'left') + (isV ? ' is-vertical' : '') + '" style="--block-width:' + esc(bl.width || '100%') + ';"><div class="el-tabs-list" role="tablist">' + items.map((it, idx) => '<button type="button" class="el-tab-btn' + (idx === 0 ? ' active' : '') + '" data-tab-idx="' + idx + '">' + esc(it.label) + '</button>').join('') + '</div><div>' + items.map((it, idx) => '<div class="el-tab-panel' + (idx === 0 ? ' active' : '') + '" data-tab-panel="' + idx + '">' + (it.title ? '<h4 class="el-text-heading">' + esc(it.title) + '</h4>' : '') + '<p class="el-text-body" style="color:var(--text-secondary);">' + esc(it.content) + '</p></div>').join('') + '</div></div>';
      } else if (bl.type === 'map') {
        const custom = String(bl.customEmbedUrl || '').trim();
        const src = /^https?:\\/\\//i.test(custom) ? custom : buildOsmUrl(bl.lat, bl.lng, bl.zoom);
        const ext = 'https://www.openstreetmap.org/?mlat=' + (Number(bl.lat) || 41.9028) + '&mlon=' + (Number(bl.lng) || 12.4964) + '#map=' + (Number(bl.zoom) || 13) + '/' + (Number(bl.lat) || 41.9028) + '/' + (Number(bl.lng) || 12.4964);
        inner = '<figure class="media-item align-' + esc(bl.align || 'left') + '" style="--block-width:' + esc(bl.width || '100%') + ';"><div class="el-map-wrap" style="height:' + Math.max(180, Number(bl.height) || 360) + 'px;"><iframe src="' + esc(src) + '" title="' + esc(bl.address || 'Mappa') + '" loading="lazy"></iframe></div><div class="el-map-foot"><span>' + esc(bl.caption || bl.address || '') + '</span><a href="' + esc(ext) + '" target="_blank" rel="noopener noreferrer" style="color:var(--accent-color);text-decoration:underline;">Apri mappa ↗</a></div></figure>';
      } else if (bl.type === 'form') {
        const compact = bl.preset === 'newsletter' && !bl.showName && !bl.showMessage;
        const fAttr = 'data-form-block="' + bIdx + '" data-to="' + esc(bl.recipientEmail || '') + '" data-endpoint="' + esc(bl.endpointUrl || '') + '" data-success="' + esc(bl.successMessage || 'Grazie! Messaggio inviato.') + '" data-title="' + esc(bl.title || '') + '"';
        const fields = compact
          ? '<div style="display:flex;gap:.5rem;flex-wrap:wrap;"><input class="el-form-field" style="flex:1;min-width:180px;" type="email" name="email" required placeholder="La tua email..."><button type="submit" class="btn-primary">' + esc(bl.submitLabel || 'Iscriviti') + '</button></div>'
          : '<div class="el-form-grid" style="' + (bl.showName ? '' : 'grid-template-columns:1fr;') + '">' + (bl.showName ? '<div><label class="el-form-label">Nome</label><input class="el-form-field" type="text" name="name" placeholder="Il tuo nome"></div>' : '') + '<div><label class="el-form-label">Email *</label><input class="el-form-field" type="email" name="email" required placeholder="nome@esempio.it"></div></div>' + (bl.showSubject ? '<div style="margin-top:.75rem;"><label class="el-form-label">Oggetto</label><input class="el-form-field" type="text" name="subject" placeholder="Oggetto"></div>' : '') + (bl.showMessage ? '<div style="margin-top:.75rem;"><label class="el-form-label">Messaggio</label><textarea class="el-form-field" name="message" rows="4" placeholder="Scrivi il tuo messaggio..."></textarea></div>' : '') + (bl.showPrivacy ? '<label style="display:flex;align-items:flex-start;gap:.5rem;margin-top:.75rem;font-size:12px;color:var(--text-secondary);"><input type="checkbox" name="privacy" required style="margin-top:3px;"><span>Acconsento al trattamento dei dati per rispondere alla mia richiesta.</span></label>' : '') + '<div style="margin-top:.85rem;"><button type="submit" class="btn-primary">' + esc(bl.submitLabel || 'Invia messaggio') + '</button></div>';
        inner = '<div class="el-form-box align-' + esc(bl.align || 'left') + '" style="--block-width:' + esc(bl.width || '680px') + ';">' + (bl.title ? '<h3 class="el-text-heading">' + esc(bl.title) + '</h3>' : '') + (bl.subtitle ? '<p style="font-size:13px;color:var(--text-secondary);margin-bottom:1rem;">' + esc(bl.subtitle) + '</p>' : '') + '<form class="el-form" ' + fAttr + '>' + fields + '<div class="el-form-msg" style="margin-top:.75rem;font-size:13px;font-weight:500;"></div></form></div>';
      } else if (bl.type === 'buttons') {
        const l = bl.layout || {};
        const lStyle = (l.direction === 'column' ? 'flex-direction:column;' : '') + (l.justifyContent ? 'justify-content:' + esc(l.justifyContent) + ';' : '') + (l.alignItems ? 'align-items:' + esc(l.alignItems) + ';' : '');
        inner = '<div class="el-buttons-row align-' + esc(bl.align || 'left') + '"' + (lStyle ? ' style="' + lStyle + '"' : '') + '>' + (bl.items || []).map(renderActionBtn).join('') + '</div>';
      } else if (bl.type === 'video') {
        inner = '<figure class="media-item align-' + esc(bl.align || 'left') + '" style="--block-width:' + esc(bl.width || '100%') + ';">' + videoHtml(bl) + (bl.caption ? '<figcaption class="media-caption">' + esc(bl.caption) + '</figcaption>' : '') + '</figure>';
      } else if (bl.type === 'spacer') {
        inner = renderSpacerBlock(bl);
      } else if (bl.type === 'caseStudy') {
        const csIdx = state.csBlocks.length;
        state.csBlocks.push(bl);
        const items = bl.items || [];
        const isModal = bl.openMode === 'modal';
        const layout = bl.listLayout || 'list';
        const metaW = Math.max(160, Math.min(360, Number(bl.metaWidth) || 240));
        const allowM = bl.allowMultiple ? '1' : '0';
        const defaultCta = isModal ? 'Apri caso studio' : 'Approfondisci';
        if (layout === 'grid-2' || layout === 'grid-3') {
          const colsCls = layout === 'grid-3' ? 'cols-3' : 'cols-2';
          const cards = items.map((it, iIdx) => {
            const isOpen = !isModal && Boolean(bl.firstOpen) && iIdx === 0;
            const thumbUrl = safeHref(it.imageUrl);
            const thumb = thumbUrl ? '<div class="el-cs-card-thumb"><img src="' + esc(thumbUrl) + '" alt="' + esc(it.title || '') + '" loading="lazy"></div>' : '';
            const triggerAttr = isModal ? 'data-cs-modal="' + csIdx + ':' + iIdx + '"' : 'data-cs-grid-toggle="' + iIdx + '"';
            const cta = esc(it.ctaLabel || defaultCta);
            return '<button type="button" class="el-cs-card' + (isOpen ? ' active' : '') + '" ' + triggerAttr + '><div>' + thumb + (it.eyebrow ? '<div class="el-cs-eyebrow">' + esc(it.eyebrow) + '</div>' : '') + '<div class="el-cs-title">' + esc(it.title) + '</div>' + (it.summary ? '<p class="el-cs-summary">' + esc(it.summary) + '</p>' : '') + '</div><div class="el-cs-cta"><span>' + cta + '</span><span>' + (isModal ? '↗' : '▾') + '</span></div></button>';
          }).join('');
          const panels = isModal ? '' : items.map((it, iIdx) => {
            const isOpen = Boolean(bl.firstOpen) && iIdx === 0;
            return '<div class="el-cs-grid-panel' + (isOpen ? ' open' : '') + '" data-cs-grid-panel="' + iIdx + '"><div class="el-cs-grid-panel-head"><div>' + (it.eyebrow ? '<div class="el-cs-eyebrow">' + esc(it.eyebrow) + '</div>' : '') + '<h3 class="el-cs-title">' + esc(it.title) + '</h3></div><button type="button" class="el-cs-modal-btn" data-cs-grid-close="' + iIdx + '" aria-label="Chiudi">✕</button></div>' + renderCaseStudyDetail(it, metaW, false) + '</div>';
          }).join('');
          inner = '<div class="el-cs align-' + esc(bl.align || 'left') + '" data-cs-multi="' + allowM + '" style="--block-width:' + esc(bl.width || '100%') + ';"><div class="el-cs-grid ' + colsCls + '">' + cards + '</div>' + panels + '</div>';
        } else {
          const rows = items.map((it, iIdx) => {
            const isOpen = !isModal && Boolean(bl.firstOpen) && iIdx === 0;
            const cta = esc(it.ctaLabel || defaultCta);
            const triggerAttr = isModal ? 'data-cs-modal="' + csIdx + ':' + iIdx + '"' : '';
            const triggerCls = isModal ? 'el-cs-row-trigger' : 'el-cs-row-trigger el-cs-acc-btn';
            const panelHtml = isModal ? '' : '<div class="el-cs-row-panel">' + renderCaseStudyDetail(it, metaW, false) + '</div>';
            return '<div class="el-cs-row' + (isOpen ? ' open' : '') + '"><button type="button" class="' + triggerCls + '" ' + triggerAttr + '><div style="min-width:0;flex:1;">' + (it.eyebrow ? '<div class="el-cs-eyebrow">' + esc(it.eyebrow) + '</div>' : '') + '<div class="el-cs-title">' + esc(it.title) + '</div>' + (it.summary ? '<p class="el-cs-summary">' + esc(it.summary) + '</p>' : '') + '</div><span class="el-cs-cta"><span>' + cta + '</span><span class="' + (isModal ? '' : 'el-cs-chev') + '">' + (isModal ? '↗' : '▾') + '</span></span></button>' + panelHtml + '</div>';
          }).join('');
          inner = '<div class="el-cs align-' + esc(bl.align || 'left') + '" data-cs-multi="' + allowM + '" style="--block-width:' + esc(bl.width || '100%') + ';"><div class="el-cs-list">' + rows + '</div></div>';
        }
      } else if (bl.type === 'code') {
        inner = renderCodeBox(bl);
      } else if (bl.type === 'callout') {
        const href = safeHref(bl.linkUrl) || '#';
        const isHash = String(bl.linkUrl || '').trim().startsWith('#');
        const actionEl = isHash
          ? '<button type="button" class="callout-link" data-nav-hash="' + esc(bl.linkUrl) + '">' + esc(bl.linkText || 'Apri link ↗') + '</button>'
          : '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="callout-link">' + esc(bl.linkText || 'Apri link ↗') + '</a>';
        inner = '<aside class="media-callout align-' + esc(bl.align || 'left') + '" style="--block-width:' + esc(bl.width || '100%') + ';"><div><div style="font-weight:600;margin-bottom:2px;">' + esc(bl.title) + '</div><div style="font-size:12px;color:var(--text-secondary);">' + esc(bl.subtitle) + '</div></div>' + actionEl + '</aside>';
      }
      return wrapBlockSurface(bl, inner);
    }).join('');
    const initScrollMotions = () => {
      const els = stageEl.querySelectorAll('.el-motion.motion-hidden');
      if (!els.length) return;
      if (typeof IntersectionObserver === 'undefined') { els.forEach(el => { el.classList.remove('motion-hidden'); el.classList.add('motion-visible'); }); return; }
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => { if (en.isIntersecting) { en.target.classList.remove('motion-hidden'); en.target.classList.add('motion-visible'); io.unobserve(en.target); } });
      }, { threshold: 0.1 });
      els.forEach(el => io.observe(el));
    };
    const setHash = h => { if (history.replaceState) history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); };
    function navigateByHash(raw) {
      const h = String(raw || '').replace(/^#/, '').trim();
      if (!h || h === 'home') { openHome(); return; }
      if (h === 'info') { openInfo(); return; }
      const pgIdx = (DATA.customPages || []).findIndex(x => x.id === h);
      if (pgIdx >= 0) { openPg(pgIdx); return; }
      const pIdx = (DATA.projects || []).findIndex(x => x.id === h);
      if (pIdx >= 0) { openP(pIdx); return; }
      openHome();
    }
    function renderNav() {
      navEl.innerHTML = (DATA.menu || []).map((m, idx) => {
        if (m.visible === false) return '';
        if (m.type === 'url') return '<a href="' + esc(safeHref(m.target)) + '"' + (m.newTab ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(m.label) + '</a>';
        const act = (m.type === 'home' && state.view === 'home') || (m.type === 'info' && state.view === 'info') || (m.type === 'page' && state.view === 'page' && (DATA.customPages[state.pageIndex] || {}).id === m.target) || (m.type === 'project' && state.view === 'project' && (DATA.projects[state.projectIndex] || {}).id === m.target) || (m.type === 'tag' && state.activeTag === m.target);
        return '<button type="button" class="' + (act ? 'active' : '') + '" data-menu-idx="' + idx + '">' + esc(m.label) + '</button>';
      }).join('');
    }
    navEl.addEventListener('click', e => {
      const btn = e.target.closest('[data-menu-idx]'); if (!btn) return;
      const m = DATA.menu[Number(btn.dataset.menuIdx)]; if (!m) return;
      if (m.type === 'home') openHome();
      else if (m.type === 'info') openInfo();
      else if (m.type === 'page') { const i = DATA.customPages.findIndex(x => x.id === m.target); if (i >= 0) openPg(i); }
      else if (m.type === 'project') { const i = DATA.projects.findIndex(x => x.id === m.target); if (i >= 0) openP(i); }
      else if (m.type === 'tag') { state.activeTag = state.activeTag === m.target ? null : m.target; renderNav(); renderIndex(); indexSecEl?.scrollIntoView({ behavior:'smooth' }); }
      else if (m.type === 'next' && DATA.projects.length) openP(state.view === 'home' ? 0 : (state.projectIndex + 1) % DATA.projects.length);
    });
    stageEl.addEventListener('click', e => {
      const navBtn = e.target.closest('[data-nav-hash]');
      if (navBtn) { e.preventDefault(); navigateByHash(navBtn.dataset.navHash); return; }
      const accBtn = e.target.closest('.el-acc-trigger');
      if (accBtn) {
        const item = accBtn.closest('.el-acc-item'), root = accBtn.closest('.el-accordion');
        const wasOpen = item.classList.contains('open');
        if (root && root.dataset.accMulti !== '1') root.querySelectorAll('.el-acc-item').forEach(x => x.classList.remove('open'));
        if (!wasOpen) item.classList.add('open'); else item.classList.remove('open');
        return;
      }
      const tabBtn = e.target.closest('.el-tab-btn');
      if (tabBtn) {
        const root = tabBtn.closest('.el-tabs'), idx = tabBtn.dataset.tabIdx;
        root.querySelectorAll('.el-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tabIdx === idx));
        root.querySelectorAll('.el-tab-panel').forEach(p => p.classList.toggle('active', p.dataset.tabPanel === idx));
        return;
      }
      const carBtn = e.target.closest('[data-car-nav],[data-car-dot]');
      if (carBtn) {
        const car = carBtn.closest('.el-carousel');
        const pv = Number(car.dataset.carPv) || 1, gap = Number(car.dataset.carGap) || 16, max = Number(car.dataset.carMax) || 0;
        let idx = Number(car.dataset.carIdx) || 0;
        if (carBtn.dataset.carDot != null) idx = Number(carBtn.dataset.carDot);
        else idx = (idx + Number(carBtn.dataset.carNav) + (max + 1)) % (max + 1);
        car.dataset.carIdx = String(idx);
        const track = car.querySelector('.el-carousel-track');
        if (track) track.style.transform = 'translateX(calc(-' + idx + ' * (' + (100 / pv) + '% + ' + ((gap * (pv - 1)) / pv) + 'px)))';
        car.querySelectorAll('.el-carousel-dot').forEach(d => d.classList.toggle('active', Number(d.dataset.carDot) === idx));
        return;
      }
      const csModalBtn = e.target.closest('[data-cs-modal]');
      if (csModalBtn) {
        const parts = String(csModalBtn.dataset.csModal || '').split(':');
        openCsModal(Number(parts[0]), Number(parts[1]));
        return;
      }
      const csRowBtn = e.target.closest('.el-cs-acc-btn');
      if (csRowBtn) {
        const row = csRowBtn.closest('.el-cs-row'), root = csRowBtn.closest('.el-cs');
        const wasOpen = row.classList.contains('open');
        if (root && root.dataset.csMulti !== '1') root.querySelectorAll('.el-cs-row').forEach(x => x.classList.remove('open'));
        if (!wasOpen) row.classList.add('open'); else row.classList.remove('open');
        return;
      }
      const csGridBtn = e.target.closest('[data-cs-grid-toggle]');
      if (csGridBtn) {
        const root = csGridBtn.closest('.el-cs'), idx = csGridBtn.dataset.csGridToggle;
        const panel = root.querySelector('[data-cs-grid-panel="' + idx + '"]');
        const wasOpen = panel && panel.classList.contains('open');
        if (root.dataset.csMulti !== '1') {
          root.querySelectorAll('.el-cs-card').forEach(c => c.classList.remove('active'));
          root.querySelectorAll('.el-cs-grid-panel').forEach(p => p.classList.remove('open'));
        }
        if (panel && !wasOpen) { csGridBtn.classList.add('active'); panel.classList.add('open'); }
        else if (panel) { csGridBtn.classList.remove('active'); panel.classList.remove('open'); }
        return;
      }
      const csGridClose = e.target.closest('[data-cs-grid-close]');
      if (csGridClose) {
        const root = csGridClose.closest('.el-cs'), idx = csGridClose.dataset.csGridClose;
        const card = root.querySelector('[data-cs-grid-toggle="' + idx + '"]');
        const panel = root.querySelector('[data-cs-grid-panel="' + idx + '"]');
        if (card) card.classList.remove('active');
        if (panel) panel.classList.remove('open');
        return;
      }
      const copyBtn = e.target.closest('[data-copy-code]');
      if (copyBtn) { handleCopyCode(copyBtn); return; }
      const img = e.target.closest('img[data-lb]');
      if (img) openLb(img.dataset.lb);
    });
    function handleCopyCode(btn) {
      const txt = state.codeSnippets[Number(btn.dataset.copyCode)] || '';
      const done = () => { const prev = btn.textContent; btn.textContent = 'Copiato ✓'; setTimeout(() => { btn.textContent = prev || 'Copia'; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(done).catch(() => {}); }
      else { const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch {} ta.remove(); }
    }
    stageEl.addEventListener('submit', async e => {
      const form = e.target.closest('.el-form'); if (!form) return;
      e.preventDefault();
      const fd = new FormData(form);
      const email = String(fd.get('email') || '').trim();
      const name = String(fd.get('name') || '').trim();
      const subject = String(fd.get('subject') || '').trim();
      const message = String(fd.get('message') || '').trim();
      const msgEl = form.querySelector('.el-form-msg');
      const ep = form.dataset.endpoint || '';
      if (ep && /^https?:\\/\\//i.test(ep)) {
        try {
          const r = await fetch(ep, { method:'POST', headers:{ 'Content-Type':'application/json', Accept:'application/json' }, body:JSON.stringify({ name, email, subject: subject || form.dataset.title, message }) });
          if (!r.ok) throw new Error('err');
          form.reset(); if (msgEl) { msgEl.style.color = 'var(--accent-color)'; msgEl.textContent = form.dataset.success || 'Inviato!'; }
          return;
        } catch {
          if (msgEl) { msgEl.style.color = '#dc2626'; msgEl.textContent = 'Errore invio modulo.'; }
          return;
        }
      }
      const to = form.dataset.to || '';
      if (to) {
        const sub = encodeURIComponent(subject || form.dataset.title || 'Contatto dal sito');
        const body = encodeURIComponent((name ? 'Nome: ' + name + '\\n' : '') + 'Email: ' + email + (message ? '\\n\\n' + message : ''));
        location.href = 'mailto:' + encodeURIComponent(to) + '?subject=' + sub + '&body=' + body;
      }
      form.reset(); if (msgEl) { msgEl.style.color = 'var(--accent-color)'; msgEl.textContent = form.dataset.success || 'Grazie!'; }
    });
    gridEl.addEventListener('click', e => {
      const t = e.target.closest('.tag-link'); if (t) { e.stopPropagation(); state.activeTag = state.activeTag === t.dataset.tag ? null : t.dataset.tag; renderNav(); renderIndex(); return; }
      const b = e.target.closest('.card-select-btn'); if (b) openP(Number(b.dataset.index));
    });
    const collectBlocksImages = (blocks, fallbackCap) => {
      const list = [];
      (blocks || []).forEach(b => {
        if (b.type === 'single' && b.imageUrl) list.push({ src: safeHref(b.imageUrl), cap: b.caption || fallbackCap });
        else if (b.type === 'pair' || b.type === 'grid' || b.type === 'gallery') (b.items || []).forEach(i => { if ((i.kind || 'image') === 'image' && i.imageUrl) list.push({ src: safeHref(i.imageUrl), cap: i.caption || fallbackCap }); });
        else if (b.type === 'caseStudy') (b.items || []).forEach(i => { if (i.imageUrl) list.push({ src: safeHref(i.imageUrl), cap: i.imageCaption || i.title || fallbackCap }); });
        else if (b.type === 'container') (b.columns || []).forEach(c => list.push(...collectBlocksImages(c.blocks || [], fallbackCap)));
      });
      return list;
    };
    const csModalEl = document.getElementById('cs-modal');
    function renderCsModal() {
      const bl = state.csBlocks[state.csModalBlockIdx];
      if (!bl || !bl.items || !bl.items[state.csModalItemIdx]) { closeCsModal(); return; }
      const item = bl.items[state.csModalItemIdx];
      const total = bl.items.length;
      const eb = document.getElementById('cs-modal-eyebrow');
      eb.textContent = item.eyebrow || '';
      eb.style.display = item.eyebrow ? 'block' : 'none';
      document.getElementById('cs-modal-title').textContent = item.title || '';
      document.getElementById('cs-modal-body').innerHTML = renderCaseStudyDetail(item, bl.metaWidth, true);
      document.getElementById('cs-prev').style.display = total > 1 ? 'inline-flex' : 'none';
      document.getElementById('cs-next').style.display = total > 1 ? 'inline-flex' : 'none';
      document.getElementById('cs-counter').textContent = total > 1 ? (state.csModalItemIdx + 1) + ' / ' + total : '';
      document.getElementById('cs-modal-body').scrollTop = 0;
    }
    function openCsModal(blockIdx, itemIdx) {
      if (!state.csBlocks[blockIdx]) return;
      state.csModalBlockIdx = blockIdx;
      state.csModalItemIdx = itemIdx;
      renderCsModal();
      csModalEl.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function closeCsModal() {
      csModalEl.classList.remove('open');
      document.body.style.overflow = '';
    }
    document.getElementById('cs-close').onclick = closeCsModal;
    document.getElementById('cs-prev').onclick = e => { e.stopPropagation(); const bl = state.csBlocks[state.csModalBlockIdx]; if (!bl || !bl.items.length) return; state.csModalItemIdx = (state.csModalItemIdx - 1 + bl.items.length) % bl.items.length; renderCsModal(); };
    document.getElementById('cs-next').onclick = e => { e.stopPropagation(); const bl = state.csBlocks[state.csModalBlockIdx]; if (!bl || !bl.items.length) return; state.csModalItemIdx = (state.csModalItemIdx + 1) % bl.items.length; renderCsModal(); };
    csModalEl.addEventListener('click', e => {
      if (e.target === csModalEl) { closeCsModal(); return; }
      const copyBtn = e.target.closest('[data-copy-code]');
      if (copyBtn) { handleCopyCode(copyBtn); return; }
      const navBtn = e.target.closest('[data-nav-hash]');
      if (navBtn) { e.preventDefault(); closeCsModal(); navigateByHash(navBtn.dataset.navHash); return; }
      const img = e.target.closest('img[data-lb]');
      if (img) openLb(img.dataset.lb);
    });
    window.openLb = src => {
      if (state.view === 'home') {
        const list = [];
        const hl = (DATA.theme && DATA.theme.homeLayout) || 'wireframe';
        if (hl !== 'blocks-only' && DATA.home && DATA.home.heroImageUrl) {
          list.push({ src: safeHref(DATA.home.heroImageUrl), cap: DATA.home.heroCaption || DATA.home.headline || '' });
        }
        list.push(...collectBlocksImages((DATA.home && DATA.home.blocks) || [], (DATA.home && DATA.home.headline) || DATA.siteTitle));
        if (!list.length) return;
        state.lb = list; state.lbIdx = Math.max(0, list.findIndex(x => x.src === src));
      } else if (state.view === 'info' && DATA.bio && DATA.bio.portraitUrl) {
        state.lb = [{ src: safeHref(DATA.bio.portraitUrl), cap: DATA.bio.portraitCaption || DATA.bio.title || '' }]; state.lbIdx = 0;
      } else {
        const p = state.view === 'page' ? DATA.customPages[state.pageIndex] : DATA.projects[state.projectIndex]; if (!p) return;
        const list = collectBlocksImages(p.blocks, p.title);
        if (!list.length) return;
        state.lb = list; state.lbIdx = Math.max(0, list.findIndex(x => x.src === src));
      }
      renderLb(); document.getElementById('lb-overlay').classList.add('open');
    };
    function renderLb() { const it = state.lb[state.lbIdx]; if (!it) return; document.getElementById('lb-img').src = it.src; document.getElementById('lb-cap').textContent = it.cap; document.getElementById('lb-count').textContent = (state.lbIdx + 1) + ' / ' + state.lb.length; document.getElementById('lb-prev').style.display = state.lb.length > 1 ? 'flex' : 'none'; document.getElementById('lb-next').style.display = state.lb.length > 1 ? 'flex' : 'none'; }
    document.getElementById('lb-close').onclick = () => document.getElementById('lb-overlay').classList.remove('open');
    document.getElementById('lb-prev').onclick = e => { e.stopPropagation(); state.lbIdx = (state.lbIdx - 1 + state.lb.length) % state.lb.length; renderLb(); };
    document.getElementById('lb-next').onclick = e => { e.stopPropagation(); state.lbIdx = (state.lbIdx + 1) % state.lb.length; renderLb(); };
    document.getElementById('lb-overlay').onclick = e => { if (e.target.id === 'lb-overlay' || e.target.classList.contains('lb-stage')) document.getElementById('lb-overlay').classList.remove('open'); };
    document.addEventListener('keydown', e => {
      if (document.getElementById('lb-overlay').classList.contains('open')) {
        if (e.key === 'Escape') document.getElementById('lb-overlay').classList.remove('open');
        if (e.key === 'ArrowLeft') document.getElementById('lb-prev').click();
        if (e.key === 'ArrowRight') document.getElementById('lb-next').click();
        return;
      }
      if (csModalEl.classList.contains('open')) {
        if (e.key === 'Escape') closeCsModal();
        if (e.key === 'ArrowLeft') document.getElementById('cs-prev').click();
        if (e.key === 'ArrowRight') document.getElementById('cs-next').click();
      }
    });
    const renderHomeCtaBtn = (label, rawUrl, cls, fallbackAction) => {
      const txt = String(label || '').trim();
      if (!txt) return '';
      const u = String(rawUrl || '').trim();
      if (u.startsWith('#')) return '<button type="button" class="' + cls + '" data-nav-hash="' + esc(u) + '">' + esc(txt) + '</button>';
      if (u) {
        const href = safeHref(u) || '#';
        const target = /^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
        return '<a href="' + esc(href) + '"' + target + ' class="' + cls + '">' + esc(txt) + '</a>';
      }
      if (fallbackAction) return '<button type="button" class="' + cls + '" ' + fallbackAction + '>' + esc(txt) + '</button>';
      return '';
    };
    function renderStage() {
      state.csBlocks = [];
      state.codeSnippets = [];
      closeCsModal();
      renderNav();
      if (state.view === 'home') {
        const h = DATA.home || {}, hl = (DATA.theme && DATA.theme.homeLayout) || 'wireframe';
        const firstPgFallback = (DATA.customPages && DATA.customPages.length) ? 'data-nav-hash="#' + esc(DATA.customPages[0].id) + '"' : (DATA.projects.length ? 'onclick="openP(0)"' : '');
        const cta = renderHomeCtaBtn(h.ctaText, h.ctaUrl, 'btn-primary', firstPgFallback);
        const secLabel = h.secondaryCtaText !== undefined ? String(h.secondaryCtaText).trim() : 'Chi sono & CV';
        const secCta = renderHomeCtaBtn(secLabel, h.secondaryCtaUrl, 'btn-secondary', 'onclick="openInfo()"');
        const extraBtns = (h.extraButtons || []).map(renderActionBtn).join('');
        const acts = (cta || secCta || extraBtns) ? '<div class="home-actions">' + cta + secCta + extraBtns + '</div>' : '';
        const hGap = h.heroGap != null ? '--hero-gap:' + Number(h.heroGap) + 'px;' : '';
        let heroHtml = '';
        if (hl === 'wireframe') {
          const heroVis = safeHref(h.heroImageUrl) ? '<img src="' + esc(safeHref(h.heroImageUrl)) + '" alt="' + esc(h.heroCaption || h.headline || '') + '" data-lb="' + esc(safeHref(h.heroImageUrl)) + '">' : '';
          const heroStyle = frameStyle(h.heroAspect || 'auto', h.heroMaxHeight, h.heroFit || 'cover');
          const sideCls = h.heroSide === 'right' ? ' media-right' : '';
          const mediaW = h.heroWidth ? 'max-width:' + esc(h.heroWidth) + ';width:100%;' : '';
          const capHtml = h.heroCaption ? '<figcaption class="media-caption">' + esc(h.heroCaption) + '</figcaption>' : '';
          heroHtml = '<section class="home-hero layout-wireframe' + sideCls + '" style="' + hGap + '"><figure class="home-media-col" style="' + mediaW + '"><div class="home-wireframe-media" style="' + heroStyle + '">' + heroVis + '</div>' + capHtml + '</figure><div class="home-wireframe-content">' + (h.eyebrow ? '<p class="home-eyebrow">' + esc(h.eyebrow) + '</p>' : '') + (h.headline ? '<h1 class="home-headline">' + esc(h.headline) + '</h1>' : '') + (h.intro ? '<p class="home-intro">' + esc(h.intro) + '</p>' : '') + acts + '</div></section>';
        } else if (hl === 'split') {
          heroHtml = '<section class="home-hero layout-split" style="' + hGap + '"><div>' + (h.eyebrow ? '<p class="home-eyebrow">' + esc(h.eyebrow) + '</p>' : '') + (h.headline ? '<h1 class="home-headline" style="margin-bottom:0">' + esc(h.headline) + '</h1>' : '') + '</div><div>' + (h.intro ? '<p class="home-intro">' + esc(h.intro) + '</p>' : '') + acts + '</div></section>';
        } else if (hl !== 'blocks-only') {
          heroHtml = '<section class="home-hero layout-' + esc(hl) + '">' + (h.eyebrow ? '<p class="home-eyebrow">' + esc(h.eyebrow) + '</p>' : '') + (h.headline ? '<h1 class="home-headline">' + esc(h.headline) + '</h1>' : '') + (h.intro ? '<p class="home-intro">' + esc(h.intro) + '</p>' : '') + acts + '</section>';
        }
        const homeBlocks = renderBlocksStream(h.blocks || []);
        const blocksSection = homeBlocks ? '<section class="media-stream"' + (heroHtml ? ' style="margin-top:var(--section-gap);"' : '') + '>' + homeBlocks + '</section>' : '';
        stageEl.innerHTML = heroHtml + blocksSection;
        initScrollMotions();
        return;
      }
      if (state.view === 'info') {
        const b = DATA.bio, pUrl = safeHref(b.portraitUrl), showP = b.showPortrait !== false && pUrl;
        const portraitStyle = frameStyle(b.portraitAspect || 'auto', b.portraitMaxHeight, 'cover');
        const pWidth = b.portraitWidth ? 'max-width:' + esc(b.portraitWidth) + ';width:100%;' : '';
        const pCap = b.portraitCaption ? '<figcaption class="media-caption">' + esc(b.portraitCaption) + '</figcaption>' : '';
        const portraitBlock = showP ? '<figure class="bio-portrait-wrap" style="' + pWidth + '"><div class="bio-portrait-frame" style="' + portraitStyle + '"><img src="' + esc(pUrl) + '" alt="' + esc(b.portraitCaption || b.title) + '" loading="lazy" data-lb="' + esc(pUrl) + '"></div>' + pCap + '</figure>' : '';
        const splitCls = !showP ? 'no-portrait' : (b.portraitSide === 'left' ? 'portrait-left' : '');
        const cvBlock = (b.cvSections || []).map(sec => '<section class="cv-section"><h2>' + esc(sec.title || 'Curriculum Vitae') + '</h2><ul class="cv-list">' + (sec.items || []).map(it => '<li><span class="cv-period">' + esc(it.period) + '</span><div><div class="cv-role">' + esc(it.role) + '</div><div class="cv-org">' + esc(it.org) + '</div></div></li>').join('') + '</ul></section>').join('');
        stageEl.innerHTML = '<article><div class="bio-top-split ' + splitCls + '"><header class="project-header bio-head-wrap" style="margin-bottom:0"><h1 class="project-title">' + esc(b.title) + '</h1><p class="project-meta">' + esc(b.subtitle) + '</p><p class="project-description">' + esc(b.intro) + '</p></header>' + portraitBlock + '</div><div class="bio-grid"><div class="bio-block"><h2>' + esc(b.methodTitle || 'Metodo & Pratica') + '</h2>' + (b.paragraphs || []).map(p => '<p>' + esc(p) + '</p>').join('') + '</div><div class="bio-block"><h2>' + esc(b.contactsTitle || 'Contatti & Riferimenti') + '</h2><ul class="contact-list">' + (b.contacts || []).map(c => '<li><span>' + esc(c.label) + '</span>' + (safeHref(c.href) ? '<a href="' + esc(safeHref(c.href)) + '" target="_blank" rel="noopener noreferrer">' + esc(c.value) + '</a>' : '<span>' + esc(c.value) + '</span>') + '</li>').join('') + '</ul></div></div>' + cvBlock + '</article>';
        return;
      }
      const p = state.view === 'page' ? DATA.customPages[state.pageIndex] : DATA.projects[state.projectIndex];
      if (!p) { openHome(); return; }
      const blocks = renderBlocksStream(p.blocks || []);
      const hasHead = Boolean((p.title || '').trim() || (p.meta || '').trim() || (p.description || '').trim());
      const headHtml = hasHead ? '<header class="project-header">' + (p.title ? '<h1 class="project-title">' + esc(p.title) + '</h1>' : '') + (p.meta ? '<p class="project-meta">' + esc(p.meta) + '</p>' : '') + (p.description ? '<p class="project-description">' + esc(p.description) + '</p>' : '') + '</header>' : '';
      stageEl.innerHTML = '<article>' + headHtml + '<section class="media-stream">' + blocks + '</section></article>';
      initScrollMotions();
    }
    function renderIndex() {
      if (!DATA.projects || !DATA.projects.length) {
        if (indexSecEl) indexSecEl.hidden = true;
        return;
      }
      if (indexSecEl) indexSecEl.hidden = false;
      const idxTitle = DATA.indexTitle || 'Archivio';
      const thumbStyle = frameStyle((DATA.theme && DATA.theme.thumbAspect) || 'auto', '', 'cover');
      let count = 0;
      gridEl.innerHTML = DATA.projects.map((p, idx) => {
        const ok = !state.activeTag || (p.tags || []).includes(state.activeTag);
        if (ok) count++;
        return '<div class="project-card ' + (state.view === 'project' && state.projectIndex === idx ? 'active-project' : '') + ' ' + (!ok ? 'is-hidden' : '') + '"><button type="button" class="card-select-btn" data-index="' + idx + '"><div class="card-thumb" style="' + thumbStyle + '">' + visual(p.thumbUrl, p.thumbSvg, p.title, false) + '</div><div class="card-title">' + esc(p.title) + '</div></button><div class="card-tags">' + (p.tags || []).map((t, ti) => '<span class="tag-link ' + (state.activeTag === t ? 'active-tag' : '') + '" data-tag="' + esc(t) + '">' + esc(t) + (ti < p.tags.length - 1 ? ' ·' : '') + '</span>').join(' ') + '</div></div>';
      }).join('');
      statusEl.textContent = state.activeTag ? 'Filtro: "' + state.activeTag + '" (' + count + ')' : idxTitle + ' (' + DATA.projects.length + ')';
      resetBtn.hidden = !state.activeTag;
    }
    window.openHome = () => { state.view = 'home'; state.activeTag = null; setHash(''); renderStage(); renderIndex(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    window.openInfo = () => { state.view = 'info'; setHash('info'); renderStage(); renderIndex(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    window.openPg = i => { state.view = 'page'; state.pageIndex = i; setHash(DATA.customPages[i].id); renderStage(); renderIndex(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    window.openP = i => { state.view = 'project'; state.projectIndex = i; setHash(DATA.projects[i].id); renderStage(); renderIndex(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    function syncHash() {
      const h = location.hash.replace('#', '').trim();
      if (!h || h === 'home') state.view = 'home';
      else if (h === 'info') state.view = 'info';
      else {
        const pgIdx = (DATA.customPages || []).findIndex(x => x.id === h);
        if (pgIdx >= 0) { state.view = 'page'; state.pageIndex = pgIdx; }
        else { const idx = DATA.projects.findIndex(x => x.id === h); if (idx >= 0) { state.view = 'project'; state.projectIndex = idx; } else state.view = 'home'; }
      }
      renderStage(); renderIndex();
    }
    window.addEventListener('hashchange', syncHash);
    document.getElementById('btn-home').onclick = openHome;
    resetBtn.onclick = () => { state.activeTag = null; renderNav(); renderIndex(); };
    syncHash();
  </script>
</body>
</html>`;
}

export async function buildProductionBundle(data: PortfolioData): Promise<{
  cleanData: PortfolioData;
  assetFiles: AssetBundleFile[];
  cleanHtml: string;
}> {
  const clonedData: PortfolioData = JSON.parse(JSON.stringify(data));
  const assetFiles: AssetBundleFile[] = [];
  const seenUrls = new Map<string, string>();

  async function extractImage(url: string | undefined, baseName: string): Promise<string> {
    if (!url || typeof url !== 'string') return '';
    if (seenUrls.has(url)) return seenUrls.get(url)!;

    if (url.startsWith('data:image/')) {
      const { bytes, ext } = dataUrlToUint8Array(url);
      const fileName = `${baseName}.${ext}`;
      const relPath = `assets/${fileName}`;
      assetFiles.push({ fileName, relPath, bytes });
      seenUrls.set(url, relPath);
      return relPath;
    }

    // Also bundle local src/assets/images/... editorial defaults into assets/ so exported ZIP is 100% portable!
    if (url.startsWith('/src/assets/images/') || url.startsWith('./src/assets/images/')) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          const buf = await res.arrayBuffer();
          const bytes = new Uint8Array(buf);
          const extMatch = url.match(/\.([a-zA-Z0-9]+)$/);
          const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
          const fileName = `${baseName}.${ext}`;
          const relPath = `assets/${fileName}`;
          assetFiles.push({ fileName, relPath, bytes });
          seenUrls.set(url, relPath);
          return relPath;
        }
      } catch {
        // Keep original URL if fetch fails
      }
    }

    return url;
  }

  if (clonedData.bio?.portraitUrl) {
    clonedData.bio.portraitUrl = await extractImage(clonedData.bio.portraitUrl, 'bio-studio');
  }
  if (clonedData.home?.heroImageUrl) {
    clonedData.home.heroImageUrl = await extractImage(clonedData.home.heroImageUrl, 'home-copertina');
  }
  if (clonedData.footerImageUrl) {
    clonedData.footerImageUrl = await extractImage(clonedData.footerImageUrl, 'footer-colophon');
  }

  const processBlocks = async (slug: string, blocks: PortfolioData['projects'][number]['blocks']) => {
    let n = 1;
    for (const b of blocks || []) {
      if (b.style?.background?.imageUrl) {
        b.style.background.imageUrl = await extractImage(
          b.style.background.imageUrl,
          `${slug}-bg-${String(n++).padStart(2, '0')}`
        );
      }
      if (b.type === 'single' && b.imageUrl) {
        b.imageUrl = await extractImage(b.imageUrl, `${slug}-${String(n++).padStart(2, '0')}`);
      } else if (b.type === 'pair') {
        for (const it of b.items || []) {
          if (it.imageUrl) {
            it.imageUrl = await extractImage(it.imageUrl, `${slug}-${String(n++).padStart(2, '0')}`);
          }
        }
      } else if (b.type === 'grid') {
        for (const it of b.items || []) {
          if (it.kind === 'image' && it.imageUrl) {
            it.imageUrl = await extractImage(it.imageUrl, `${slug}-${String(n++).padStart(2, '0')}`);
          }
        }
      } else if (b.type === 'gallery') {
        for (const it of b.items || []) {
          if (it.imageUrl) {
            it.imageUrl = await extractImage(it.imageUrl, `${slug}-${String(n++).padStart(2, '0')}`);
          }
        }
      } else if (b.type === 'caseStudy') {
        for (const it of b.items || []) {
          if (it.imageUrl) {
            it.imageUrl = await extractImage(
              it.imageUrl,
              `${slug}-cs-${String(n++).padStart(2, '0')}`
            );
          }
        }
      } else if (b.type === 'container') {
        for (const col of b.columns || []) {
          if (col.style?.background?.imageUrl) {
            col.style.background.imageUrl = await extractImage(
              col.style.background.imageUrl,
              `${slug}-boxbg-${String(n++).padStart(2, '0')}`
            );
          }
          await processBlocks(`${slug}-box${n++}`, col.blocks || []);
        }
      }
    }
  };

  if (Array.isArray(clonedData.home?.blocks)) {
    await processBlocks('home', clonedData.home.blocks);
  }

  for (let i = 0; i < (clonedData.projects || []).length; i++) {
    const proj = clonedData.projects[i];
    if (proj.status === 'draft') continue;
    const slug = slugify(proj.id || proj.title || `progetto-${i + 1}`);
    if (proj.thumbUrl) {
      proj.thumbUrl = await extractImage(proj.thumbUrl, `${slug}-thumb`);
    }
    await processBlocks(slug, proj.blocks);
  }

  for (let i = 0; i < (clonedData.customPages || []).length; i++) {
    const pg = clonedData.customPages[i];
    if (pg.status === 'draft') continue;
    await processBlocks(slugify(pg.id || pg.title || `pagina-${i + 1}`), pg.blocks);
  }

  return {
    cleanData: clonedData,
    assetFiles,
    cleanHtml: buildExportableHtmlString(clonedData),
  };
}

async function fetchLocalAssetAsDataUrl(url: string | undefined): Promise<string> {
  if (!url || typeof url !== 'string') return '';
  if (!url.startsWith('/src/assets/images/') && !url.startsWith('./src/assets/images/')) {
    return url;
  }
  try {
    const res = await fetch(url);
    if (!res.ok) return url;
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : url);
      reader.onerror = () => resolve(url);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

export async function buildStandaloneSingleHtml(data: PortfolioData): Promise<string> {
  const cloned: PortfolioData = JSON.parse(JSON.stringify(data));
  const cache = new Map<string, string>();
  const inlineIfLocal = async (url: string | undefined): Promise<string> => {
    if (!url) return '';
    if (cache.has(url)) return cache.get(url)!;
    const resolved = await fetchLocalAssetAsDataUrl(url);
    cache.set(url, resolved);
    return resolved;
  };

  if (cloned.home?.heroImageUrl) {
    cloned.home.heroImageUrl = await inlineIfLocal(cloned.home.heroImageUrl);
  }
  if (cloned.bio?.portraitUrl) {
    cloned.bio.portraitUrl = await inlineIfLocal(cloned.bio.portraitUrl);
  }
  if (cloned.footerImageUrl) {
    cloned.footerImageUrl = await inlineIfLocal(cloned.footerImageUrl);
  }

  const processBlocks = async (blocks: PortfolioData['projects'][number]['blocks']) => {
    for (const b of blocks || []) {
      if (b.style?.background?.imageUrl) {
        b.style.background.imageUrl = await inlineIfLocal(b.style.background.imageUrl);
      }
      if (b.type === 'single' && b.imageUrl) {
        b.imageUrl = await inlineIfLocal(b.imageUrl);
      } else if (b.type === 'pair') {
        for (const it of b.items || []) {
          if (it.imageUrl) it.imageUrl = await inlineIfLocal(it.imageUrl);
        }
      } else if (b.type === 'grid') {
        for (const it of b.items || []) {
          if (it.kind === 'image' && it.imageUrl) it.imageUrl = await inlineIfLocal(it.imageUrl);
        }
      } else if (b.type === 'gallery') {
        for (const it of b.items || []) {
          if (it.imageUrl) it.imageUrl = await inlineIfLocal(it.imageUrl);
        }
      } else if (b.type === 'caseStudy') {
        for (const it of b.items || []) {
          if (it.imageUrl) it.imageUrl = await inlineIfLocal(it.imageUrl);
        }
      } else if (b.type === 'container') {
        for (const col of b.columns || []) {
          if (col.style?.background?.imageUrl) {
            col.style.background.imageUrl = await inlineIfLocal(col.style.background.imageUrl);
          }
          await processBlocks(col.blocks || []);
        }
      }
    }
  };

  if (Array.isArray(cloned.home?.blocks)) {
    await processBlocks(cloned.home.blocks);
  }

  for (const proj of cloned.projects || []) {
    if (proj.thumbUrl) proj.thumbUrl = await inlineIfLocal(proj.thumbUrl);
    await processBlocks(proj.blocks);
  }
  for (const pg of cloned.customPages || []) {
    await processBlocks(pg.blocks);
  }

  return buildExportableHtmlString(cloned);
}

export async function syncBundleToDriveFolder(
  dirHandle: DirectoryHandleLike,
  data: PortfolioData,
  writtenAssetsCache: Set<string>
): Promise<void> {
  const { assetFiles, cleanHtml } = await buildProductionBundle(data);

  const jsonHandle = await dirHandle.getFileHandle('portfolio-backup.json', { create: true });
  const jsonW = await jsonHandle.createWritable();
  await jsonW.write(JSON.stringify(data, null, 2));
  await jsonW.close();

  const htmlHandle = await dirHandle.getFileHandle('index.html', { create: true });
  const htmlW = await htmlHandle.createWritable();
  await htmlW.write(cleanHtml);
  await htmlW.close();

  if (assetFiles.length > 0) {
    const assetsDir = await dirHandle.getDirectoryHandle('assets', { create: true });
    for (const af of assetFiles) {
      const cacheKey = `${af.fileName}:${af.bytes.length}`;
      if (writtenAssetsCache.has(cacheKey)) continue;
      const imgHandle = await assetsDir.getFileHandle(af.fileName, { create: true });
      const imgW = await imgHandle.createWritable();
      await imgW.write(af.bytes);
      await imgW.close();
      writtenAssetsCache.add(cacheKey);
    }
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
