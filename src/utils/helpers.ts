import { ContentBlock, NewBlockPreset, PortfolioData } from '../types/portfolio';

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
      if (b.type === 'single') {
        add(b.imageUrl, b.caption || owner);
      } else if (b.type === 'pair') {
        (b.items || []).forEach((it) => add(it.imageUrl, it.caption || owner));
      } else if (b.type === 'grid') {
        (b.items || []).forEach((it) => {
          if (it.kind === 'image') add(it.imageUrl, it.caption || owner);
        });
      }
    });
  };

  (data.projects || []).forEach((p) => {
    add(p.thumbUrl, `${p.title} (Miniatura)`);
    scanBlocks(p.title, p.blocks);
  });
  (data.customPages || []).forEach((pg) => scanBlocks(pg.title, pg.blocks));

  return Array.from(seen.entries()).map(([url, label]) => ({ url, label }));
}

export function getPortfolioStats(data: PortfolioData): { totalMB: string; imageCount: number } {
  const jsonStr = JSON.stringify(data);
  const totalMB = (new Blob([jsonStr]).size / (1024 * 1024)).toFixed(2);
  const embeddedCount = (jsonStr.match(/data:image\/[a-zA-Z0-9+.-]+;base64,/g) || []).length;
  return { totalMB, imageCount: embeddedCount };
}

export function createNewBlock(type: NewBlockPreset): ContentBlock {
  switch (type) {
    case 'single':
      return {
        type: 'single',
        width: '100%',
        align: 'left',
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
            imgFit: 'cover',
            imageUrl: '',
            svg: createGraphicPlaceholderSvg('#f4f4f3', '#111111', '#2563eb', 'Dettaglio A', 'abstract'),
          },
          {
            caption: 'Dettaglio B',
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
        text: 'Clicca sul testo nella pagina per modificarlo direttamente.',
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
