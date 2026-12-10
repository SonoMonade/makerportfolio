import {
  ContainerBlock,
  ContainerColumn,
  ContentBlock,
  NewBlockPreset,
  PortfolioData,
} from '../types/portfolio';

export function escapeHtml(str: unknown): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeUrl(url: unknown): string {
  if (!url) return '';
  const val = String(url).trim();
  if (!val) return '';
  if (val.startsWith('data:image/')) return val;
  if (/^(https?:|mailto:|tel:|\/|\.\/|\.\.\/)/i.test(val)) return val;
  if (!val.includes(':')) return val;
  return '#';
}

export function slugify(text: string): string {
  return (
    String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'elemento'
  );
}

export function createGraphicPlaceholderSvg(
  bg: string,
  fg: string,
  accent: string,
  label: string,
  variant: 'grid' | 'editorial' | 'photo' | 'abstract' = 'grid'
): string {
  let shapes = '';
  if (variant === 'grid') {
    shapes = `<rect x="70" y="60" width="200" height="260" fill="${fg}" opacity="0.9"/><rect x="295" y="60" width="435" height="120" fill="${accent}" opacity="0.22"/><rect x="295" y="200" width="210" height="120" fill="${fg}" opacity="0.12"/><rect x="520" y="200" width="210" height="120" fill="${fg}" opacity="0.72"/>`;
  } else if (variant === 'editorial') {
    shapes = `<rect x="110" y="55" width="280" height="340" fill="#ffffff" stroke="${fg}" stroke-width="1.5"/><rect x="410" y="55" width="280" height="340" fill="#ffffff" stroke="${fg}" stroke-width="1.5"/><rect x="140" y="90" width="140" height="14" fill="${fg}"/><rect x="140" y="120" width="210" height="6" fill="${fg}" opacity="0.35"/><rect x="140" y="136" width="190" height="6" fill="${fg}" opacity="0.35"/><circle cx="550" cy="225" r="78" fill="${accent}" opacity="0.82"/>`;
  } else if (variant === 'photo') {
    shapes = `<rect x="0" y="0" width="800" height="450" fill="${bg}"/><circle cx="400" cy="215" r="115" fill="none" stroke="${fg}" stroke-width="1.5" opacity="0.5"/><circle cx="400" cy="215" r="52" fill="${fg}" opacity="0.82"/>`;
  } else {
    shapes = `<polygon points="140,340 310,90 480,340" fill="${fg}" opacity="0.88"/><circle cx="545" cy="185" r="85" fill="${accent}" opacity="0.62"/>`;
  }
  const safeLabel = escapeHtml(label);
  return `<svg viewBox="0 0 800 450" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${safeLabel}"><rect width="800" height="450" fill="${bg}"/>${shapes}<text x="36" y="418" font-family="Helvetica Neue, Arial, sans-serif" font-size="13" fill="${fg}" opacity="0.55" letter-spacing="0.5">${safeLabel}</text></svg>`;
}

export interface VideoEmbedInfo {
  kind: 'iframe' | 'video';
  src: string;
}

export function parseVideoEmbed(url: string): VideoEmbedInfo | null {
  if (!url) return null;
  const val = String(url).trim();
  if (!val) return null;
  const yt = val.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/
  );
  if (yt) {
    return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${yt[1]}` };
  }
  const vm = val.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) {
    return { kind: 'iframe', src: `https://player.vimeo.com/video/${vm[1]}` };
  }
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(val)) {
    return { kind: 'video', src: safeUrl(val) };
  }
  return null;
}

export function compressImageFile(
  file: File,
  options: { maxDimension?: number; quality?: number } = {}
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Errore lettura immagine'));
    reader.onload = (ev) => {
      const result = String(ev.target?.result || '');
      if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
        resolve(result);
        return;
      }
      const maxDim = options.maxDimension ?? 1800;
      const quality = options.quality ?? 0.84;
      const img = new Image();
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          let out = canvas.toDataURL('image/webp', quality);
          if (!out.startsWith('data:image/webp')) {
            out = canvas.toDataURL('image/jpeg', quality);
          }
          resolve(out);
        } catch {
          resolve(result);
        }
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export interface MediaLibraryEntry {
  url: string;
  label: string;
}

export function collectMediaLibrary(data: PortfolioData): MediaLibraryEntry[] {
  const seen = new Map<string, string>();
  const add = (url: string | undefined, label: string) => {
    const clean = (url || '').trim();
    if (clean && !seen.has(clean)) {
      seen.set(clean, label || 'Immagine');
    }
  };

  add(data.home?.heroImageUrl, 'Home — Copertina');
  add(data.bio?.portraitUrl, 'Bio — Ritratto / Studio');
  add(data.footerImageUrl, 'Footer — Colophon');

  const scanBlocks = (owner: string, blocks: ContentBlock[]) => {
    (blocks || []).forEach((b) => {
      if (b.style?.background?.type === 'image' && b.style.background.imageUrl) {
        add(b.style.background.imageUrl, `${owner} (Sfondo)`);
      }
      if (b.type === 'single') {
        add(b.imageUrl, b.caption || owner);
      } else if (b.type === 'pair') {
        (b.items || []).forEach((it) => add(it.imageUrl, it.caption || owner));
      } else if (b.type === 'grid') {
        (b.items || []).forEach((it) => {
          if (it.kind === 'image') add(it.imageUrl, it.caption || owner);
        });
      } else if (b.type === 'gallery') {
        (b.items || []).forEach((it) => add(it.imageUrl, it.caption || owner));
      } else if (b.type === 'caseStudy') {
        (b.items || []).forEach((it) => add(it.imageUrl, it.title || owner));
      } else if (b.type === 'container') {
        (b.columns || []).forEach((col) => {
          if (col.style?.background?.type === 'image' && col.style.background.imageUrl) {
            add(col.style.background.imageUrl, `${owner} (Sfondo Box)`);
          }
          scanBlocks(owner, col.blocks || []);
        });
      }
    });
  };

  (data.projects || []).forEach((p) => {
    add(p.thumbUrl, `${p.title} (Miniatura)`);
    scanBlocks(p.title, p.blocks);
  });
  (data.customPages || []).forEach((pg) => scanBlocks(pg.title, pg.blocks));
  if (Array.isArray(data.home?.blocks)) {
    scanBlocks('Home', data.home.blocks);
  }

  return Array.from(seen.entries()).map(([url, label]) => ({ url, label }));
}

export function shiftAlignHorizontal(
  current: 'left' | 'center' | 'right' | 'justify' | undefined,
  dir: -1 | 1,
  fallback: 'left' | 'center' | 'right' = 'left'
): 'left' | 'center' | 'right' {
  const order: Array<'left' | 'center' | 'right'> = ['left', 'center', 'right'];
  const normalized = current === 'justify' ? 'left' : current || fallback;
  const idx = order.indexOf(normalized);
  const nextIdx = Math.max(0, Math.min(order.length - 1, idx + dir));
  return order[nextIdx];
}

export function getPortfolioStats(data: PortfolioData): { totalMB: string; imageCount: number } {
  const jsonStr = JSON.stringify(data);
  const totalMB = (new Blob([jsonStr]).size / (1024 * 1024)).toFixed(2);
  const embeddedCount = (jsonStr.match(/data:image\/[a-zA-Z0-9+.-]+;base64,/g) || []).length;
  return { totalMB, imageCount: embeddedCount };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = String(hex || '').trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  if (!a || !b) return hexA;
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(
    a.r + (b.r - a.r) * w,
    a.g + (b.g - a.g) * w,
    a.b + (b.b - a.b) * w
  );
}

export function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function getContrastTextColor(hex: string): string {
  return getRelativeLuminance(hex) > 0.42 ? '#111111' : '#ffffff';
}

export function resolveThemeColors(
  theme: PortfolioData['theme'] | undefined,
  presets: Record<string, { bg: string; surface: string; text: string; secondary: string; border: string }>
): {
  bg: string;
  surface: string;
  text: string;
  secondary: string;
  border: string;
  accent: string;
  accentContrast: string;
} {
  const base = presets[theme?.colorScheme || 'white'] || presets.white;
  const customBg = theme?.customBgColor && hexToRgb(theme.customBgColor) ? theme.customBgColor : '';
  const customText =
    theme?.customTextColor && hexToRgb(theme.customTextColor) ? theme.customTextColor : '';

  const bg = customBg || base.bg;
  const text = customText || (customBg ? getContrastTextColor(customBg) : base.text);
  const isDarkBg = getRelativeLuminance(bg) < 0.22;

  const surface = customBg ? mixHex(bg, isDarkBg ? '#ffffff' : '#000000', isDarkBg ? 0.06 : 0.04) : base.surface;
  const border = customBg || customText ? mixHex(bg, text, isDarkBg ? 0.18 : 0.14) : base.border;
  const secondary = customBg || customText ? mixHex(bg, text, 0.62) : base.secondary;

  const rawAccent = theme?.accentColor && hexToRgb(theme.accentColor) ? theme.accentColor : '';
  // Default accent adapts to dark mode if user kept default black ink
  const accent =
    rawAccent && !(rawAccent.toLowerCase() === '#111111' && isDarkBg)
      ? rawAccent
      : isDarkBg
      ? '#f3f3f2'
      : '#111111';

  return {
    bg,
    surface,
    text,
    secondary,
    border,
    accent,
    accentContrast: getContrastTextColor(accent),
  };
}

export function createContainerColumn(
  index = 1,
  withSample = true
): ContainerColumn {
  const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id: `col-${uid()}`,
    useSurfaceBg: true,
    bordered: true,
    borderRadius: 6,
    padding: 20,
    gap: 12,
    verticalAlign: 'flex-start',
    blocks: withSample
      ? [
          {
            type: 'heading',
            tag: 'h3',
            text: `Titolo Box ${index}`,
            align: 'left',
            width: '100%',
            linkUrl: '',
            useAccentColor: false,
          },
          {
            type: 'text',
            width: '100%',
            align: 'left',
            heading: '',
            text: 'Scrivi qui il testo del box e aggiungi liberamente altri elementi: foto, bottoni, liste o divisori.',
            richHtml:
              '<p>Scrivi qui il testo del box e aggiungi liberamente altri elementi: foto, bottoni, liste o divisori.</p>',
          },
          {
            type: 'buttons',
            align: 'left',
            items: [
              {
                id: `btn-${uid()}`,
                label: 'Scopri di più',
                url: 'https://',
                variant: 'outline',
                size: 'sm',
                symbol: '↗',
                newTab: true,
              },
            ],
          },
        ]
      : [],
  };
}

export function convertBlockToContainer(block: ContentBlock): ContainerBlock {
  const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  if (block.type === 'container') return block;

  if (block.type === 'grid') {
    const columns: ContainerColumn[] = (block.items || []).map((col) => {
      const children: ContentBlock[] = [];
      if (col.kind === 'text') {
        if (col.heading) {
          children.push({
            type: 'heading',
            tag: 'h3',
            text: col.heading,
            align: col.align || 'left',
            width: '100%',
          });
        }
        if (col.text) {
          children.push({
            type: 'text',
            width: '100%',
            align: col.align || 'left',
            heading: '',
            text: col.text,
            buttons: col.buttons ? JSON.parse(JSON.stringify(col.buttons)) : undefined,
          });
        } else if (col.buttons && col.buttons.length > 0) {
          children.push({
            type: 'buttons',
            align: col.align || 'left',
            items: JSON.parse(JSON.stringify(col.buttons)),
          });
        }
      } else {
        children.push({
          type: 'single',
          width: col.width || '100%',
          align: col.align || 'left',
          aspect: col.aspect || 'auto',
          maxHeight: col.maxHeight,
          imgFit: col.imgFit || 'cover',
          caption: col.caption || '',
          imageUrl: col.imageUrl || '',
          svg: col.svg,
        });
      }
      return {
        id: `col-${uid()}`,
        useSurfaceBg: false,
        bordered: true,
        borderRadius: 6,
        padding: 18,
        gap: 10,
        verticalAlign: 'flex-start',
        blocks: children,
      };
    });
    const parsedGap = parseInt(String(block.gap || '16'), 10);
    return {
      type: 'container',
      cols: block.cols || '1fr 1fr 1fr',
      gap: Number.isFinite(parsedGap) ? parsedGap : 16,
      width: '100%',
      align: 'left',
      equalHeight: true,
      style: block.style,
      advanced: block.advanced,
      layout: block.layout,
      columns: columns.length > 0 ? columns : [createContainerColumn(1)],
    };
  }

  if (block.type === 'callout') {
    const children: ContentBlock[] = [
      {
        type: 'heading',
        tag: 'h3',
        text: block.title || 'Titolo Box',
        align: block.align || 'left',
        width: '100%',
      },
      {
        type: 'text',
        width: '100%',
        align: block.align || 'left',
        heading: '',
        text: block.subtitle || '',
      },
    ];
    if (block.linkText || block.linkUrl) {
      children.push({
        type: 'buttons',
        align: block.align || 'left',
        items: [
          {
            id: `btn-${uid()}`,
            label: block.linkText || 'Scopri di più',
            url: block.linkUrl || 'https://',
            variant: 'outline',
            size: 'md',
            symbol: '',
            newTab: true,
          },
        ],
      });
    }
    return {
      type: 'container',
      cols: '1fr',
      gap: 16,
      width: block.width || '100%',
      align: block.align || 'left',
      equalHeight: true,
      style: block.style,
      advanced: block.advanced,
      columns: [
        {
          id: `col-${uid()}`,
          useSurfaceBg: true,
          bordered: true,
          borderRadius: 6,
          padding: 20,
          gap: 12,
          verticalAlign: 'flex-start',
          blocks: children,
        },
      ],
    };
  }

  // Wrap any single block inside a 1-box container so user can add more elements into the same box
  return {
    type: 'container',
    cols: '1fr',
    gap: 16,
    width: '100%',
    align: 'left',
    equalHeight: true,
    columns: [
      {
        id: `col-${uid()}`,
        useSurfaceBg: true,
        bordered: true,
        borderRadius: 6,
        padding: 20,
        gap: 12,
        verticalAlign: 'flex-start',
        blocks: [JSON.parse(JSON.stringify(block))],
      },
    ],
  };
}

export function createNewBlock(type: NewBlockPreset): ContentBlock {
  const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case 'container1':
      return {
        type: 'container',
        cols: '1fr',
        gap: 16,
        width: '100%',
        align: 'left',
        equalHeight: true,
        columns: [createContainerColumn(1, true)],
      };
    case 'container2':
      return {
        type: 'container',
        cols: '1fr 1fr',
        gap: 18,
        width: '100%',
        align: 'left',
        equalHeight: true,
        columns: [createContainerColumn(1, true), createContainerColumn(2, true)],
      };
    case 'container3':
      return {
        type: 'container',
        cols: '1fr 1fr 1fr',
        gap: 16,
        width: '100%',
        align: 'left',
        equalHeight: true,
        columns: [
          createContainerColumn(1, true),
          createContainerColumn(2, true),
          createContainerColumn(3, true),
        ],
      };
    case 'caseStudy':
      return {
        type: 'caseStudy',
        openMode: 'accordion',
        listLayout: 'list',
        allowMultiple: false,
        firstOpen: false,
        metaWidth: 240,
        width: '100%',
        align: 'left',
        items: [
          {
            id: `cs-${uid()}-1`,
            eyebrow: '2025 · Identità & Accessibilità',
            title: 'Sistema visivo e materiali accessibili per il Terzo Settore',
            summary: 'Progetto di comunicazione chiara, kit grafico riutilizzabile e formazione interna.',
            ctaLabel: 'Approfondisci',
            imageUrl: '',
            imageCaption: '',
            metadata: [
              { id: `m-${uid()}-1`, label: 'Cliente', value: 'Ente / Associazione Culturale' },
              { id: `m-${uid()}-2`, label: 'Anno', value: '2025' },
              { id: `m-${uid()}-3`, label: 'Ambito', value: 'Identità Visiva, Accessibilità' },
              { id: `m-${uid()}-4`, label: 'Strumenti', value: 'Griglia editoriale, Modelli condivisi' },
            ],
            body: 'Contesto: l’organizzazione aveva bisogno di rendere comprensibili report annuali e materiali divulgativi per pubblici diversi.\n\nIntervento: abbiamo progettato una gerarchia tipografica ad alta leggibilità, modelli pronti all’uso e linee guida pratiche per il team.\n\nRisultato: riduzione dei tempi di impaginazione e maggiore autonomia comunicativa.',
            richHtml:
              '<p><strong>Contesto</strong><br>L’organizzazione aveva bisogno di rendere comprensibili report annuali e materiali divulgativi per pubblici diversi.</p><p><strong>Intervento</strong><br>Abbiamo progettato una gerarchia tipografica ad alta leggibilità, modelli pronti all’uso e linee guida pratiche per il team.</p><p><strong>Risultato</strong><br>Riduzione dei tempi di impaginazione e maggiore autonomia comunicativa.</p>',
            buttons: [
              {
                id: `btn-${uid()}-1`,
                label: 'Richiedi un progetto simile',
                url: '#info',
                variant: 'outline',
                size: 'sm',
                symbol: '↗',
                newTab: false,
              },
            ],
          },
          {
            id: `cs-${uid()}-2`,
            eyebrow: '2025 · AI & Automazione',
            title: 'Archivio intelligente e reportistica automatica con Google Workspace',
            summary: 'Flusso operativo snello per eliminare il lavoro manuale ripetitivo nei report.',
            ctaLabel: 'Approfondisci',
            imageUrl: '',
            imageCaption: '',
            metadata: [
              { id: `m-${uid()}-5`, label: 'Cliente', value: 'Cooperativa & Formazione' },
              { id: `m-${uid()}-6`, label: 'Anno', value: '2025' },
              { id: `m-${uid()}-7`, label: 'Ambito', value: 'AI Pratica, Automazione' },
              { id: `m-${uid()}-8`, label: 'Strumenti', value: 'Moduli Google, Fogli, Assistenti AI' },
            ],
            body: 'Un sistema su misura che raccoglie i dati dai moduli, li organizza automaticamente in archivio e genera bozze di report pronte per la revisione.',
            richHtml:
              '<p>Un sistema su misura che raccoglie i dati dai moduli, li organizza automaticamente in archivio e genera bozze di report pronte per la revisione.</p><ul><li>Zero inserimenti duplicati</li><li>Dati sempre aggiornati e tracciabili</li><li>Formazione rapida del personale in 2 ore</li></ul>',
            buttons: [],
          },
        ],
      };
    case 'code':
      return {
        type: 'code',
        title: 'Code.gs — Script di esempio',
        language: 'apps-script',
        theme: 'dark',
        showLineNumbers: true,
        showCopyButton: true,
        maxHeight: 420,
        caption: '',
        width: '100%',
        align: 'left',
        code: `// Incolla qui il tuo codice (Apps Script, JS, Python, HTML, Prompt...)\nfunction registraRichiesta(dati) {\n  const foglio = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();\n  foglio.appendRow([Utilities.getUuid(), new Date(), dati.email]);\n  SpreadsheetApp.flush();\n}`,
      };
    case 'heading':
      return {
        type: 'heading',
        tag: 'h2',
        text: 'Nuovo Titolo di Sezione',
        align: 'left',
        width: '100%',
        linkUrl: '',
        useAccentColor: false,
      };
    case 'single':
      return {
        type: 'single',
        width: '100%',
        align: 'left',
        aspect: 'auto',
        imgFit: 'cover',
        caption: 'Didascalia immagine.',
        imageUrl: '',
        svg: createGraphicPlaceholderSvg('#f4f4f3', '#111111', '#2563eb', 'Nuova Tavola', 'grid'),
      };
    case 'pair':
      return {
        type: 'pair',
        ratio: '1fr 1fr',
        items: [
          {
            caption: 'Dettaglio A',
            aspect: 'auto',
            imgFit: 'cover',
            imageUrl: '',
            svg: createGraphicPlaceholderSvg('#f4f4f3', '#111111', '#2563eb', 'Dettaglio A', 'abstract'),
          },
          {
            caption: 'Dettaglio B',
            aspect: 'auto',
            imgFit: 'cover',
            imageUrl: '',
            svg: createGraphicPlaceholderSvg('#f4f4f3', '#111111', '#64748b', 'Dettaglio B', 'editorial'),
          },
        ],
      };
    case 'grid3':
      return {
        type: 'grid',
        cols: '1fr 1fr 1fr',
        gap: '1.5rem',
        items: [1, 2, 3].map((n) => ({
          kind: 'image',
          aspect: 'auto',
          imgFit: 'cover',
          caption: `Colonna ${n}`,
          imageUrl: '',
          svg: createGraphicPlaceholderSvg(
            '#f4f4f3',
            '#111111',
            '#64748b',
            `Colonna ${n}`,
            n === 1 ? 'grid' : n === 2 ? 'abstract' : 'editorial'
          ),
        })),
      };
    case 'grid4':
      return {
        type: 'grid',
        cols: '1fr 1fr 1fr 1fr',
        gap: '1.25rem',
        items: [1, 2, 3, 4].map((n) => ({
          kind: 'image',
          aspect: 'auto',
          imgFit: 'cover',
          caption: `0${n}`,
          imageUrl: '',
          svg: createGraphicPlaceholderSvg('#f4f4f3', '#111111', '#64748b', `0${n}`, 'photo'),
        })),
      };
    case 'textImage':
      return {
        type: 'grid',
        cols: '1fr 1fr',
        gap: '2rem',
        items: [
          {
            kind: 'text',
            heading: 'Note di progetto',
            text: 'Clicca qui per scrivere il testo descrittivo affiancato alla tavola.',
          },
          {
            kind: 'image',
            aspect: 'auto',
            imgFit: 'cover',
            caption: 'Tavola esplicativa',
            imageUrl: '',
            svg: createGraphicPlaceholderSvg('#f4f4f3', '#111111', '#2563eb', 'Tavola', 'editorial'),
          },
        ],
      };
    case 'text':
      return {
        type: 'text',
        width: '68ch',
        align: 'left',
        heading: 'Titolo Paragrafo',
        text: 'Clicca sul testo nella pagina per modificarlo direttamente o usa gli strumenti di formattazione a destra.',
        richHtml:
          '<p>Clicca sul testo nella pagina per modificarlo direttamente, oppure usa <strong>grassetto</strong>, <em>corsivo</em> ed elenchi puntati dall’editor.</p>',
        accentHeading: false,
      };
    case 'buttons':
      return {
        type: 'buttons',
        align: 'left',
        items: [
          {
            id: `btn-${uid()}`,
            label: 'Scopri di più',
            url: 'https://',
            variant: 'accent',
            size: 'md',
            symbol: '→',
            newTab: true,
          },
        ],
      };
    case 'video':
      return {
        type: 'video',
        width: '100%',
        align: 'left',
        videoUrl: '',
        caption: 'Didascalia video',
      };
    case 'spacer':
      return {
        type: 'spacer',
        height: 44,
        showLine: true,
        lineStyle: 'solid',
        symbol: '',
        label: '',
        align: 'center',
        useAccentColor: false,
      };
    case 'symbol':
      return {
        type: 'spacer',
        height: 48,
        showLine: true,
        lineStyle: 'symbol',
        symbol: '✦',
        label: '',
        align: 'center',
        useAccentColor: true,
      };
    case 'gallery':
    case 'carousel':
      return {
        type: 'gallery',
        displayMode: type === 'carousel' ? 'carousel' : 'grid',
        columns: 3,
        slidesPerView: 1,
        gap: 16,
        aspect: '4/3',
        imgFit: 'cover',
        items: [1, 2, 3].map((n) => ({
          id: `gal-${uid()}-${n}`,
          imageUrl: '',
          caption: `Tavola 0${n}`,
          svg: createGraphicPlaceholderSvg(
            '#f4f4f3',
            '#111111',
            '#2563eb',
            `Galleria 0${n}`,
            n === 1 ? 'photo' : n === 2 ? 'editorial' : 'abstract'
          ),
        })),
      };
    case 'accordion':
      return {
        type: 'accordion',
        width: '100%',
        align: 'left',
        allowMultiple: false,
        firstOpen: true,
        items: [
          {
            id: `acc-${uid()}-1`,
            title: 'Come si svolge una collaborazione progettuale?',
            content:
              'Ogni progetto parte da un colloquio conoscitivo, seguito da una proposta di concept visivo, sviluppo esecutivo e consegna dei file pronti per stampa o web.',
          },
          {
            id: `acc-${uid()}-2`,
            title: 'Quali sono i tempi medi di realizzazione?',
            content:
              'I tempi variano in base alla complessità editoriale: da 2 settimane per identità essenziali fino a 6-8 settimane per pubblicazioni complete.',
          },
        ],
      };
    case 'tabs':
      return {
        type: 'tabs',
        width: '100%',
        align: 'left',
        orientation: 'horizontal',
        items: [
          {
            id: `tab-${uid()}-1`,
            label: 'Concept',
            title: 'Ricerca e Direzione Visiva',
            content:
              'Analisi del contesto culturale, definizione della griglia tipografica e costruzione del linguaggio visivo di progetto.',
          },
          {
            id: `tab-${uid()}-2`,
            label: 'Produzione',
            title: 'Stampa, Carta e Finiture',
            content:
              'Scelta dei supporti cartacei, controllo cromatico di prestampa e supervisione diretta in tipografia.',
          },
        ],
      };
    case 'map':
      return {
        type: 'map',
        address: 'Roma, Italia',
        lat: 41.9028,
        lng: 12.4964,
        zoom: 13,
        height: 360,
        width: '100%',
        align: 'left',
        caption: 'Studio — Roma, Italia',
      };
    case 'form':
      return {
        type: 'form',
        preset: 'contact',
        title: 'Scrivimi per un progetto',
        subtitle: 'Compila il modulo per informazioni, preventivi o collaborazioni editoriali.',
        recipientEmail: 'Info@sonomonade.org',
        endpointUrl: '',
        showName: true,
        showSubject: true,
        showMessage: true,
        showPrivacy: true,
        submitLabel: 'Invia messaggio',
        successMessage: 'Messaggio inviato correttamente. Ti risponderò al più presto.',
        width: '680px',
        align: 'left',
      };
    case 'callout':
      return {
        type: 'callout',
        title: 'Approfondimento',
        subtitle: 'Descrizione breve del documento o link esterno.',
        linkText: 'Apri link ↗',
        linkUrl: 'https://',
      };
  }
}
