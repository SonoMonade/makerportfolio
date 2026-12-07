import {
  DEFAULT_PORTFOLIO_DATA,
  FONT_PRESETS,
  PortfolioData,
  THEME_PRESETS,
} from '../types/portfolio';
import {
  createGraphicPlaceholderSvg,
  escapeHtml,
  safeUrl,
  slugify,
} from './helpers';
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

  // Escape "<" so embedded JSON can never close the <script> tag prematurely
  const embeddedData = JSON.stringify(publicData).replace(/</g, '\\u003c');
  const t = publicData.theme || DEFAULT_PORTFOLIO_DATA.theme;
  const pal = THEME_PRESETS[t.colorScheme] || THEME_PRESETS.white;
  const fnt = FONT_PRESETS[t.fontFamily] || FONT_PRESETS.sans;
  const maxW = t.maxWidth || '1040px';

  const footerImg = safeUrl(publicData.footerImageUrl);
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
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=DM+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet">
  <style>
    :root { --bg-color:${pal.bg}; --surface-color:${pal.surface}; --text-primary:${pal.text}; --text-secondary:${pal.secondary}; --border-color:${pal.border}; --max-width:${maxW}; --font-body:${fnt.body}; --font-display:${fnt.display}; }
    * { box-sizing:border-box; margin:0; padding:0; }
    html { scroll-behavior:smooth; }
    body { background:var(--bg-color); color:var(--text-primary); font-family:var(--font-body); font-size:14px; line-height:1.55; -webkit-font-smoothing:antialiased; padding:0 1.5rem 5rem 1.5rem; }
    button, a { color:inherit; text-decoration:none; font-family:inherit; cursor:pointer; background:none; border:none; transition:opacity .18s ease; }
    a:hover, button:hover { opacity:.6; }
    .site-header { position:sticky; top:0; z-index:500; background:var(--bg-color); max-width:var(--max-width); margin:0 auto 3rem auto; padding:1.25rem 0 1rem 0; border-bottom:1px solid var(--text-primary); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; }
    .brand-title { font-family:var(--font-display); font-size:15px; font-weight:700; letter-spacing:-0.01em; }
    .top-nav { display:flex; align-items:center; flex-wrap:wrap; gap:1.25rem; font-size:13px; color:var(--text-secondary); }
    .top-nav button.active, .top-nav a.active { color:var(--text-primary); font-weight:600; text-decoration:underline; text-underline-offset:6px; }
    .project-stage { max-width:var(--max-width); margin:0 auto 4.5rem auto; }
    .home-hero { padding:.5rem 0 1rem 0; }
    .home-hero.layout-wireframe { display:grid; grid-template-columns:1fr 1.15fr; gap:2.75rem; align-items:stretch; }
    .home-wireframe-media { width:100%; min-height:290px; aspect-ratio:4/3; background:var(--surface-color); border:1px solid var(--border-color); border-radius:4px; overflow:hidden; }
    .home-wireframe-media img, .home-wireframe-media svg { width:100%; height:100%; object-fit:cover; display:block; }
    .home-wireframe-content { display:flex; flex-direction:column; justify-content:center; }
    .home-hero.layout-left { max-width:72ch; }
    .home-hero.layout-center { max-width:68ch; margin:0 auto; text-align:center; }
    .home-hero.layout-center .home-actions { justify-content:center; }
    .home-hero.layout-split { display:grid; grid-template-columns:1.15fr 1fr; gap:3rem; align-items:end; }
    .home-eyebrow { font-size:12px; color:var(--text-secondary); margin-bottom:.75rem; }
    .home-headline { font-family:var(--font-display); font-size:clamp(26px, 3.4vw, 38px); font-weight:600; letter-spacing:-0.025em; line-height:1.2; margin-bottom:1.1rem; text-wrap:balance; }
    .home-intro { font-size:15px; color:var(--text-secondary); line-height:1.7; margin-bottom:1.75rem; white-space:pre-line; }
    .home-actions { display:flex; flex-wrap:wrap; gap:1rem; align-items:center; }
    .btn-primary { padding:.55rem 1.15rem; background:var(--text-primary); color:var(--bg-color); border-radius:4px; font-size:12.5px; font-weight:500; display:inline-flex; align-items:center; }
    .btn-secondary { padding:.55rem 1.05rem; border:1px solid var(--border-color); border-radius:4px; font-size:12.5px; font-weight:500; color:var(--text-primary); display:inline-flex; align-items:center; }
    .project-header { margin-bottom:2.5rem; max-width:68ch; }
    .project-title { font-family:var(--font-display); font-size:26px; font-weight:600; letter-spacing:-.02em; margin-bottom:.35rem; }
    .project-meta { font-size:12.5px; color:var(--text-secondary); margin-bottom:1rem; }
    .project-description { font-size:14.5px; line-height:1.68; white-space:pre-line; }
    .media-stream { display:flex; flex-direction:column; gap:2.25rem; }
    .media-item { width:100%; max-width:var(--block-width, 100%); }
    .media-item.align-left { margin-right:auto; margin-left:0; }
    .media-item.align-center { margin-left:auto; margin-right:auto; }
    .media-item.align-right { margin-left:auto; margin-right:0; }
    .media-frame { width:100%; background:var(--surface-color); border-radius:4px; overflow:hidden; border:1px solid var(--border-color); }
    .media-frame img, .media-frame svg { width:100%; height:var(--img-height, auto); object-fit:var(--img-fit, cover); display:block; }
    .media-frame img, .home-wireframe-media img, .bio-portrait-frame img { cursor:zoom-in; }
    .media-caption { font-size:12px; color:var(--text-secondary); margin-top:.55rem; }
    .media-row-2 { display:grid; grid-template-columns:var(--row-ratio, 1fr 1fr); gap:1.5rem; }
    .el-grid { display:grid; grid-template-columns:var(--grid-cols, 1fr 1fr 1fr); gap:var(--grid-gap, 1.5rem); align-items:start; }
    .el-col { display:flex; flex-direction:column; gap:.65rem; min-width:0; }
    .el-text-block { max-width:var(--block-width, 68ch); }
    .el-text-block.align-center { margin:0 auto; text-align:center; }
    .el-text-block.align-right { margin-left:auto; text-align:right; }
    .el-text-heading { font-family:var(--font-display); font-size:18px; font-weight:600; margin-bottom:.45rem; }
    .el-text-body { font-size:14px; line-height:1.7; white-space:pre-line; }
    .el-video-wrap { position:relative; width:100%; aspect-ratio:16/9; background:#111; border-radius:4px; overflow:hidden; border:1px solid var(--border-color); }
    .el-video-wrap iframe, .el-video-wrap video { position:absolute; inset:0; width:100%; height:100%; border:0; }
    .el-spacer { width:100%; height:var(--spacer-h, 40px); display:flex; align-items:center; }
    .el-spacer.has-line::after { content:""; width:100%; height:1px; background:var(--border-color); }
    .media-callout { padding:1.5rem 1.75rem; background:var(--surface-color); border-radius:4px; border:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; }
    .bio-grid { display:grid; grid-template-columns:1.2fr 1fr; gap:3rem; margin-top:2rem; }
    .bio-top-split { display:grid; grid-template-columns:1fr 220px; gap:2.5rem; align-items:start; margin-bottom:2.25rem; }
    .bio-top-split.no-portrait { grid-template-columns:1fr; }
    .bio-portrait-frame { width:100%; aspect-ratio:3/4; background:var(--surface-color); border:1px solid var(--border-color); border-radius:4px; overflow:hidden; }
    .bio-portrait-frame img, .bio-portrait-frame svg { width:100%; height:100%; object-fit:cover; display:block; }
    .bio-block h2 { font-size:12px; font-weight:600; color:var(--text-secondary); margin-bottom:1rem; }
    .bio-block p { margin-bottom:1rem; line-height:1.7; white-space:pre-line; }
    .contact-list { list-style:none; display:flex; flex-direction:column; gap:.65rem; }
    .contact-list li { display:flex; justify-content:space-between; border-bottom:1px solid var(--border-color); padding-bottom:.5rem; }
    .cv-section { margin-top:2.75rem; padding-top:2rem; border-top:1px solid var(--border-color); }
    .cv-section h2 { font-size:12px; font-weight:600; color:var(--text-secondary); margin-bottom:1.15rem; }
    .cv-list { list-style:none; display:flex; flex-direction:column; gap:.75rem; }
    .cv-list li { display:grid; grid-template-columns:130px 1fr; gap:1.25rem; border-bottom:1px solid var(--border-color); padding-bottom:.65rem; align-items:baseline; }
    .cv-period { font-size:12px; color:var(--text-secondary); font-variant-numeric:tabular-nums; }
    .cv-role { font-weight:600; font-size:13.5px; }
    .cv-org { font-size:12.5px; color:var(--text-secondary); }
    .index-section { max-width:var(--max-width); margin:0 auto; padding-top:2.5rem; border-top:1px solid var(--border-color); }
    .index-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:1.75rem; }
    .index-label { font-size:12.5px; color:var(--text-secondary); }
    .empty-index-box { padding:2.5rem 1.5rem; border:1px dashed var(--border-color); border-radius:4px; text-align:center; color:var(--text-secondary); }
    .project-index { display:grid; grid-template-columns:repeat(4, 1fr); gap:2.25rem 1.25rem; }
    .project-index.layout-cols-3 { grid-template-columns:repeat(3, 1fr); gap:2.5rem 1.5rem; }
    .project-index.layout-cols-2 { grid-template-columns:repeat(2, 1fr); gap:2.75rem 2rem; }
    .project-index.layout-list { grid-template-columns:1fr; gap:.85rem; }
    .project-index.layout-list .project-card { flex-direction:row; align-items:center; justify-content:space-between; border-bottom:1px solid var(--border-color); padding-bottom:.85rem; }
    .project-index.layout-list .card-select-btn { display:flex; align-items:center; gap:1.15rem; text-align:left; }
    .project-index.layout-list .card-thumb { width:96px; flex-shrink:0; }
    .project-card { text-align:left; display:flex; flex-direction:column; gap:.55rem; }
    .project-card.is-hidden { display:none; }
    .card-thumb { width:100%; aspect-ratio:280/188; background:var(--surface-color); border-radius:3px; overflow:hidden; border:1px solid var(--border-color); }
    .card-thumb img, .card-thumb svg { width:100%; height:100%; object-fit:cover; display:block; }
    .card-title { font-size:13.5px; font-weight:600; margin-top:.55rem; }
    .project-card.active-project .card-title::before { content:"• "; }
    .card-tags { display:flex; flex-wrap:wrap; gap:.35rem; font-size:11.5px; color:var(--text-secondary); }
    .tag-link { cursor:pointer; }
    .tag-link:hover { color:var(--text-primary); text-decoration:underline; }
    .site-footer { max-width:var(--max-width); margin:5rem auto 0 auto; padding:2rem 0; border-top:1px solid var(--text-primary); border-bottom:1px solid var(--text-primary); display:grid; grid-template-columns:220px 1fr; gap:2.5rem; align-items:center; font-size:12.5px; color:var(--text-secondary); }
    .footer-media-box { width:100%; aspect-ratio:16/10; background:var(--surface-color); border:1px solid var(--border-color); border-radius:3px; overflow:hidden; }
    .footer-media-box img, .footer-media-box svg { width:100%; height:100%; object-fit:cover; display:block; }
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
    @media (max-width:820px) { .project-index,.project-index.layout-cols-3,.project-index.layout-cols-2 { grid-template-columns:repeat(2,1fr); } .project-index.layout-list { grid-template-columns:1fr; } .media-row-2,.el-grid,.bio-grid,.bio-top-split,.home-hero.layout-split,.home-hero.layout-wireframe,.site-footer { grid-template-columns:1fr !important; } .bio-portrait-frame { max-width:240px; } .cv-list li { grid-template-columns:1fr; gap:.25rem; } }
    @media (max-width:520px) { .project-index,.project-index.layout-cols-3,.project-index.layout-cols-2 { grid-template-columns:1fr; } }
  </style>
</head>
<body>
  <header class="site-header">
    <button type="button" class="brand-title" id="btn-home">${escapeHtml(publicData.siteTitle)}</button>
    <nav class="top-nav" id="top-nav"></nav>
  </header>
  <main id="project-stage" class="project-stage"></main>
  <section class="index-section">
    <div class="index-header"><span class="index-label" id="index-status"></span><button type="button" id="btn-reset-filter" style="font-size:12px;text-decoration:underline;" hidden>Mostra tutti</button></div>
    <div class="project-index layout-${escapeHtml(t.gridLayout || 'cols-4')}" id="project-grid"></div>
  </section>
  <footer class="site-footer">
    <div class="footer-media-box">${footerVisual}</div>
    <div class="footer-text-box"><div class="footer-title-line">${escapeHtml(publicData.footerCopy)}</div><div>${escapeHtml(publicData.footerNote)}</div></div>
  </footer>
  <div class="lb-overlay" id="lb-overlay"><div class="lb-top"><span id="lb-count"></span><button type="button" id="lb-close" style="color:#fff;font-size:20px;">✕</button></div><div class="lb-stage"><button type="button" class="lb-nav lb-prev" id="lb-prev">←</button><img id="lb-img" src="" alt=""><button type="button" class="lb-nav lb-next" id="lb-next">→</button></div><div class="lb-cap" id="lb-cap"></div></div>
  <script>
    const DATA = ${embeddedData};
    let state = { view: 'home', projectIndex: 0, pageIndex: 0, activeTag: null, lb: [], lbIdx: 0 };
    const stageEl = document.getElementById('project-stage'), gridEl = document.getElementById('project-grid'), statusEl = document.getElementById('index-status'), resetBtn = document.getElementById('btn-reset-filter'), navEl = document.getElementById('top-nav');
    const esc = s => s == null ? '' : String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
    const safeHref = u => { if (!u) return ''; const v = String(u).trim(); if (v.startsWith('data:image/')) return v; if (/^(https?:|mailto:|tel:|\\/|\\.\\/|\\.\\.\\/)/i.test(v)) return v; if (!v.includes(':')) return v; return '#'; };
    const visual = (url, svg, alt, click) => { const c = safeHref(url); return c ? '<img src="' + esc(c) + '" alt="' + esc(alt || '') + '" loading="lazy"' + (click ? ' data-lb="' + esc(c) + '"' : '') + '>' : (svg || ''); };
    const videoHtml = bl => {
      const u = (bl.videoUrl || '').trim();
      const yt = u.match(/(?:youtube\\.com\\/(?:watch\\?v=|embed\\/|shorts\\/)|youtu\\.be\\/)([a-zA-Z0-9_-]{6,})/);
      if (yt) return '<div class="el-video-wrap"><iframe src="https://www.youtube-nocookie.com/embed/' + esc(yt[1]) + '" allowfullscreen loading="lazy"></iframe></div>';
      const vm = u.match(/vimeo\\.com\\/(?:video\\/)?(\\d+)/);
      if (vm) return '<div class="el-video-wrap"><iframe src="https://player.vimeo.com/video/' + esc(vm[1]) + '" allowfullscreen loading="lazy"></iframe></div>';
      if (/\\.(mp4|webm|ogg)(\\?.*)?$/i.test(u)) return '<div class="el-video-wrap"><video src="' + esc(safeHref(u)) + '" controls playsinline></video></div>';
      return '';
    };
    const setHash = h => { if (history.replaceState) history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); };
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
      else if (m.type === 'tag') { state.activeTag = state.activeTag === m.target ? null : m.target; renderNav(); renderIndex(); document.querySelector('.index-section')?.scrollIntoView({ behavior:'smooth' }); }
      else if (m.type === 'next' && DATA.projects.length) openP(state.view === 'home' ? 0 : (state.projectIndex + 1) % DATA.projects.length);
    });
    stageEl.addEventListener('click', e => { const img = e.target.closest('img[data-lb]'); if (img) openLb(img.dataset.lb); });
    gridEl.addEventListener('click', e => {
      const t = e.target.closest('.tag-link'); if (t) { e.stopPropagation(); state.activeTag = state.activeTag === t.dataset.tag ? null : t.dataset.tag; renderNav(); renderIndex(); return; }
      const b = e.target.closest('.card-select-btn'); if (b) openP(Number(b.dataset.index));
    });
    window.openLb = src => {
      if (state.view === 'home' && DATA.home && DATA.home.heroImageUrl) { state.lb = [{ src: safeHref(DATA.home.heroImageUrl), cap: DATA.home.headline || '' }]; state.lbIdx = 0; }
      else if (state.view === 'info' && DATA.bio && DATA.bio.portraitUrl) { state.lb = [{ src: safeHref(DATA.bio.portraitUrl), cap: DATA.bio.title || '' }]; state.lbIdx = 0; }
      else {
        const p = state.view === 'page' ? DATA.customPages[state.pageIndex] : DATA.projects[state.projectIndex]; if (!p) return;
        const list = [];
        (p.blocks || []).forEach(b => {
          if (b.type === 'single' && b.imageUrl) list.push({ src: safeHref(b.imageUrl), cap: b.caption || p.title });
          else if (b.type === 'pair' || b.type === 'grid') (b.items || []).forEach(i => { if ((i.kind || 'image') === 'image' && i.imageUrl) list.push({ src: safeHref(i.imageUrl), cap: i.caption || p.title }); });
        });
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
    document.addEventListener('keydown', e => { if (!document.getElementById('lb-overlay').classList.contains('open')) return; if (e.key === 'Escape') document.getElementById('lb-overlay').classList.remove('open'); if (e.key === 'ArrowLeft') document.getElementById('lb-prev').click(); if (e.key === 'ArrowRight') document.getElementById('lb-next').click(); });
    function renderStage() {
      renderNav();
      if (state.view === 'home') {
        const h = DATA.home || {}, hl = (DATA.theme && DATA.theme.homeLayout) || 'wireframe';
        const cta = DATA.projects.length ? '<button type="button" class="btn-primary" onclick="openP(0)">' + esc(h.ctaText || 'Esplora i progetti →') + '</button>' : '';
        const acts = '<div class="home-actions">' + cta + '<button type="button" class="btn-secondary" onclick="openInfo()">Chi sono &amp; CV</button></div>';
        if (hl === 'wireframe') {
          const heroVis = safeHref(h.heroImageUrl) ? '<img src="' + esc(safeHref(h.heroImageUrl)) + '" alt="' + esc(h.headline || '') + '" data-lb="' + esc(safeHref(h.heroImageUrl)) + '">' : '';
          stageEl.innerHTML = '<section class="home-hero layout-wireframe"><div class="home-wireframe-media">' + heroVis + '</div><div class="home-wireframe-content"><p class="home-eyebrow">' + esc(h.eyebrow) + '</p><h1 class="home-headline">' + esc(h.headline) + '</h1><p class="home-intro">' + esc(h.intro) + '</p>' + acts + '</div></section>';
        } else if (hl === 'split') {
          stageEl.innerHTML = '<section class="home-hero layout-split"><div><p class="home-eyebrow">' + esc(h.eyebrow) + '</p><h1 class="home-headline" style="margin-bottom:0">' + esc(h.headline) + '</h1></div><div><p class="home-intro">' + esc(h.intro) + '</p>' + acts + '</div></section>';
        } else {
          stageEl.innerHTML = '<section class="home-hero layout-' + esc(hl) + '"><p class="home-eyebrow">' + esc(h.eyebrow) + '</p><h1 class="home-headline">' + esc(h.headline) + '</h1><p class="home-intro">' + esc(h.intro) + '</p>' + acts + '</section>';
        }
        return;
      }
      if (state.view === 'info') {
        const b = DATA.bio, pUrl = safeHref(b.portraitUrl), showP = b.showPortrait !== false && pUrl;
        const portraitBlock = showP ? '<div class="bio-portrait-frame"><img src="' + esc(pUrl) + '" alt="' + esc(b.title) + '" loading="lazy" data-lb="' + esc(pUrl) + '"></div>' : '';
        const cvBlock = (b.cvSections || []).map(sec => '<section class="cv-section"><h2>' + esc(sec.title || 'Curriculum Vitae') + '</h2><ul class="cv-list">' + (sec.items || []).map(it => '<li><span class="cv-period">' + esc(it.period) + '</span><div><div class="cv-role">' + esc(it.role) + '</div><div class="cv-org">' + esc(it.org) + '</div></div></li>').join('') + '</ul></section>').join('');
        stageEl.innerHTML = '<article><div class="bio-top-split ' + (showP ? '' : 'no-portrait') + '"><header class="project-header" style="margin-bottom:0"><h1 class="project-title">' + esc(b.title) + '</h1><p class="project-meta">' + esc(b.subtitle) + '</p><p class="project-description">' + esc(b.intro) + '</p></header>' + portraitBlock + '</div><div class="bio-grid"><div class="bio-block"><h2>Metodo &amp; Pratica</h2>' + (b.paragraphs || []).map(p => '<p>' + esc(p) + '</p>').join('') + '</div><div class="bio-block"><h2>Contatti &amp; Riferimenti</h2><ul class="contact-list">' + (b.contacts || []).map(c => '<li><span>' + esc(c.label) + '</span>' + (safeHref(c.href) ? '<a href="' + esc(safeHref(c.href)) + '" target="_blank" rel="noopener noreferrer">' + esc(c.value) + '</a>' : '<span>' + esc(c.value) + '</span>') + '</li>').join('') + '</ul></div></div>' + cvBlock + '</article>';
        return;
      }
      const p = state.view === 'page' ? DATA.customPages[state.pageIndex] : DATA.projects[state.projectIndex];
      if (!p) { openHome(); return; }
      const blocks = (p.blocks || []).map(bl => {
        if (bl.type === 'single') { const hs = (bl.maxHeight ? '--img-height:' + Number(bl.maxHeight) + 'px;' : '') + '--img-fit:' + esc(bl.imgFit || 'cover') + ';'; return '<figure class="media-item align-' + esc(bl.align || 'left') + '" style="--block-width:' + esc(bl.width || '100%') + ';"><div class="media-frame" style="' + hs + '">' + visual(bl.imageUrl, bl.svg, bl.caption, true) + '</div>' + (bl.caption ? '<figcaption class="media-caption">' + esc(bl.caption) + '</figcaption>' : '') + '</figure>'; }
        if (bl.type === 'pair') return '<div class="media-row-2" style="--row-ratio:' + esc(bl.ratio || '1fr 1fr') + ';">' + (bl.items || []).map(i => '<figure class="media-item"><div class="media-frame" style="' + (i.maxHeight ? '--img-height:' + Number(i.maxHeight) + 'px;' : '') + '--img-fit:' + esc(i.imgFit || 'cover') + ';">' + visual(i.imageUrl, i.svg, i.caption, true) + '</div>' + (i.caption ? '<figcaption class="media-caption">' + esc(i.caption) + '</figcaption>' : '') + '</figure>').join('') + '</div>';
        if (bl.type === 'grid') return '<div class="el-grid" style="--grid-cols:' + esc(bl.cols || '1fr 1fr 1fr') + ';--grid-gap:' + esc(bl.gap || '1.5rem') + ';">' + (bl.items || []).map(i => i.kind === 'text' ? '<div class="el-col">' + (i.heading ? '<h3 class="el-text-heading">' + esc(i.heading) + '</h3>' : '') + '<p class="el-text-body">' + esc(i.text) + '</p></div>' : '<div class="el-col"><div class="media-frame" style="' + (i.maxHeight ? '--img-height:' + Number(i.maxHeight) + 'px;' : '') + '--img-fit:' + esc(i.imgFit || 'cover') + ';">' + visual(i.imageUrl, i.svg, i.caption, true) + '</div>' + (i.caption ? '<div class="media-caption">' + esc(i.caption) + '</div>' : '') + '</div>').join('') + '</div>';
        if (bl.type === 'text') return '<div class="el-text-block align-' + esc(bl.align || 'left') + '" style="--block-width:' + esc(bl.width || '68ch') + ';">' + (bl.heading ? '<h3 class="el-text-heading">' + esc(bl.heading) + '</h3>' : '') + '<p class="el-text-body">' + esc(bl.text) + '</p></div>';
        if (bl.type === 'video') return '<figure class="media-item align-' + esc(bl.align || 'left') + '" style="--block-width:' + esc(bl.width || '100%') + ';">' + videoHtml(bl) + (bl.caption ? '<figcaption class="media-caption">' + esc(bl.caption) + '</figcaption>' : '') + '</figure>';
        if (bl.type === 'spacer') return '<div class="el-spacer ' + (bl.showLine ? 'has-line' : '') + '" style="--spacer-h:' + (Number(bl.height) || 40) + 'px;"></div>';
        if (bl.type === 'callout') return '<aside class="media-callout"><div><div style="font-weight:600;margin-bottom:2px;">' + esc(bl.title) + '</div><div style="font-size:12px;color:var(--text-secondary);">' + esc(bl.subtitle) + '</div></div><a href="' + esc(safeHref(bl.linkUrl) || '#') + '" target="_blank" rel="noopener noreferrer" class="btn-secondary">' + esc(bl.linkText || 'Apri link ↗') + '</a></aside>';
        return '';
      }).join('');
      stageEl.innerHTML = '<article><header class="project-header"><h1 class="project-title">' + esc(p.title) + '</h1><p class="project-meta">' + esc(p.meta) + '</p><p class="project-description">' + esc(p.description) + '</p></header><section class="media-stream">' + blocks + '</section></article>';
    }
    function renderIndex() {
      if (!DATA.projects.length) { statusEl.textContent = 'Progetti (0)'; resetBtn.hidden = true; gridEl.className = ''; gridEl.innerHTML = '<div class="empty-index-box"><p style="font-size:13px;">Nessun progetto pubblicato ancora.</p></div>'; return; }
      let count = 0;
      gridEl.innerHTML = DATA.projects.map((p, idx) => {
        const ok = !state.activeTag || (p.tags || []).includes(state.activeTag);
        if (ok) count++;
        return '<div class="project-card ' + (state.view === 'project' && state.projectIndex === idx ? 'active-project' : '') + ' ' + (!ok ? 'is-hidden' : '') + '"><button type="button" class="card-select-btn" data-index="' + idx + '"><div class="card-thumb">' + visual(p.thumbUrl, p.thumbSvg, p.title, false) + '</div><div class="card-title">' + esc(p.title) + '</div></button><div class="card-tags">' + (p.tags || []).map((t, ti) => '<span class="tag-link" data-tag="' + esc(t) + '">' + esc(t) + (ti < p.tags.length - 1 ? ' ·' : '') + '</span>').join(' ') + '</div></div>';
      }).join('');
      statusEl.textContent = state.activeTag ? 'Filtro: "' + state.activeTag + '" (' + count + ')' : 'Tutti i progetti (' + DATA.projects.length + ')';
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
      }
    }
  };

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
      }
    }
  };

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
