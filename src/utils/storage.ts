import { DEFAULT_PORTFOLIO_DATA, PortfolioData } from '../types/portfolio';

export const STORAGE_KEY = 'portfolio_builder_v4';
const IDB_NAME = 'PortfolioVisualBuilderDB';
const IDB_VERSION = 2;
const IDB_STORE = 'portfolioState';
const IDB_HANDLES = 'fsHandles';

export interface DirectoryHandleLike {
  name: string;
  queryPermission(desc: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
  requestPermission(desc: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
  getFileHandle(name: string, opts?: { create?: boolean }): Promise<FileHandleLike>;
  getDirectoryHandle(name: string, opts?: { create?: boolean }): Promise<DirectoryHandleLike>;
}

export interface FileHandleLike {
  createWritable(): Promise<{
    write(data: string | Uint8Array): Promise<void>;
    close(): Promise<void>;
  }>;
}

export function canUseFileSystemAccess(): boolean {
  if (typeof window === 'undefined') return false;
  const hasApi = Boolean(
    window.isSecureContext &&
      'showDirectoryPicker' in window &&
      typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function'
  );
  if (!hasApi) return false;
  // In cross-origin iframes showDirectoryPicker throws SecurityError
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
}

export function openPortfolioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB non supportato'));
      return;
    }
    const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
      if (!db.objectStoreNames.contains(IDB_HANDLES)) {
        db.createObjectStore(IDB_HANDLES);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function normalizeAssetPath(url: string | undefined): string {
  if (!url) return '';
  return url.startsWith('/src/assets/images/') ? `.${url}` : url;
}

export function normalizeLoadedData(raw: Partial<PortfolioData> | null | undefined): PortfolioData {
  const base: PortfolioData = JSON.parse(JSON.stringify(DEFAULT_PORTFOLIO_DATA));
  if (!raw || typeof raw !== 'object') return base;

  const merged: PortfolioData = {
    ...base,
    ...raw,
    indexTitle: raw.indexTitle ?? base.indexTitle,
    indexEmptyText: raw.indexEmptyText ?? base.indexEmptyText,
    footerImageUrl: normalizeAssetPath(raw.footerImageUrl ?? base.footerImageUrl),
    footerImageAspect: raw.footerImageAspect ?? base.footerImageAspect ?? 'auto',
    theme: {
      ...base.theme,
      ...(raw.theme || {}),
      accentColor: raw.theme?.accentColor || base.theme.accentColor,
      thumbAspect: raw.theme?.thumbAspect || base.theme.thumbAspect || 'auto',
      sectionGap:
        typeof raw.theme?.sectionGap === 'number' ? raw.theme.sectionGap : base.theme.sectionGap,
      columnGap:
        typeof raw.theme?.columnGap === 'number' ? raw.theme.columnGap : base.theme.columnGap,
      headerGap:
        typeof raw.theme?.headerGap === 'number' ? raw.theme.headerGap : base.theme.headerGap,
      pageBottomGap:
        typeof raw.theme?.pageBottomGap === 'number'
          ? raw.theme.pageBottomGap
          : base.theme.pageBottomGap,
      headerPadding:
        typeof raw.theme?.headerPadding === 'number'
          ? raw.theme.headerPadding
          : base.theme.headerPadding,
      pagePaddingX:
        typeof raw.theme?.pagePaddingX === 'number'
          ? raw.theme.pagePaddingX
          : base.theme.pagePaddingX,
      pagePaddingY:
        typeof raw.theme?.pagePaddingY === 'number'
          ? raw.theme.pagePaddingY
          : base.theme.pagePaddingY,
      bodyFontSize:
        typeof raw.theme?.bodyFontSize === 'number'
          ? raw.theme.bodyFontSize
          : base.theme.bodyFontSize,
      bodyLineHeight:
        typeof raw.theme?.bodyLineHeight === 'number'
          ? raw.theme.bodyLineHeight
          : base.theme.bodyLineHeight,
      headingScale:
        typeof raw.theme?.headingScale === 'number'
          ? raw.theme.headingScale
          : base.theme.headingScale,
      headingLetterSpacing:
        typeof raw.theme?.headingLetterSpacing === 'number'
          ? raw.theme.headingLetterSpacing
          : base.theme.headingLetterSpacing,
      contentBoxPadding:
        typeof raw.theme?.contentBoxPadding === 'number'
          ? raw.theme.contentBoxPadding
          : base.theme.contentBoxPadding,
      contentBoxRadius:
        typeof raw.theme?.contentBoxRadius === 'number'
          ? raw.theme.contentBoxRadius
          : base.theme.contentBoxRadius,
    },
    home: {
      ...base.home,
      ...(raw.home || {}),
      ctaUrl: raw.home?.ctaUrl ?? base.home.ctaUrl ?? '',
      secondaryCtaText: raw.home?.secondaryCtaText ?? base.home.secondaryCtaText,
      secondaryCtaUrl: raw.home?.secondaryCtaUrl ?? base.home.secondaryCtaUrl ?? '#info',
      heroImageUrl: normalizeAssetPath(raw.home?.heroImageUrl ?? base.home.heroImageUrl),
      heroAspect: raw.home?.heroAspect ?? base.home.heroAspect ?? 'auto',
      heroWidth: raw.home?.heroWidth ?? base.home.heroWidth ?? '100%',
      heroMaxHeight: raw.home?.heroMaxHeight ?? base.home.heroMaxHeight ?? '',
      heroFit: raw.home?.heroFit ?? base.home.heroFit ?? 'cover',
      heroCaption: raw.home?.heroCaption ?? base.home.heroCaption ?? '',
      heroSide: raw.home?.heroSide ?? base.home.heroSide ?? 'left',
      heroGap: typeof raw.home?.heroGap === 'number' ? raw.home.heroGap : base.home.heroGap ?? 32,
      extraButtons: Array.isArray(raw.home?.extraButtons) ? raw.home.extraButtons : [],
      blocks: Array.isArray(raw.home?.blocks) ? raw.home.blocks : [],
    },
    bio: {
      ...base.bio,
      ...(raw.bio || {}),
      portraitUrl: normalizeAssetPath(raw.bio?.portraitUrl ?? base.bio.portraitUrl),
      portraitAspect: raw.bio?.portraitAspect ?? base.bio.portraitAspect ?? 'auto',
      portraitWidth: raw.bio?.portraitWidth ?? base.bio.portraitWidth ?? '240px',
      portraitMaxHeight: raw.bio?.portraitMaxHeight ?? base.bio.portraitMaxHeight ?? '',
      portraitCaption: raw.bio?.portraitCaption ?? base.bio.portraitCaption ?? '',
      portraitSide: raw.bio?.portraitSide ?? base.bio.portraitSide ?? 'right',
      methodTitle: raw.bio?.methodTitle ?? base.bio.methodTitle,
      contactsTitle: raw.bio?.contactsTitle ?? base.bio.contactsTitle,
      paragraphs: Array.isArray(raw.bio?.paragraphs) ? raw.bio.paragraphs : base.bio.paragraphs,
      contacts: Array.isArray(raw.bio?.contacts) ? raw.bio.contacts : base.bio.contacts,
      cvSections: Array.isArray(raw.bio?.cvSections) ? raw.bio.cvSections : base.bio.cvSections,
      showPortrait: raw.bio?.showPortrait !== undefined ? raw.bio.showPortrait : true,
    },
    customPages: Array.isArray(raw.customPages)
      ? raw.customPages.map((pg) => ({
          ...pg,
          status: pg.status === 'draft' ? 'draft' : 'published',
          blocks: Array.isArray(pg.blocks) ? pg.blocks : [],
        }))
      : [],
    projects: Array.isArray(raw.projects)
      ? raw.projects.map((p) => ({
          ...p,
          status: p.status === 'draft' ? 'draft' : 'published',
          tags: Array.isArray(p.tags) ? p.tags : [],
          blocks: Array.isArray(p.blocks) ? p.blocks : [],
        }))
      : [],
    menu: [],
  };

  if (Array.isArray(raw.menu) && raw.menu.length > 0) {
    merged.menu = raw.menu;
  } else {
    merged.menu = [
      { id: 'm-home', label: 'Home', type: 'home', target: '', visible: true, newTab: false },
      { id: 'm-info', label: 'Chi sono', type: 'info', target: '', visible: true, newTab: false },
      ...merged.customPages.map((pg) => ({
        id: `m-${pg.id}`,
        label: pg.title,
        type: 'page' as const,
        target: pg.id,
        visible: true,
        newTab: false,
      })),
    ];
  }

  return merged;
}

export async function loadSavedPortfolio(): Promise<PortfolioData> {
  try {
    const db = await openPortfolioDB();
    const saved = await new Promise<Partial<PortfolioData> | null>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get('currentData');
      req.onsuccess = () => resolve((req.result as Partial<PortfolioData>) || null);
      req.onerror = () => resolve(null);
    });
    if (saved && Array.isArray(saved.projects)) {
      return normalizeLoadedData(saved);
    }
  } catch {
    // fallback below
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('portfolio_builder_v3');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PortfolioData>;
      if (parsed && Array.isArray(parsed.projects)) {
        return normalizeLoadedData(parsed);
      }
    }
  } catch {
    // ignore
  }

  return normalizeLoadedData(DEFAULT_PORTFOLIO_DATA);
}

export async function persistPortfolio(data: PortfolioData): Promise<void> {
  try {
    const db = await openPortfolioDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const req = tx.objectStore(IDB_STORE).put(data, 'currentData');
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage full
    }
  }
}

export async function loadDriveHandle(): Promise<DirectoryHandleLike | null> {
  try {
    const db = await openPortfolioDB();
    return await new Promise<DirectoryHandleLike | null>((resolve) => {
      const tx = db.transaction(IDB_HANDLES, 'readonly');
      const req = tx.objectStore(IDB_HANDLES).get('driveFolder');
      req.onsuccess = () => resolve((req.result as DirectoryHandleLike) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveDriveHandle(handle: DirectoryHandleLike): Promise<void> {
  const db = await openPortfolioDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_HANDLES, 'readwrite');
    const req = tx.objectStore(IDB_HANDLES).put(handle, 'driveFolder');
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function clearDriveHandle(): Promise<void> {
  try {
    const db = await openPortfolioDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_HANDLES, 'readwrite');
      const req = tx.objectStore(IDB_HANDLES).delete('driveFolder');
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}
