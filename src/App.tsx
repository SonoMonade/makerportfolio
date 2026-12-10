import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Pencil, Plus } from 'lucide-react';
import {
  ActionButtonItem,
  AppView,
  BlockOwnerKind,
  CmsTab,
  ContentBlock,
  DEFAULT_PORTFOLIO_DATA,
  DriveSyncStatus,
  MenuItemType,
  NewBlockPreset,
  PortfolioData,
  THEME_PRESETS,
  ViewportMode,
} from './types/portfolio';
import {
  collectMediaLibrary,
  compressImageFile,
  createGraphicPlaceholderSvg,
  createNewBlock,
  resolveThemeColors,
  safeUrl,
  slugify,
} from './utils/helpers';
import { resolveThemeFonts } from './utils/richText';
import {
  canUseFileSystemAccess,
  clearDriveHandle,
  DirectoryHandleLike,
  loadDriveHandle,
  loadSavedPortfolio,
  normalizeLoadedData,
  persistPortfolio,
  saveDriveHandle,
  STORAGE_KEY,
} from './utils/storage';
import {
  buildProductionBundle,
  buildStandaloneSingleHtml,
  buildZipArchive,
  downloadBlob,
  syncBundleToDriveFolder,
} from './utils/exporter';
import { EditableText } from './components/EditableText';
import { LightboxItem, LightboxModal } from './components/LightboxModal';
import { MediaLibraryModal } from './components/MediaLibraryModal';
import { PortfolioStage, QuickUploadRequest } from './components/PortfolioStage';
import { CmsInspector } from './components/CmsInspector';

function getBlockList(
  target: PortfolioData,
  kind: BlockOwnerKind,
  ownerIdx: number
): ContentBlock[] | null {
  if (kind === 'home') {
    if (!Array.isArray(target.home.blocks)) target.home.blocks = [];
    return target.home.blocks;
  }
  if (kind === 'page') {
    return target.customPages[ownerIdx]?.blocks || null;
  }
  return target.projects[ownerIdx]?.blocks || null;
}

export default function App() {
  const [data, setData] = useState<PortfolioData>(() =>
    normalizeLoadedData(DEFAULT_PORTFOLIO_DATA)
  );
  const [storageReady, setStorageReady] = useState(false);

  const [view, setView] = useState<AppView>('home');
  const [projectIndex, setProjectIndex] = useState(0);
  const [customPageIndex, setCustomPageIndex] = useState(0);
  const [activeTag, setActiveTag] = useState<string | null>(null);

  // Visual Builder State
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [cmsTab, setCmsTab] = useState<CmsTab>('pages');
  const [editingPageKind, setEditingPageKind] = useState<'home' | 'page'>('home');
  const [editingPageIndex, setEditingPageIndex] = useState(0);
  const [selectedBlockIndex, setSelectedBlockIndex] = useState<number | null>(null);

  // Undo / Redo History
  const [pastHistory, setPastHistory] = useState<string[]>([]);
  const [futureHistory, setFutureHistory] = useState<string[]>([]);
  const lastCommittedJsonRef = useRef<string>(JSON.stringify(DEFAULT_PORTFOLIO_DATA));
  const historyTimerRef = useRef<number | null>(null);

  // Google Drive Folder Autosave State
  const [driveStatus, setDriveStatus] = useState<DriveSyncStatus>(() =>
    canUseFileSystemAccess() ? 'disconnected' : 'unsupported'
  );
  const [driveFolderName, setDriveFolderName] = useState('');
  const [lastSaveLabel, setLastSaveLabel] = useState('IndexedDB attivo');
  const driveHandleRef = useRef<DirectoryHandleLike | null>(null);
  const driveWrittenAssetsRef = useRef<Set<string>>(new Set());
  const driveWritingRef = useRef(false);
  const drivePendingRef = useRef(false);
  const driveDebounceRef = useRef<number | null>(null);

  // Modals & Toast
  const [lightboxItems, setLightboxItems] = useState<LightboxItem[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const [mediaLibOpen, setMediaLibOpen] = useState(false);
  const mediaLibCallbackRef = useRef<((url: string) => void) | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<number | null>(null);

  // Hidden quick file input for direct canvas image swaps
  const quickFileRef = useRef<HTMLInputElement | null>(null);
  const quickUploadReqRef = useRef<QuickUploadRequest | null>(null);

  const canEdit = editorOpen && !previewMode;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 2600);
  }, []);

  // Apply dynamic theme CSS custom properties & document title
  useEffect(() => {
    const pal = resolveThemeColors(data.theme, THEME_PRESETS);
    const fnt = resolveThemeFonts(data.theme);
    const root = document.documentElement.style;
    root.setProperty('--bg-color', pal.bg);
    root.setProperty('--surface-color', pal.surface);
    root.setProperty('--text-primary', pal.text);
    root.setProperty('--text-secondary', pal.secondary);
    root.setProperty('--border-color', pal.border);
    root.setProperty('--accent-color', pal.accent);
    root.setProperty('--accent-contrast', pal.accentContrast);
    root.setProperty('--font-sans', fnt.body);
    root.setProperty('--font-display', fnt.display);
    root.setProperty('--max-width', data.theme.maxWidth || '1040px');
    root.setProperty('--page-padding-x', `${data.theme.pagePaddingX ?? 24}px`);
    root.setProperty('--body-font-size', `${data.theme.bodyFontSize ?? 14}px`);
    root.setProperty('--body-line-height', String(data.theme.bodyLineHeight ?? 1.6));
    root.setProperty('--body-font-weight', data.theme.bodyFontWeight || '400');
    root.setProperty('--heading-weight', data.theme.headingWeight || '600');
    root.setProperty('--heading-transform', data.theme.headingTransform || 'none');
    root.setProperty('--heading-letter-spacing', `${data.theme.headingLetterSpacing ?? -0.02}em`);
    root.setProperty('--heading-scale', String(data.theme.headingScale ?? 1));

    document.title = `${data.siteTitle} — ${data.siteSubtitle || 'Visual Design'}`;
    const metaDesc = document.getElementById('meta-description');
    if (metaDesc && data.siteDescription) {
      metaDesc.setAttribute('content', data.siteDescription);
    }
  }, [data.theme, data.siteTitle, data.siteSubtitle, data.siteDescription]);

  // Initial load from IndexedDB + saved Drive folder handle
  useEffect(() => {
    let active = true;
    (async () => {
      const loaded = await loadSavedPortfolio();
      if (!active) return;
      setData(loaded);
      lastCommittedJsonRef.current = JSON.stringify(loaded);

      if (canUseFileSystemAccess()) {
        const savedHandle = await loadDriveHandle();
        if (active && savedHandle) {
          driveHandleRef.current = savedHandle;
          setDriveFolderName(savedHandle.name);
          try {
            const perm = await savedHandle.queryPermission({ mode: 'readwrite' });
            setDriveStatus(perm === 'granted' ? 'synced' : 'needs-permission');
          } catch {
            setDriveStatus('needs-permission');
          }
        }
      }
      setStorageReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Sync URL hash to view state
  const syncFromHash = useCallback(
    (sourceData: PortfolioData, allowDrafts: boolean) => {
      const hash = window.location.hash.replace('#', '').trim();
      if (!hash || hash === 'home') {
        setView('home');
        setEditingPageKind('home');
        return;
      }
      if (hash === 'info') {
        setView('info');
        return;
      }
      const pgIdx = sourceData.customPages.findIndex(
        (p) => p.id === hash && (allowDrafts || p.status !== 'draft')
      );
      if (pgIdx >= 0) {
        setView('page');
        setCustomPageIndex(pgIdx);
        setEditingPageKind('page');
        setEditingPageIndex(pgIdx);
        return;
      }
      const prIdx = sourceData.projects.findIndex(
        (p) => p.id === hash && (allowDrafts || p.status !== 'draft')
      );
      if (prIdx >= 0) {
        setView('project');
        setProjectIndex(prIdx);
        return;
      }
      setView('home');
      setEditingPageKind('home');
    },
    []
  );

  useEffect(() => {
    if (!storageReady) return;
    syncFromHash(data, editorOpen);
    const onHash = () => syncFromHash(data, editorOpen);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [storageReady, data, editorOpen, syncFromHash]);

  const updateUrlHash = (slug: string) => {
    if (window.history.replaceState) {
      window.history.replaceState(
        null,
        '',
        slug ? `#${slug}` : window.location.pathname + window.location.search
      );
    }
  };

  // Drive Folder Sync with concurrency protection
  const runDriveSync = useCallback(async (snapshotData: PortfolioData) => {
    const handle = driveHandleRef.current;
    if (!handle) return;
    if (driveWritingRef.current) {
      drivePendingRef.current = true;
      return;
    }
    driveWritingRef.current = true;
    setDriveStatus('syncing');
    setLastSaveLabel('Sincronizzazione Drive...');
    try {
      const perm = await handle.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted') {
        setDriveStatus('needs-permission');
        setLastSaveLabel('Drive: riconnessione richiesta');
        return;
      }
      await syncBundleToDriveFolder(handle, snapshotData, driveWrittenAssetsRef.current);
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setDriveStatus('synced');
      setLastSaveLabel(`Drive sincronizzato (${time})`);
    } catch {
      setDriveStatus('error');
      setLastSaveLabel('Errore sync Drive (salvato in locale)');
    } finally {
      driveWritingRef.current = false;
      if (drivePendingRef.current) {
        drivePendingRef.current = false;
        void runDriveSync(snapshotData);
      }
    }
  }, []);

  // Core data mutator: saves to IndexedDB, updates history stack, and schedules Drive autosave
  const commitData = useCallback(
    (updater: (prev: PortfolioData) => PortfolioData, opts?: { skipHistory?: boolean }) => {
      setData((prev) => {
        const next = updater(prev);

        // Persist immediately in IndexedDB
        void persistPortfolio(next).then(() => {
          const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          if (!driveHandleRef.current) {
            setLastSaveLabel(`Salvato alle ${time}`);
          }
        });

        // Debounced history snapshot
        if (!opts?.skipHistory) {
          if (historyTimerRef.current) window.clearTimeout(historyTimerRef.current);
          historyTimerRef.current = window.setTimeout(() => {
            const nextJson = JSON.stringify(next);
            if (nextJson !== lastCommittedJsonRef.current) {
              const previousSnapshot = lastCommittedJsonRef.current;
              setPastHistory((h) => [...h.slice(-24), previousSnapshot]);
              setFutureHistory([]);
              lastCommittedJsonRef.current = nextJson;
            }
          }, 300);
        }

        // Debounced Drive autosave
        if (driveHandleRef.current && (driveStatus === 'synced' || driveStatus === 'syncing')) {
          setDriveStatus('syncing');
          if (driveDebounceRef.current) window.clearTimeout(driveDebounceRef.current);
          driveDebounceRef.current = window.setTimeout(() => {
            void runDriveSync(next);
          }, 1500);
        }

        return next;
      });
    },
    [driveStatus, runDriveSync]
  );

  // Undo & Redo
  const handleUndo = useCallback(() => {
    if (pastHistory.length === 0) return;
    const prevJson = pastHistory[pastHistory.length - 1];
    const currentJson = JSON.stringify(data);
    const restored = normalizeLoadedData(JSON.parse(prevJson) as PortfolioData);
    setPastHistory((h) => h.slice(0, -1));
    setFutureHistory((f) => [...f, currentJson]);
    lastCommittedJsonRef.current = prevJson;
    setData(restored);
    void persistPortfolio(restored);
    showToast('Modifica annullata');
  }, [pastHistory, data, showToast]);

  const handleRedo = useCallback(() => {
    if (futureHistory.length === 0) return;
    const nextJson = futureHistory[futureHistory.length - 1];
    const currentJson = JSON.stringify(data);
    const restored = normalizeLoadedData(JSON.parse(nextJson) as PortfolioData);
    setFutureHistory((f) => f.slice(0, -1));
    setPastHistory((h) => [...h, currentJson]);
    lastCommittedJsonRef.current = nextJson;
    setData(restored);
    void persistPortfolio(restored);
    showToast('Modifica ripristinata');
  }, [futureHistory, data, showToast]);

  // Global keyboard shortcuts (Ctrl+Z / Ctrl+Shift+Z)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!editorOpen) return;
      const el = document.activeElement as HTMLElement | null;
      const isTyping =
        el?.tagName === 'INPUT' || el?.tagName === 'TEXTAREA' || el?.isContentEditable;
      if (!isTyping && (e.ctrlKey || e.metaKey)) {
        if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
          e.preventDefault();
          handleUndo();
        } else if (
          (e.key.toLowerCase() === 'z' && e.shiftKey) ||
          e.key.toLowerCase() === 'y'
        ) {
          e.preventDefault();
          handleRedo();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [editorOpen, handleUndo, handleRedo]);

  // Navigation helpers
  const visibleProjects = useMemo(
    () => (editorOpen ? data.projects : data.projects.filter((p) => p.status !== 'draft')),
    [data.projects, editorOpen]
  );

  const openHomeView = () => {
    setView('home');
    setEditingPageKind('home');
    setActiveTag(null);
    setSelectedBlockIndex(null);
    updateUrlHash('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openInfoView = () => {
    setView('info');
    setSelectedBlockIndex(null);
    updateUrlHash('info');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProject = (idx: number) => {
    const proj = data.projects[idx];
    if (!proj) return;
    setView('project');
    setProjectIndex(idx);
    setSelectedBlockIndex(null);
    updateUrlHash(proj.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCustomPage = (idx: number) => {
    const pg = data.customPages[idx];
    if (!pg) return;
    setView('page');
    setCustomPageIndex(idx);
    setEditingPageKind('page');
    setEditingPageIndex(idx);
    setSelectedBlockIndex(null);
    updateUrlHash(pg.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // WordPress-style Menu click handler
  const handleMenuClick = (idx: number) => {
    const item = data.menu[idx];
    if (!item) return;
    if (item.type === 'home') {
      openHomeView();
    } else if (item.type === 'info') {
      openInfoView();
    } else if (item.type === 'page') {
      const i = data.customPages.findIndex((p) => p.id === item.target);
      if (i >= 0) openCustomPage(i);
    } else if (item.type === 'project') {
      const i = data.projects.findIndex((p) => p.id === item.target);
      if (i >= 0) openProject(i);
    } else if (item.type === 'tag') {
      setActiveTag((prev) => (prev === item.target ? null : item.target));
      document.getElementById('index-section')?.scrollIntoView({ behavior: 'smooth' });
    } else if (item.type === 'next') {
      if (visibleProjects.length === 0) return;
      if (view === 'home') {
        openProject(data.projects.indexOf(visibleProjects[0]));
      } else {
        const curProj = data.projects[projectIndex];
        const curPos = visibleProjects.indexOf(curProj);
        const nextProj = visibleProjects[(curPos + 1) % visibleProjects.length];
        openProject(data.projects.indexOf(nextProj));
      }
    }
  };

  // Lightbox opener (supports Home hero + Home blocks, Bio portrait, Pages, and legacy Projects)
  const handleOpenLightbox = (src: string) => {
    if (canEdit) return;
    const collectFromBlocks = (blocks: ContentBlock[], fallbackCap: string): LightboxItem[] => {
      const acc: LightboxItem[] = [];
      (blocks || []).forEach((b) => {
        if (b.type === 'single' && b.imageUrl?.trim()) {
          acc.push({ src: safeUrl(b.imageUrl), caption: b.caption || fallbackCap });
        } else if (b.type === 'pair') {
          b.items.forEach((it) => {
            if (it.imageUrl?.trim()) {
              acc.push({ src: safeUrl(it.imageUrl), caption: it.caption || fallbackCap });
            }
          });
        } else if (b.type === 'grid') {
          b.items.forEach((it) => {
            if (it.kind === 'image' && it.imageUrl?.trim()) {
              acc.push({ src: safeUrl(it.imageUrl), caption: it.caption || fallbackCap });
            }
          });
        } else if (b.type === 'gallery') {
          (b.items || []).forEach((it) => {
            if (it.imageUrl?.trim()) {
              acc.push({ src: safeUrl(it.imageUrl), caption: it.caption || fallbackCap });
            }
          });
        } else if (b.type === 'caseStudy') {
          (b.items || []).forEach((it) => {
            if (it.imageUrl?.trim()) {
              acc.push({
                src: safeUrl(it.imageUrl),
                caption: it.imageCaption || it.title || fallbackCap,
              });
            }
          });
        } else if (b.type === 'container') {
          (b.columns || []).forEach((col) => {
            acc.push(...collectFromBlocks(col.blocks || [], fallbackCap));
          });
        }
      });
      return acc;
    };

    if (view === 'home') {
      const list: LightboxItem[] = [];
      if (data.theme.homeLayout !== 'blocks-only' && data.home.heroImageUrl?.trim()) {
        list.push({
          src: safeUrl(data.home.heroImageUrl),
          caption: data.home.heroCaption || data.home.headline,
        });
      }
      list.push(...collectFromBlocks(data.home.blocks || [], data.home.headline || data.siteTitle));
      if (list.length === 0) return;
      setLightboxItems(list);
      setLightboxIndex(Math.max(0, list.findIndex((it) => it.src === src)));
      return;
    }

    if (view === 'info' && data.bio.portraitUrl) {
      setLightboxItems([
        { src: safeUrl(data.bio.portraitUrl), caption: data.bio.portraitCaption || data.bio.title },
      ]);
      setLightboxIndex(0);
      return;
    }

    const owner = view === 'page' ? data.customPages[customPageIndex] : data.projects[projectIndex];
    if (!owner) return;
    const list = collectFromBlocks(owner.blocks, owner.title);
    if (list.length === 0) return;
    setLightboxItems(list);
    setLightboxIndex(Math.max(0, list.findIndex((it) => it.src === src)));
  };

  // Media Library modal trigger
  const openMediaLibrary = (onPick: (url: string) => void) => {
    mediaLibCallbackRef.current = onPick;
    setMediaLibOpen(true);
  };

  const mediaLibraryItems = useMemo(() => collectMediaLibrary(data), [data]);

  // Quick canvas file upload trigger
  const triggerQuickUpload = (req: QuickUploadRequest) => {
    quickUploadReqRef.current = req;
    if (quickFileRef.current) {
      quickFileRef.current.value = '';
      quickFileRef.current.click();
    }
  };

  const handleQuickFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const req = quickUploadReqRef.current;
    if (!file || !req) return;
    try {
      const dataUrl = await compressImageFile(file, {
        maxDimension: req.kind === 'footerImage' ? 900 : 1800,
        quality: 0.84,
      });
      commitData((prev) => {
        const next: PortfolioData = JSON.parse(JSON.stringify(prev));
        if (req.kind === 'homeHero') {
          next.home.heroImageUrl = dataUrl;
        } else if (req.kind === 'bioPortrait') {
          next.bio.portraitUrl = dataUrl;
          next.bio.showPortrait = true;
        } else if (req.kind === 'footerImage') {
          next.footerImageUrl = dataUrl;
        } else if (req.targetKind && req.blockIdx !== undefined) {
          const list = getBlockList(next, req.targetKind, req.ownerIdx ?? 0);
          const blk = list?.[req.blockIdx];
          if (blk) {
            if (blk.type === 'single') blk.imageUrl = dataUrl;
            else if (blk.type === 'pair' && req.subIdx !== undefined && blk.items[req.subIdx]) {
              blk.items[req.subIdx].imageUrl = dataUrl;
            } else if (blk.type === 'grid' && req.subIdx !== undefined && blk.items[req.subIdx]) {
              blk.items[req.subIdx].imageUrl = dataUrl;
            } else if (blk.type === 'gallery' && req.subIdx !== undefined && blk.items[req.subIdx]) {
              blk.items[req.subIdx].imageUrl = dataUrl;
            } else if (blk.type === 'caseStudy' && req.subIdx !== undefined && blk.items[req.subIdx]) {
              blk.items[req.subIdx].imageUrl = dataUrl;
            } else if (
              blk.type === 'container' &&
              req.containerColIdx !== undefined &&
              req.childBlockIdx !== undefined
            ) {
              const child = blk.columns?.[req.containerColIdx]?.blocks?.[req.childBlockIdx];
              if (child) {
                if (child.type === 'single') {
                  child.imageUrl = dataUrl;
                } else if (
                  child.type === 'gallery' &&
                  req.subIdx !== undefined &&
                  child.items[req.subIdx]
                ) {
                  child.items[req.subIdx].imageUrl = dataUrl;
                } else if (
                  child.type === 'caseStudy' &&
                  req.subIdx !== undefined &&
                  child.items[req.subIdx]
                ) {
                  child.items[req.subIdx].imageUrl = dataUrl;
                }
              }
            }
          }
        }
        return next;
      });
      showToast('Immagine ottimizzata e caricata');
    } catch {
      showToast('Errore caricamento immagine');
    }
    e.target.value = '';
  };

  // Custom Page CRUD
  const addNewPage = () => {
    const num = data.customPages.length + 1;
    const pageId = `pagina-${Date.now().toString().slice(-4)}`;
    const pageTitle = `Nuova Pagina ${num}`;
    commitData((prev) => {
      const newMenu = [...prev.menu];
      const menuItem = {
        id: `m-${pageId}`,
        label: pageTitle,
        type: 'page' as const,
        target: pageId,
        visible: true,
        newTab: false,
      };
      const nextBtnIdx = newMenu.findIndex((m) => m.type === 'next');
      if (nextBtnIdx >= 0) newMenu.splice(nextBtnIdx, 0, menuItem);
      else newMenu.push(menuItem);
      return {
        ...prev,
        menu: newMenu,
        customPages: [
          ...prev.customPages,
          {
            id: pageId,
            title: pageTitle,
            status: 'published',
            meta: 'Sezione & Approfondimenti',
            description: 'Clicca qui per modificare il testo introduttivo di questa pagina.',
            blocks: [createNewBlock('text')],
          },
        ],
      };
    });
    const newIdx = data.customPages.length;
    setView('page');
    setCustomPageIndex(newIdx);
    setEditingPageKind('page');
    setEditingPageIndex(newIdx);
    setCmsTab('pages');
    setSelectedBlockIndex(0);
    updateUrlHash(pageId);
    showToast('Nuova pagina creata e aggiunta al menu');
  };

  const deletePage = (idx: number) => {
    const removed = data.customPages[idx];
    commitData((prev) => ({
      ...prev,
      customPages: prev.customPages.filter((_, i) => i !== idx),
      menu: removed
        ? prev.menu.filter((m) => !(m.type === 'page' && m.target === removed.id))
        : prev.menu,
    }));
    if (data.customPages.length <= 1) {
      openHomeView();
    } else {
      const nextIdx = Math.max(0, idx - 1);
      setCustomPageIndex(nextIdx);
      setEditingPageKind('page');
      setEditingPageIndex(nextIdx);
    }
    showToast('Pagina eliminata');
  };

  const movePage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      if (target < 0 || target >= next.customPages.length) return next;
      [next.customPages[idx], next.customPages[target]] = [
        next.customPages[target],
        next.customPages[idx],
      ];
      return next;
    });
    if (editingPageKind === 'page' && editingPageIndex === idx) {
      setEditingPageIndex(target);
    }
    if (view === 'page' && customPageIndex === idx) {
      setCustomPageIndex(target);
    }
  };

  // Block operations shared across Home, Custom Pages, and legacy Projects
  const updateBlock = (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    patch: Partial<ContentBlock>
  ) => {
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      if (list && list[blockIdx]) {
        if (patch.type && patch.type !== list[blockIdx].type) {
          list[blockIdx] = patch as ContentBlock;
        } else {
          list[blockIdx] = { ...list[blockIdx], ...patch } as ContentBlock;
        }
      }
      return next;
    });
  };

  const setGridCols = (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    colsVal: string
  ) => {
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      const blk = list?.[blockIdx];
      if (!blk || blk.type !== 'grid') return next;
      blk.cols = colsVal;
      const needed = colsVal.split(' ').length;
      while (blk.items.length < needed) {
        const n = blk.items.length + 1;
        blk.items.push({
          kind: 'image',
          imgFit: 'cover',
          caption: `Colonna ${n}`,
          imageUrl: '',
          svg: createGraphicPlaceholderSvg('#f4f4f3', '#111111', '#64748b', `Colonna ${n}`, 'grid'),
        });
      }
      if (blk.items.length > needed) blk.items = blk.items.slice(0, needed);
      return next;
    });
  };

  const addBlock = (kind: BlockOwnerKind, ownerIdx: number, preset: NewBlockPreset) => {
    let nextSelected = 0;
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      if (list) {
        list.push(createNewBlock(preset));
        nextSelected = list.length - 1;
      }
      return next;
    });
    setSelectedBlockIndex(nextSelected);
    showToast('Sezione aggiunta');
  };

  const duplicateBlock = (kind: BlockOwnerKind, ownerIdx: number, blockIdx: number) => {
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      if (list && list[blockIdx]) {
        list.splice(blockIdx + 1, 0, JSON.parse(JSON.stringify(list[blockIdx])));
      }
      return next;
    });
    setSelectedBlockIndex(blockIdx + 1);
    showToast('Sezione duplicata');
  };

  const moveBlock = (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    dir: -1 | 1
  ) => {
    const target = blockIdx + dir;
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      if (!list || target < 0 || target >= list.length) return next;
      [list[blockIdx], list[target]] = [list[target], list[blockIdx]];
      return next;
    });
    setSelectedBlockIndex(target);
  };

  const reorderBlocks = (
    kind: BlockOwnerKind,
    ownerIdx: number,
    fromIdx: number,
    toIdx: number
  ) => {
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      if (!list || fromIdx === toIdx) return next;
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      return next;
    });
    setSelectedBlockIndex(toIdx);
    showToast('Sezione riposizionata');
  };

  const removeBlock = (kind: BlockOwnerKind, ownerIdx: number, blockIdx: number) => {
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      list?.splice(blockIdx, 1);
      return next;
    });
    setSelectedBlockIndex(null);
    showToast('Sezione rimossa');
  };

  // Pair & Grid item update + horizontal move helpers
  const updatePairItem = (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    itemIdx: number,
    patch: Record<string, unknown>
  ) => {
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      const blk = list?.[blockIdx];
      if (blk && blk.type === 'pair' && blk.items[itemIdx]) {
        Object.assign(blk.items[itemIdx], patch);
      }
      return next;
    });
  };

  const movePairItem = (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    itemIdx: number,
    dir: -1 | 1
  ) => {
    const target = itemIdx + dir;
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      const blk = list?.[blockIdx];
      if (blk && blk.type === 'pair' && target >= 0 && target < blk.items.length) {
        [blk.items[itemIdx], blk.items[target]] = [blk.items[target], blk.items[itemIdx]];
      }
      return next;
    });
  };

  const updateGridItem = (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    colIdx: number,
    patch: Record<string, unknown>
  ) => {
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      const blk = list?.[blockIdx];
      if (blk && blk.type === 'grid' && blk.items[colIdx]) {
        Object.assign(blk.items[colIdx], patch);
      }
      return next;
    });
  };

  const moveGridItem = (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    colIdx: number,
    dir: -1 | 1
  ) => {
    const target = colIdx + dir;
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      const blk = list?.[blockIdx];
      if (blk && blk.type === 'grid' && target >= 0 && target < blk.items.length) {
        [blk.items[colIdx], blk.items[target]] = [blk.items[target], blk.items[colIdx]];
      }
      return next;
    });
  };

  // Button helpers (ButtonsBlock & Home extra buttons)
  const addButtonToBlock = (kind: BlockOwnerKind, ownerIdx: number, blockIdx: number) => {
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      const blk = list?.[blockIdx];
      if (blk && blk.type === 'buttons') {
        blk.items.push({
          id: `btn-${Date.now().toString(36)}`,
          label: 'Nuovo Bottone',
          url: 'https://',
          variant: blk.items.length === 0 ? 'accent' : 'outline',
          size: 'md',
          symbol: '→',
          newTab: true,
        });
      }
      return next;
    });
    showToast('Bottone aggiunto');
  };

  const updateButtonItem = (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    btnIdx: number,
    patch: Partial<ActionButtonItem>
  ) => {
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      const blk = list?.[blockIdx];
      if (blk && blk.type === 'buttons' && blk.items[btnIdx]) {
        Object.assign(blk.items[btnIdx], patch);
      }
      return next;
    });
  };

  const removeButtonFromBlock = (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    btnIdx: number
  ) => {
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      const blk = list?.[blockIdx];
      if (blk && blk.type === 'buttons') {
        blk.items.splice(btnIdx, 1);
      }
      return next;
    });
  };

  const moveButtonInBlock = (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    btnIdx: number,
    dir: -1 | 1
  ) => {
    const target = btnIdx + dir;
    commitData((prev) => {
      const next: PortfolioData = JSON.parse(JSON.stringify(prev));
      const list = getBlockList(next, kind, ownerIdx);
      const blk = list?.[blockIdx];
      if (blk && blk.type === 'buttons' && target >= 0 && target < blk.items.length) {
        [blk.items[btnIdx], blk.items[target]] = [blk.items[target], blk.items[btnIdx]];
      }
      return next;
    });
  };

  const addHomeExtraButton = () => {
    commitData((prev) => ({
      ...prev,
      home: {
        ...prev.home,
        extraButtons: [
          ...(prev.home.extraButtons || []),
          {
            id: `hbtn-${Date.now().toString(36)}`,
            label: 'Contattami',
            url: 'mailto:glr.angelini@gmail.com',
            variant: 'outline',
            size: 'md',
            symbol: '↗',
            newTab: true,
          },
        ],
      },
    }));
    showToast('Bottone aggiunto alla Home');
  };

  const updateHomeExtraButton = (btnIdx: number, patch: Partial<ActionButtonItem>) => {
    commitData((prev) => ({
      ...prev,
      home: {
        ...prev.home,
        extraButtons: (prev.home.extraButtons || []).map((b, i) =>
          i === btnIdx ? { ...b, ...patch } : b
        ),
      },
    }));
  };

  const moveHomeExtraButton = (btnIdx: number, dir: -1 | 1) => {
    const target = btnIdx + dir;
    commitData((prev) => {
      const btns = [...(prev.home.extraButtons || [])];
      if (target < 0 || target >= btns.length) return prev;
      [btns[btnIdx], btns[target]] = [btns[target], btns[btnIdx]];
      return { ...prev, home: { ...prev.home, extraButtons: btns } };
    });
  };

  const removeHomeExtraButton = (btnIdx: number) => {
    commitData((prev) => ({
      ...prev,
      home: {
        ...prev.home,
        extraButtons: (prev.home.extraButtons || []).filter((_, i) => i !== btnIdx),
      },
    }));
  };

  const navigateByHash = (slug: string) => {
    const clean = slug.replace(/^#/, '').trim();
    if (!clean || clean === 'home') {
      openHomeView();
      return;
    }
    if (clean === 'info') {
      openInfoView();
      return;
    }
    const pgIdx = data.customPages.findIndex((p) => p.id === clean);
    if (pgIdx >= 0) {
      openCustomPage(pgIdx);
      return;
    }
    const prIdx = data.projects.findIndex((p) => p.id === clean);
    if (prIdx >= 0) {
      openProject(prIdx);
    }
  };

  // Drive Folder Connect / Reconnect / Disconnect
  const handleConnectDrive = async () => {
    if (!canUseFileSystemAccess()) {
      showToast('Apri in una scheda top-level su Chrome, Edge o Brave.');
      return;
    }
    try {
      const picker = (
        window as unknown as {
          showDirectoryPicker: (o: { mode: string }) => Promise<DirectoryHandleLike>;
        }
      ).showDirectoryPicker;
      const handle = await picker({ mode: 'readwrite' });
      driveHandleRef.current = handle;
      driveWrittenAssetsRef.current.clear();
      setDriveFolderName(handle.name);
      await saveDriveHandle(handle);
      await runDriveSync(data);
      showToast(`Cartella "${handle.name}" collegata`);
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') {
        showToast('Impossibile accedere alla cartella selezionata.');
      }
    }
  };

  const handleReconnectDrive = async () => {
    const handle = driveHandleRef.current;
    if (!handle) {
      await handleConnectDrive();
      return;
    }
    try {
      const perm = await handle.requestPermission({ mode: 'readwrite' });
      if (perm === 'granted') {
        driveWrittenAssetsRef.current.clear();
        await runDriveSync(data);
        showToast('Cartella Drive riconnessa');
      }
    } catch {
      showToast('Permesso negato sulla cartella.');
    }
  };

  const handleDisconnectDrive = async () => {
    driveHandleRef.current = null;
    driveWrittenAssetsRef.current.clear();
    setDriveFolderName('');
    setDriveStatus(canUseFileSystemAccess() ? 'disconnected' : 'unsupported');
    await clearDriveHandle();
    showToast('Cartella Drive scollegata');
  };

  // Export handlers
  const handleExportZip = async () => {
    const { assetFiles, cleanHtml } = await buildProductionBundle(data);
    const zipFiles = [
      { name: 'index.html', content: cleanHtml },
      { name: '.nojekyll', content: '' },
      ...assetFiles.map((af) => ({ name: af.relPath, content: af.bytes })),
    ];
    downloadBlob(buildZipArchive(zipFiles), 'portfolio-sito.zip');
    showToast(`ZIP esportato (${assetFiles.length} file in assets/ + .nojekyll)`);
  };

  const handleExportSingleHtml = async () => {
    const html = await buildStandaloneSingleHtml(data);
    downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), 'index.html');
    showToast('index.html autonomo esportato (pronto per GitHub Pages)');
  };

  const handleExportJson = () => {
    downloadBlob(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
      'portfolio-backup.json'
    );
    showToast('Backup .json scaricato');
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '')) as Partial<PortfolioData>;
        if (
          parsed &&
          (Array.isArray(parsed.customPages) || Array.isArray(parsed.projects) || Boolean(parsed.home))
        ) {
          const normalized = normalizeLoadedData(parsed);
          commitData(() => normalized);
          setView('home');
          setEditingPageKind('home');
          setEditingPageIndex(0);
          setProjectIndex(0);
          setSelectedBlockIndex(null);
          updateUrlHash('');
          showToast('Backup JSON importato');
        } else {
          showToast('File JSON non valido');
        }
      } catch {
        showToast('Errore lettura file JSON');
      }
    };
    reader.readAsText(file);
  };

  const handleResetDefaults = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    const fresh = normalizeLoadedData(DEFAULT_PORTFOLIO_DATA);
    commitData(() => fresh);
    openHomeView();
    showToast('Stato iniziale pulito ripristinato');
  };

  // Label in top Elementor bar
  const editingLabel = useMemo(() => {
    if (view === 'home') return 'Pagina: Home';
    if (view === 'info') return 'Pagina: Chi sono & CV';
    if (view === 'page') return `Pagina: ${data.customPages[customPageIndex]?.title || ''}`;
    return `Sezione: ${data.projects[projectIndex]?.title || ''}`;
  }, [view, data.customPages, customPageIndex, data.projects, projectIndex]);

  // Legacy project index filtering (only displayed if backup contains projects)
  const filteredProjects = useMemo(() => {
    return data.projects
      .map((proj, origIdx) => ({ proj, origIdx }))
      .filter(({ proj }) => editorOpen || proj.status !== 'draft')
      .filter(({ proj }) => !activeTag || (proj.tags || []).includes(activeTag));
  }, [data.projects, editorOpen, activeTag]);

  const gridLayoutClass =
    data.theme.gridLayout === 'cols-3'
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10'
      : data.theme.gridLayout === 'cols-2'
      ? 'grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-11'
      : data.theme.gridLayout === 'list'
      ? 'grid-cols-1 gap-3.5'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-9';

  const isSimulatedFrame = editorOpen && viewport !== 'desktop';
  const headerPadding = data.theme.headerPadding ?? 14;
  const headerGap = data.theme.headerGap ?? 28;
  const pageBottomGap = data.theme.pageBottomGap ?? 36;
  const pagePaddingX = data.theme.pagePaddingX ?? 24;
  const pagePaddingY = data.theme.pagePaddingY ?? 0;
  const hasContentBox = Boolean(
    data.theme.contentBoxBg ||
      (data.theme.contentBoxPadding && data.theme.contentBoxPadding > 0) ||
      data.theme.contentBoxBorder
  );

  return (
    <div
      className={`min-h-screen transition-all duration-200 ${
        editorOpen ? 'pt-11 lg:pr-[405px]' : ''
      } ${isSimulatedFrame ? 'bg-neutral-200/80 py-14' : ''}`}
    >
      {/* Canvas Container (supports Desktop / Tablet / Mobile viewport simulation) */}
      <div
        className={`mx-auto w-full pb-16 transition-all duration-200 ${
          editorOpen && viewport === 'tablet'
            ? 'viewport-tablet max-w-[768px] rounded-xl py-6 shadow-xl'
            : editorOpen && viewport === 'mobile'
            ? 'viewport-mobile max-w-[390px] rounded-2xl px-4 py-5 shadow-xl'
            : 'viewport-desktop'
        }`}
        style={{
          backgroundColor: 'var(--bg-color)',
          paddingLeft: editorOpen && viewport === 'mobile' ? undefined : `${pagePaddingX}px`,
          paddingRight: editorOpen && viewport === 'mobile' ? undefined : `${pagePaddingX}px`,
          paddingTop: pagePaddingY > 0 ? `${pagePaddingY}px` : undefined,
        }}
      >
        {/* 1. STICKY HEADER & WORDPRESS-STYLE DYNAMIC MENU */}
        <header
          className="sticky z-40 mx-auto flex w-full flex-wrap items-center justify-between gap-6 border-b transition-colors"
          style={{
            top: editorOpen ? '44px' : '0px',
            maxWidth: 'var(--max-width)',
            backgroundColor: 'var(--bg-color)',
            borderColor: 'var(--text-primary)',
            paddingTop: `${headerPadding}px`,
            paddingBottom: `${headerPadding}px`,
            marginBottom: `${headerGap}px`,
          }}
        >
          {canEdit ? (
            <EditableText
              as="span"
              value={data.siteTitle}
              editable={true}
              onCommit={(val) => commitData((prev) => ({ ...prev, siteTitle: val }))}
              className="text-[15px] font-bold tracking-[-0.015em] whitespace-nowrap shrink-0"
              style={{ fontFamily: 'var(--font-display)' }}
            />
          ) : (
            <button
              type="button"
              onClick={openHomeView}
              title="Torna alla Home"
              className="text-[15px] font-bold tracking-[-0.015em] transition-opacity hover:opacity-65 whitespace-nowrap shrink-0"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {data.siteTitle}
            </button>
          )}

          <nav
            aria-label="Navigazione principale"
            className="flex flex-wrap items-center gap-5 text-[13px]"
            style={{ color: 'var(--text-secondary)' }}
          >
            {data.menu.map((item, idx) => {
              if (!item.visible) return null;
              if (item.type === 'next' && visibleProjects.length === 0) return null;

              if (item.type === 'page') {
                const pg = data.customPages.find((p) => p.id === item.target);
                if (!pg || (!editorOpen && pg.status === 'draft')) return null;
              }
              if (item.type === 'project') {
                const pr = data.projects.find((p) => p.id === item.target);
                if (!pr || (!editorOpen && pr.status === 'draft')) return null;
              }

              if (item.type === 'url') {
                return (
                  <a
                    key={item.id}
                    href={safeUrl(item.target) || '#'}
                    target={item.newTab ? '_blank' : undefined}
                    rel={item.newTab ? 'noopener noreferrer' : undefined}
                    className="transition-opacity hover:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {item.label}
                  </a>
                );
              }

              const isActive =
                (item.type === 'home' && view === 'home') ||
                (item.type === 'info' && view === 'info') ||
                (item.type === 'page' &&
                  view === 'page' &&
                  data.customPages[customPageIndex]?.id === item.target) ||
                (item.type === 'project' &&
                  view === 'project' &&
                  data.projects[projectIndex]?.id === item.target) ||
                (item.type === 'tag' && activeTag === item.target);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleMenuClick(idx)}
                  className={`transition-opacity hover:opacity-65 whitespace-nowrap shrink-0 ${
                    isActive ? 'font-semibold underline underline-offset-[6px]' : ''
                  }`}
                  style={{
                    color: isActive ? 'var(--accent-color)' : 'var(--text-secondary)',
                  }}
                >
                  {item.label}
                </button>
              );
            })}

            {canEdit && (
              <button
                type="button"
                onClick={addNewPage}
                title="Crea una nuova pagina e aggiungila al menu"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition-opacity hover:opacity-75 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Pagina</span>
              </button>
            )}
          </nav>
        </header>

        {/* 2. MAIN PORTFOLIO STAGE (with optional Content Box container frame) */}
        <div
          className="mx-auto w-full"
          style={
            hasContentBox
              ? {
                  maxWidth: 'var(--max-width)',
                  backgroundColor: data.theme.contentBoxBg || undefined,
                  padding: data.theme.contentBoxPadding
                    ? `${data.theme.contentBoxPadding}px`
                    : undefined,
                  borderRadius: data.theme.contentBoxRadius
                    ? `${data.theme.contentBoxRadius}px`
                    : undefined,
                  border: data.theme.contentBoxBorder
                    ? '1px solid var(--border-color)'
                    : undefined,
                  marginBottom: `${pageBottomGap}px`,
                }
              : undefined
          }
        >
        <PortfolioStage
          data={data}
          view={view}
          projectIndex={projectIndex}
          customPageIndex={customPageIndex}
          canEdit={canEdit}
          selectedBlockIndex={selectedBlockIndex}
          onSelectBlock={setSelectedBlockIndex}
          onFocusBlockInCms={(kind, bIdx) => {
            setSelectedBlockIndex(bIdx);
            setCmsTab('pages');
            if (kind === 'home') {
              setEditingPageKind('home');
            } else if (kind === 'page') {
              setEditingPageKind('page');
              setEditingPageIndex(customPageIndex);
            }
            window.setTimeout(() => {
              document
                .getElementById(`cms-block-card-${bIdx}`)
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 60);
          }}
          onOpenProject={openProject}
          onOpenPage={openCustomPage}
          onOpenInfo={openInfoView}
          onNavigateHash={navigateByHash}
          onOpenLightbox={handleOpenLightbox}
          onQuickUpload={triggerQuickUpload}
          onUpdateHomeField={(patch) =>
            commitData((prev) => ({ ...prev, home: { ...prev.home, ...patch } }))
          }
          onUpdateHomeExtraButton={updateHomeExtraButton}
          onMoveHomeExtraButton={moveHomeExtraButton}
          onAddHomeExtraButton={addHomeExtraButton}
          onUpdateBioField={(patch) =>
            commitData((prev) => ({ ...prev, bio: { ...prev.bio, ...patch } }))
          }
          onUpdateBioParagraph={(idx, val) =>
            commitData((prev) => {
              const paragraphs = [...prev.bio.paragraphs];
              paragraphs[idx] = val;
              return { ...prev, bio: { ...prev.bio, paragraphs } };
            })
          }
          onUpdateContact={(cIdx, field, val) =>
            commitData((prev) => ({
              ...prev,
              bio: {
                ...prev.bio,
                contacts: prev.bio.contacts.map((c, i) =>
                  i === cIdx ? { ...c, [field]: val } : c
                ),
              },
            }))
          }
          onUpdateCvSectionTitle={(sIdx, val) =>
            commitData((prev) => {
              const cvSections = prev.bio.cvSections.map((s, i) =>
                i === sIdx ? { ...s, title: val } : s
              );
              return { ...prev, bio: { ...prev.bio, cvSections } };
            })
          }
          onUpdateCvItem={(sIdx, iIdx, field, val) =>
            commitData((prev) => {
              const cvSections = prev.bio.cvSections.map((s, si) =>
                si === sIdx
                  ? {
                      ...s,
                      items: s.items.map((it, ii) =>
                        ii === iIdx ? { ...it, [field]: val } : it
                      ),
                    }
                  : s
              );
              return { ...prev, bio: { ...prev.bio, cvSections } };
            })
          }
          onUpdateOwnerField={(kind, idx, field, val) =>
            commitData((prev) => {
              const next: PortfolioData = JSON.parse(JSON.stringify(prev));
              const col = kind === 'page' ? next.customPages : next.projects;
              if (col[idx]) {
                col[idx][field] = val;
                if (kind === 'page' && field === 'title') {
                  const linked = next.menu.find(
                    (m) => m.type === 'page' && m.target === col[idx].id
                  );
                  if (linked) linked.label = val;
                }
              }
              return next;
            })
          }
          onUpdateBlockField={updateBlock}
          onUpdatePairItem={updatePairItem}
          onMovePairItem={movePairItem}
          onUpdateGridItem={updateGridItem}
          onMoveGridItem={moveGridItem}
          onUpdateButtonItem={updateButtonItem}
          onMoveButtonInBlock={moveButtonInBlock}
          onAddButtonToBlock={addButtonToBlock}
          onSetGridCols={setGridCols}
          onDuplicateBlock={duplicateBlock}
          onMoveBlock={moveBlock}
          onReorderBlocks={reorderBlocks}
          onRemoveBlock={removeBlock}
          onAddBlock={addBlock}
        />
        </div>

        {/* 3. LEGACY ARCHIVE INDEX (only rendered if imported backup actually contains projects) */}
        {visibleProjects.length > 0 && (
          <section
            id="index-section"
            aria-label="Indice lavori"
            className="mx-auto w-full border-t pt-8"
            style={{
              maxWidth: 'var(--max-width)',
              borderColor: 'var(--border-color)',
              marginBottom: `${pageBottomGap}px`,
            }}
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <span
                className="inline-flex items-center gap-1.5 text-xs tabular-nums"
                style={{ color: 'var(--text-secondary)' }}
              >
                {activeTag ? (
                  <>
                    Filtro: &ldquo;{activeTag}&rdquo; ({filteredProjects.length})
                  </>
                ) : (
                  <>
                    <EditableText
                      as="span"
                      value={data.indexTitle || 'Archivio'}
                      editable={canEdit}
                      onCommit={(val) => commitData((prev) => ({ ...prev, indexTitle: val }))}
                    />
                    <span>({visibleProjects.length})</span>
                  </>
                )}
              </span>
              {activeTag && (
                <button
                  type="button"
                  onClick={() => setActiveTag(null)}
                  className="text-xs underline underline-offset-4 transition-opacity hover:opacity-65"
                  style={{ color: 'var(--accent-color)' }}
                >
                  Mostra tutti
                </button>
              )}
            </div>

            <div className={`responsive-index-grid grid items-start ${gridLayoutClass}`}>
              {filteredProjects.map(({ proj, origIdx }) => {
                const isCurrent = view === 'project' && projectIndex === origIdx;
                const isList = data.theme.gridLayout === 'list';
                const thumbUrl = safeUrl(proj.thumbUrl);
                const thumbAspect = data.theme.thumbAspect || 'auto';
                const hasFixedThumbAspect = thumbAspect !== 'auto';

                return (
                  <div
                    key={proj.id}
                    className={`group flex ${
                      isList
                        ? 'flex-row items-center justify-between gap-4 border-b pb-3.5'
                        : 'flex-col gap-2'
                    }`}
                    style={isList ? { borderColor: 'var(--border-color)' } : undefined}
                  >
                    <div
                      className={`text-left ${
                        isList ? 'flex items-center gap-4' : 'flex flex-col gap-2.5'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => openProject(origIdx)}
                        aria-label={`Apri ${proj.title}`}
                        className={`overflow-hidden rounded-[3px] border transition-transform duration-200 group-hover:-translate-y-0.5 ${
                          isList ? 'w-24 shrink-0' : 'w-full'
                        }`}
                        style={{
                          backgroundColor: 'var(--surface-color)',
                          borderColor: isCurrent ? 'var(--accent-color)' : 'var(--border-color)',
                          borderWidth: isCurrent ? '1.5px' : '1px',
                          aspectRatio: hasFixedThumbAspect ? thumbAspect : undefined,
                        }}
                      >
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={proj.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className={
                              hasFixedThumbAspect
                                ? 'block h-full w-full object-cover'
                                : 'block h-auto w-full'
                            }
                          />
                        ) : proj.thumbSvg ? (
                          <div
                            className="w-full [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
                            dangerouslySetInnerHTML={{ __html: proj.thumbSvg }}
                          />
                        ) : null}
                      </button>

                      <div className="text-[13.5px] font-semibold leading-snug">
                        {isCurrent && (
                          <span className="mr-1" style={{ color: 'var(--accent-color)' }}>
                            •
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => openProject(origIdx)}
                          className="text-left transition-opacity hover:opacity-65"
                        >
                          {proj.title}
                        </button>
                      </div>
                    </div>

                    {(proj.tags || []).length > 0 && (
                      <div
                        className="flex flex-wrap items-center gap-1.5 text-[11.5px]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {proj.tags.map((tag, tIdx) => (
                          <React.Fragment key={tag}>
                            <button
                              type="button"
                              onClick={() => setActiveTag((prev) => (prev === tag ? null : tag))}
                              className={`transition-colors hover:underline ${
                                activeTag === tag ? 'font-semibold underline' : ''
                              }`}
                              style={
                                activeTag === tag ? { color: 'var(--accent-color)' } : undefined
                              }
                            >
                              {tag}
                            </button>
                            {tIdx < proj.tags.length - 1 && (
                              <span aria-hidden="true" className="opacity-50">
                                ·
                              </span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. TWO-COLUMN EDITORIAL FOOTER */}
        <footer
          className="responsive-split mx-auto grid w-full grid-cols-1 items-center gap-8 border-y py-7 text-xs md:grid-cols-[220px_1fr]"
          style={{
            maxWidth: 'var(--max-width)',
            borderColor: 'var(--text-primary)',
            color: 'var(--text-secondary)',
          }}
        >
          <div
            className="group/fimg relative w-full overflow-hidden rounded-[3px] border"
            style={{
              backgroundColor: 'var(--surface-color)',
              borderColor: 'var(--border-color)',
              aspectRatio:
                data.footerImageAspect && data.footerImageAspect !== 'auto'
                  ? data.footerImageAspect
                  : undefined,
            }}
          >
            {canEdit && (
              <button
                type="button"
                onClick={() => triggerQuickUpload({ kind: 'footerImage' })}
                className="absolute right-2 top-2 z-10 inline-flex items-center gap-1 rounded bg-neutral-900/90 px-2 py-1 text-[10.5px] text-white opacity-0 transition-opacity group-hover/fimg:opacity-100 hover:bg-blue-600"
              >
                <Camera className="h-3 w-3" />
                <span>Cambia</span>
              </button>
            )}
            {safeUrl(data.footerImageUrl) ? (
              <img
                src={safeUrl(data.footerImageUrl)}
                alt={data.siteTitle}
                loading="lazy"
                referrerPolicy="no-referrer"
                className={
                  data.footerImageAspect && data.footerImageAspect !== 'auto'
                    ? 'block h-full w-full object-cover'
                    : 'block h-auto w-full'
                }
              />
            ) : (
              <div
                className="w-full [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
                dangerouslySetInnerHTML={{
                  __html: createGraphicPlaceholderSvg(
                    '#f2f2f0',
                    '#111111',
                    '#868e96',
                    'Colophon',
                    'abstract'
                  ),
                }}
              />
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <EditableText
              as="div"
              value={data.footerCopy}
              editable={canEdit}
              onCommit={(val) => commitData((prev) => ({ ...prev, footerCopy: val }))}
              className="text-[13.5px] font-semibold"
              style={{ color: 'var(--text-primary)' }}
            />
            <EditableText
              as="div"
              value={data.footerNote}
              editable={canEdit}
              onCommit={(val) => commitData((prev) => ({ ...prev, footerNote: val }))}
            />
          </div>
        </footer>
      </div>

      {/* HIDDEN QUICK UPLOAD INPUT */}
      <input
        ref={quickFileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleQuickFileChange}
      />

      {/* FLOATING OPEN VISUAL BUILDER BUTTON (strictly when drawer is closed) */}
      {!editorOpen && (
        <button
          type="button"
          onClick={() => {
            if (view === 'page') {
              setEditingPageKind('page');
              setEditingPageIndex(customPageIndex);
              setCmsTab('pages');
            } else if (view === 'info') {
              setCmsTab('bio');
            } else {
              setEditingPageKind('home');
              setCmsTab('pages');
            }
            setEditorOpen(true);
            setPreviewMode(false);
          }}
          className="fixed bottom-5 left-5 z-[900] inline-flex items-center gap-2 rounded-full border border-white/15 bg-neutral-950 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition-transform hover:-translate-y-0.5"
        >
          <Pencil className="h-3.5 w-3.5" />
          <span>Gestisci Portfolio</span>
        </button>
      )}

      {/* ELEMENTOR-STYLE VISUAL INSPECTOR & TOP BAR */}
      <CmsInspector
        isOpen={editorOpen}
        data={data}
        activeTab={cmsTab}
        editingPageKind={editingPageKind}
        editingPageIndex={editingPageIndex}
        selectedBlockIndex={selectedBlockIndex}
        viewport={viewport}
        previewMode={previewMode}
        canUndo={pastHistory.length > 0}
        canRedo={futureHistory.length > 0}
        editingLabel={editingLabel}
        driveStatus={driveStatus}
        driveFolderName={driveFolderName}
        lastSaveLabel={lastSaveLabel}
        onClose={() => {
          setEditorOpen(false);
          setPreviewMode(false);
          setViewport('desktop');
          setSelectedBlockIndex(null);
        }}
        onChangeTab={(tab) => {
          setCmsTab(tab);
          if (tab === 'bio' && view !== 'info') {
            openInfoView();
          } else if (tab === 'pages') {
            if (editingPageKind === 'home' && view !== 'home') {
              openHomeView();
            } else if (
              editingPageKind === 'page' &&
              data.customPages.length > 0 &&
              view !== 'page'
            ) {
              openCustomPage(Math.min(editingPageIndex, data.customPages.length - 1));
            }
          }
        }}
        onChangeViewport={setViewport}
        onTogglePreview={() => setPreviewMode((p) => !p)}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSelectHomeInPages={openHomeView}
        onSelectPage={openCustomPage}
        onAddNewPage={addNewPage}
        onDeletePage={deletePage}
        onMovePage={movePage}
        onUpdatePageField={(idx, patch) => {
          commitData((prev) => {
            const next: PortfolioData = JSON.parse(JSON.stringify(prev));
            if (next.customPages[idx]) {
              Object.assign(next.customPages[idx], patch);
              if (typeof patch.title === 'string') {
                const linked = next.menu.find(
                  (m) => m.type === 'page' && m.target === next.customPages[idx].id
                );
                if (linked) linked.label = patch.title;
              }
            }
            return next;
          });
        }}
        onUpdatePageSlug={(idx, rawSlug) => {
          const clean = slugify(rawSlug);
          commitData((prev) => {
            const next: PortfolioData = JSON.parse(JSON.stringify(prev));
            const item = next.customPages[idx];
            if (!item) return next;
            const oldId = item.id;
            item.id = clean;
            next.menu.forEach((m) => {
              if (m.type === 'page' && m.target === oldId) {
                m.target = clean;
              }
            });
            return next;
          });
          if (view === 'page' && customPageIndex === idx) {
            updateUrlHash(clean);
          }
        }}
        onCopyHash={(slug) => {
          void navigator.clipboard?.writeText(`#${slug}`);
          showToast(`Copiato: #${slug}`);
        }}
        onAddBlock={addBlock}
        onDuplicateBlock={duplicateBlock}
        onMoveBlock={moveBlock}
        onRemoveBlock={removeBlock}
        onUpdateBlock={updateBlock}
        onUpdatePairItem={updatePairItem}
        onMovePairItem={movePairItem}
        onUpdateGridItem={updateGridItem}
        onMoveGridItem={moveGridItem}
        onSetGridCols={setGridCols}
        onAddButtonToBlock={addButtonToBlock}
        onUpdateButtonItem={updateButtonItem}
        onRemoveButtonFromBlock={removeButtonFromBlock}
        onMoveButtonInBlock={moveButtonInBlock}
        onAddHomeExtraButton={addHomeExtraButton}
        onUpdateHomeExtraButton={updateHomeExtraButton}
        onMoveHomeExtraButton={moveHomeExtraButton}
        onRemoveHomeExtraButton={removeHomeExtraButton}
        onAddMenuItem={(type: MenuItemType) => {
          commitData((prev) => {
            const nextMenu = [...prev.menu];
            const newItem = {
              id: `m-${Date.now()}`,
              label:
                type === 'url'
                  ? 'Instagram'
                  : type === 'home'
                  ? 'Home'
                  : type === 'info'
                  ? 'Chi sono'
                  : 'Pagina',
              type,
              target:
                type === 'page'
                  ? prev.customPages[0]?.id || ''
                  : type === 'url'
                  ? 'https://'
                  : '',
              visible: true,
              newTab: type === 'url',
            };
            nextMenu.push(newItem);
            return { ...prev, menu: nextMenu };
          });
        }}
        onUpdateMenuItem={(idx, patch) => {
          commitData((prev) => ({
            ...prev,
            menu: prev.menu.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
          }));
        }}
        onChangeMenuItemType={(idx, newType) => {
          commitData((prev) => ({
            ...prev,
            menu: prev.menu.map((m, i) => {
              if (i !== idx) return m;
              const target =
                newType === 'page'
                  ? prev.customPages[0]?.id || ''
                  : newType === 'project'
                  ? prev.projects[0]?.id || ''
                  : newType === 'url'
                  ? 'https://'
                  : '';
              return { ...m, type: newType, target };
            }),
          }));
        }}
        onMoveMenuItem={(idx, dir) => {
          const target = idx + dir;
          commitData((prev) => {
            if (target < 0 || target >= prev.menu.length) return prev;
            const nextMenu = [...prev.menu];
            [nextMenu[idx], nextMenu[target]] = [nextMenu[target], nextMenu[idx]];
            return { ...prev, menu: nextMenu };
          });
        }}
        onRemoveMenuItem={(idx) => {
          commitData((prev) => ({
            ...prev,
            menu: prev.menu.filter((_, i) => i !== idx),
          }));
        }}
        onUpdateTheme={(patch) =>
          commitData((prev) => ({ ...prev, theme: { ...prev.theme, ...patch } }))
        }
        onUpdateBio={(patch) =>
          commitData((prev) => ({ ...prev, bio: { ...prev.bio, ...patch } }))
        }
        onUpdateBioParagraph={(idx, value) =>
          commitData((prev) => {
            const paragraphs = [...prev.bio.paragraphs];
            paragraphs[idx] = value;
            return { ...prev, bio: { ...prev.bio, paragraphs } };
          })
        }
        onAddCvSection={() =>
          commitData((prev) => ({
            ...prev,
            bio: {
              ...prev.bio,
              cvSections: [
                ...prev.bio.cvSections,
                {
                  title: 'Formazione & Mostre',
                  items: [{ period: '2024', role: 'Titolo', org: 'Istituto' }],
                },
              ],
            },
          }))
        }
        onRemoveCvSection={(sIdx) =>
          commitData((prev) => ({
            ...prev,
            bio: {
              ...prev.bio,
              cvSections: prev.bio.cvSections.filter((_, i) => i !== sIdx),
            },
          }))
        }
        onMoveCvSection={(sIdx, dir) => {
          const target = sIdx + dir;
          commitData((prev) => {
            const list = [...prev.bio.cvSections];
            if (target < 0 || target >= list.length) return prev;
            [list[sIdx], list[target]] = [list[target], list[sIdx]];
            return { ...prev, bio: { ...prev.bio, cvSections: list } };
          });
        }}
        onUpdateCvSectionTitle={(sIdx, title) =>
          commitData((prev) => ({
            ...prev,
            bio: {
              ...prev.bio,
              cvSections: prev.bio.cvSections.map((s, i) =>
                i === sIdx ? { ...s, title } : s
              ),
            },
          }))
        }
        onAddCvItem={(sIdx) =>
          commitData((prev) => ({
            ...prev,
            bio: {
              ...prev.bio,
              cvSections: prev.bio.cvSections.map((s, i) =>
                i === sIdx
                  ? {
                      ...s,
                      items: [
                        ...s.items,
                        { period: '2025', role: 'Ruolo / Titolo', org: 'Ente / Studio' },
                      ],
                    }
                  : s
              ),
            },
          }))
        }
        onRemoveCvItem={(sIdx, iIdx) =>
          commitData((prev) => ({
            ...prev,
            bio: {
              ...prev.bio,
              cvSections: prev.bio.cvSections.map((s, i) =>
                i === sIdx ? { ...s, items: s.items.filter((_, ii) => ii !== iIdx) } : s
              ),
            },
          }))
        }
        onMoveCvItem={(sIdx, iIdx, dir) => {
          const target = iIdx + dir;
          commitData((prev) => ({
            ...prev,
            bio: {
              ...prev.bio,
              cvSections: prev.bio.cvSections.map((s, i) => {
                if (i !== sIdx || target < 0 || target >= s.items.length) return s;
                const items = [...s.items];
                [items[iIdx], items[target]] = [items[target], items[iIdx]];
                return { ...s, items };
              }),
            },
          }));
        }}
        onUpdateCvItem={(sIdx, iIdx, field, value) =>
          commitData((prev) => ({
            ...prev,
            bio: {
              ...prev.bio,
              cvSections: prev.bio.cvSections.map((s, si) =>
                si === sIdx
                  ? {
                      ...s,
                      items: s.items.map((it, ii) =>
                        ii === iIdx ? { ...it, [field]: value } : it
                      ),
                    }
                  : s
              ),
            },
          }))
        }
        onAddContact={() =>
          commitData((prev) => ({
            ...prev,
            bio: {
              ...prev.bio,
              contacts: [...prev.bio.contacts, { label: 'Nuovo', value: 'Valore', href: '' }],
            },
          }))
        }
        onRemoveContact={(cIdx) =>
          commitData((prev) => ({
            ...prev,
            bio: {
              ...prev.bio,
              contacts: prev.bio.contacts.filter((_, i) => i !== cIdx),
            },
          }))
        }
        onUpdateContact={(cIdx, field, value) =>
          commitData((prev) => ({
            ...prev,
            bio: {
              ...prev.bio,
              contacts: prev.bio.contacts.map((c, i) =>
                i === cIdx ? { ...c, [field]: value } : c
              ),
            },
          }))
        }
        onUpdateHome={(patch) =>
          commitData((prev) => ({ ...prev, home: { ...prev.home, ...patch } }))
        }
        onUpdateGlobal={(patch) => commitData((prev) => ({ ...prev, ...patch }))}
        onOpenMediaLibrary={openMediaLibrary}
        onConnectDrive={() => void handleConnectDrive()}
        onReconnectDrive={() => void handleReconnectDrive()}
        onSyncDriveNow={() => void runDriveSync(data)}
        onDisconnectDrive={() => void handleDisconnectDrive()}
        onExportZip={() => void handleExportZip()}
        onExportSingleHtml={() => void handleExportSingleHtml()}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onResetDefaults={handleResetDefaults}
        onNotify={showToast}
      />

      {/* LIGHTBOX MODAL */}
      <LightboxModal
        items={lightboxItems}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(-1)}
        onChangeIndex={setLightboxIndex}
      />

      {/* MEDIA LIBRARY MODAL */}
      <MediaLibraryModal
        open={mediaLibOpen}
        items={mediaLibraryItems}
        onSelect={(url) => {
          mediaLibCallbackRef.current?.(url);
          setMediaLibOpen(false);
          showToast('Immagine applicata dalla Libreria');
        }}
        onClose={() => setMediaLibOpen(false)}
      />

      {/* TOAST FEEDBACK */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[2200] rounded-md bg-neutral-950 px-4 py-2.5 text-xs font-medium text-white shadow-xl"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
