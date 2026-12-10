import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  FolderSync,
  HardDrive,
  Home as HomeIcon,
  Image as ImageIcon,
  Monitor,
  Plus,
  Redo2,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Tablet,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import {
  ACCENT_SWATCHES,
  ActionButtonItem,
  AlignOption,
  AspectPreset,
  BlockOwnerKind,
  ButtonSize,
  ButtonVariant,
  CmsTab,
  ColorScheme,
  ContentBlock,
  DividerStyle,
  DriveSyncStatus,
  EDITORIAL_SYMBOLS,
  ExtendedAlignOption,
  FONT_FAMILIES,
  FONT_PRESETS,
  FontFamilyPreset,
  FontWeightOption,
  HomeLayoutPreset,
  HorizontalSide,
  ImageFitOption,
  MenuItemType,
  NewBlockPreset,
  PortfolioData,
  PublishStatus,
  TextTransformOption,
  THEME_PRESETS,
  ViewportMode,
} from '../types/portfolio';
import {
  compressImageFile,
  convertBlockToContainer,
  getPortfolioStats,
  resolveThemeColors,
  shiftAlignHorizontal,
} from '../utils/helpers';
import { canUseFileSystemAccess } from '../utils/storage';
import { BlockInspectorTabs, ButtonsListEditor } from './BlockInspectorTabs';

interface CmsInspectorProps {
  isOpen: boolean;
  data: PortfolioData;
  activeTab: CmsTab;
  /** 'home' when editing Home in Pagine tab, otherwise 'page' */
  editingPageKind: 'home' | 'page';
  editingPageIndex: number;
  selectedBlockIndex: number | null;
  viewport: ViewportMode;
  previewMode: boolean;
  canUndo: boolean;
  canRedo: boolean;
  editingLabel: string;
  driveStatus: DriveSyncStatus;
  driveFolderName: string;
  lastSaveLabel: string;
  onClose: () => void;
  onChangeTab: (tab: CmsTab) => void;
  onChangeViewport: (vp: ViewportMode) => void;
  onTogglePreview: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSelectHomeInPages: () => void;
  onSelectPage: (idx: number) => void;
  onAddNewPage: () => void;
  onDeletePage: (idx: number) => void;
  onMovePage: (idx: number, dir: -1 | 1) => void;
  onUpdatePageField: (idx: number, patch: Record<string, unknown>) => void;
  onUpdatePageSlug: (idx: number, slug: string) => void;
  onCopyHash: (slug: string) => void;
  onAddBlock: (kind: BlockOwnerKind, ownerIdx: number, preset: NewBlockPreset) => void;
  onDuplicateBlock: (kind: BlockOwnerKind, ownerIdx: number, blockIdx: number) => void;
  onMoveBlock: (kind: BlockOwnerKind, ownerIdx: number, blockIdx: number, dir: -1 | 1) => void;
  onRemoveBlock: (kind: BlockOwnerKind, ownerIdx: number, blockIdx: number) => void;
  onUpdateBlock: (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    patch: Partial<ContentBlock>
  ) => void;
  onUpdatePairItem: (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    itemIdx: number,
    patch: Record<string, unknown>
  ) => void;
  onMovePairItem: (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    itemIdx: number,
    dir: -1 | 1
  ) => void;
  onUpdateGridItem: (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    colIdx: number,
    patch: Record<string, unknown>
  ) => void;
  onMoveGridItem: (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    colIdx: number,
    dir: -1 | 1
  ) => void;
  onSetGridCols: (kind: BlockOwnerKind, ownerIdx: number, blockIdx: number, cols: string) => void;
  onAddButtonToBlock: (kind: BlockOwnerKind, ownerIdx: number, blockIdx: number) => void;
  onUpdateButtonItem: (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    btnIdx: number,
    patch: Partial<ActionButtonItem>
  ) => void;
  onRemoveButtonFromBlock: (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    btnIdx: number
  ) => void;
  onMoveButtonInBlock: (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    btnIdx: number,
    dir: -1 | 1
  ) => void;
  onAddHomeExtraButton: () => void;
  onUpdateHomeExtraButton: (btnIdx: number, patch: Partial<ActionButtonItem>) => void;
  onMoveHomeExtraButton: (btnIdx: number, dir: -1 | 1) => void;
  onRemoveHomeExtraButton: (btnIdx: number) => void;
  onAddMenuItem: (type: MenuItemType) => void;
  onUpdateMenuItem: (idx: number, patch: Record<string, unknown>) => void;
  onChangeMenuItemType: (idx: number, newType: MenuItemType) => void;
  onMoveMenuItem: (idx: number, dir: -1 | 1) => void;
  onRemoveMenuItem: (idx: number) => void;
  onUpdateTheme: (patch: Partial<PortfolioData['theme']>) => void;
  onUpdateBio: (patch: Partial<PortfolioData['bio']>) => void;
  onUpdateBioParagraph: (idx: number, value: string) => void;
  onAddCvSection: () => void;
  onRemoveCvSection: (sIdx: number) => void;
  onMoveCvSection: (sIdx: number, dir: -1 | 1) => void;
  onUpdateCvSectionTitle: (sIdx: number, title: string) => void;
  onAddCvItem: (sIdx: number) => void;
  onRemoveCvItem: (sIdx: number, iIdx: number) => void;
  onMoveCvItem: (sIdx: number, iIdx: number, dir: -1 | 1) => void;
  onUpdateCvItem: (
    sIdx: number,
    iIdx: number,
    field: 'period' | 'role' | 'org',
    value: string
  ) => void;
  onAddContact: () => void;
  onRemoveContact: (cIdx: number) => void;
  onUpdateContact: (cIdx: number, field: 'label' | 'value' | 'href', value: string) => void;
  onUpdateHome: (patch: Partial<PortfolioData['home']>) => void;
  onUpdateGlobal: (patch: Partial<PortfolioData>) => void;
  onOpenMediaLibrary: (onPick: (url: string) => void) => void;
  onConnectDrive: () => void;
  onReconnectDrive: () => void;
  onSyncDriveNow: () => void;
  onDisconnectDrive: () => void;
  onExportZip: () => void;
  onExportSingleHtml: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetDefaults: () => void;
  onNotify: (msg: string) => void;
}

const inputCls =
  'w-full rounded border border-neutral-200 bg-white px-2.5 py-1.5 text-[12.5px] text-neutral-900 focus:border-blue-600 focus:outline-none';
const selectCls =
  'w-full rounded border border-neutral-200 bg-white px-2 py-1.5 text-[12.5px] text-neutral-900 focus:border-blue-600 focus:outline-none';
const labelCls = 'text-[10.5px] font-semibold uppercase tracking-[0.04em] text-neutral-500';
const btnCls =
  'inline-flex items-center justify-center gap-1 rounded border border-neutral-200 bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-neutral-800 transition-colors hover:border-neutral-900 disabled:cursor-default disabled:opacity-40 whitespace-nowrap';
const btnPrimaryCls =
  'inline-flex items-center justify-center gap-1.5 rounded border border-blue-600 bg-blue-600 px-3 py-1.5 text-[11.5px] font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-40 whitespace-nowrap';
const btnDangerCls =
  'inline-flex items-center justify-center gap-1 rounded border border-red-200 bg-white px-2 py-1.5 text-[11.5px] font-medium text-red-700 transition-colors hover:border-red-500 hover:bg-red-50 whitespace-nowrap';

function parsePercentWidth(raw?: string, fallback = 100): number {
  if (!raw) return fallback;
  const n = parseInt(String(raw).replace(/[^0-9]/g, ''), 10);
  if (Number.isNaN(n)) return fallback;
  return Math.max(20, Math.min(100, n));
}

const ImageControl: React.FC<{
  label: string;
  value: string;
  maxDimension?: number;
  onChangeUrl: (url: string) => void;
  onOpenLibrary: () => void;
  onNotify: (msg: string) => void;
}> = ({ label, value, maxDimension = 1800, onChangeUrl, onOpenLibrary, onNotify }) => {
  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, { maxDimension, quality: 0.84 });
      onChangeUrl(compressed);
      onNotify('Immagine ottimizzata e caricata');
    } catch {
      onNotify('Errore caricamento immagine');
    }
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label className={labelCls}>{label}</label>
      <button
        type="button"
        onClick={onOpenLibrary}
        title="Clicca sull'anteprima per aprire la Libreria Media"
        className="group relative flex h-24 w-full items-center justify-center overflow-hidden rounded border border-neutral-200 bg-neutral-100 transition-colors hover:border-blue-600"
      >
        {value ? (
          <img
            src={value}
            alt={label}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex flex-col items-center gap-1 text-neutral-400">
            <ImageIcon className="h-5 w-5" />
            <span className="text-[11px] font-medium">Scegli immagine</span>
          </div>
        )}
        <span className="absolute inset-x-0 bottom-0 bg-neutral-950/75 py-1 text-center text-[10.5px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
          Apri Libreria Media
        </span>
      </button>
      <input
        type="text"
        className={inputCls}
        placeholder="assets/foto.webp o URL"
        value={value || ''}
        onChange={(e) => onChangeUrl(e.target.value)}
      />
      <div className="flex items-center gap-1.5">
        <label className={`${btnCls} flex-1 cursor-pointer`}>
          <Upload className="h-3.5 w-3.5" />
          <span>Carica da PC</span>
          <input type="file" accept="image/*" hidden onChange={handleFile} />
        </label>
        <button type="button" onClick={onOpenLibrary} className={btnCls}>
          <ImageIcon className="h-3.5 w-3.5" />
          <span>Libreria</span>
        </button>
      </div>
    </div>
  );
};

const AspectSelect: React.FC<{
  label?: string;
  value?: AspectPreset;
  onChange: (val: AspectPreset) => void;
}> = ({ label = 'Adattamento Box', value = 'auto', onChange }) => (
  <div className="flex flex-col gap-1">
    <label className={labelCls}>{label}</label>
    <select
      className={selectCls}
      value={value}
      onChange={(e) => onChange(e.target.value as AspectPreset)}
    >
      <option value="auto">Adattivo (segue la foto)</option>
      <option value="16/9">16:9 (Orizzontale)</option>
      <option value="4/3">4:3 (Classico)</option>
      <option value="1/1">1:1 (Quadrato)</option>
      <option value="3/4">3:4 (Verticale)</option>
    </select>
  </div>
);

const PhotoSizeControls: React.FC<{
  width?: string;
  align?: AlignOption;
  aspect?: AspectPreset;
  maxHeight?: string;
  imgFit?: ImageFitOption;
  showAlign?: boolean;
  onChangeWidth: (val: string) => void;
  onChangeAlign?: (val: AlignOption) => void;
  onChangeAspect: (val: AspectPreset) => void;
  onChangeHeight: (val: string) => void;
  onChangeFit: (val: ImageFitOption) => void;
}> = ({
  width = '100%',
  align = 'left',
  aspect = 'auto',
  maxHeight,
  imgFit = 'cover',
  showAlign = true,
  onChangeWidth,
  onChangeAlign,
  onChangeAspect,
  onChangeHeight,
  onChangeFit,
}) => {
  const pct = parsePercentWidth(width, 100);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <label className={labelCls}>Grandezza Foto</label>
          <span className="text-[11px] font-semibold tabular-nums text-neutral-700">{pct}%</span>
        </div>
        <input
          type="range"
          min={25}
          max={100}
          step={5}
          value={pct}
          onChange={(e) => onChangeWidth(`${e.target.value}%`)}
          className="w-full accent-blue-600"
        />
        <div className="flex gap-1">
          {(['35%', '50%', '75%', '100%'] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChangeWidth(preset)}
              className={`flex-1 rounded border py-0.5 text-[10.5px] font-medium ${
                `${pct}%` === preset
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {showAlign && onChangeAlign && (
        <div className="flex flex-col gap-1">
          <label className={labelCls}>Posizione Orizzontale</label>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ['left', 'Sinistra'],
                ['center', 'Centro'],
                ['right', 'Destra'],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => onChangeAlign(val)}
                className={`rounded border py-1 text-[11px] font-medium ${
                  align === val
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      )}

      <AspectSelect value={aspect} onChange={onChangeAspect} />
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <label className={labelCls}>Altezza Max (px)</label>
          <input
            type="number"
            className={inputCls}
            placeholder="Auto"
            min={60}
            max={1400}
            value={maxHeight || ''}
            onChange={(e) => onChangeHeight(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelCls}>Ritaglio</label>
          <select
            className={selectCls}
            value={imgFit}
            onChange={(e) => onChangeFit(e.target.value as ImageFitOption)}
          >
            <option value="cover">Riempi (Cover)</option>
            <option value="contain">Intera (Contain)</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export const CmsInspector: React.FC<CmsInspectorProps> = (props) => {
  const {
    isOpen,
    data,
    activeTab,
    editingPageKind,
    editingPageIndex,
    selectedBlockIndex,
    viewport,
    previewMode,
    canUndo,
    canRedo,
    editingLabel,
    driveStatus,
    driveFolderName,
    lastSaveLabel,
  } = props;

  if (!isOpen) return null;

  const tabs: Array<{ id: CmsTab; label: string }> = [
    { id: 'pages', label: 'Pagine' },
    { id: 'menu', label: 'Menu' },
    { id: 'bio', label: 'Bio/CV' },
    { id: 'style', label: 'Stile' },
    { id: 'export', label: 'Drive/Zip' },
  ];

  const renderBlocksInspector = (kind: BlockOwnerKind, ownerIdx: number, blocks: ContentBlock[]) => (
    <div className="flex flex-col gap-3">
      {blocks.map((b, bIdx) => {
        const isHighlighted = selectedBlockIndex === bIdx;
        const hasAlign =
          b.type === 'container' ||
          b.type === 'caseStudy' ||
          b.type === 'code' ||
          b.type === 'heading' ||
          b.type === 'single' ||
          b.type === 'text' ||
          b.type === 'video' ||
          b.type === 'buttons' ||
          b.type === 'spacer' ||
          b.type === 'accordion' ||
          b.type === 'tabs' ||
          b.type === 'map' ||
          b.type === 'form' ||
          b.type === 'callout';
        const curAlign: ExtendedAlignOption =
          hasAlign && 'align' in b && b.align
            ? b.align
            : b.type === 'spacer'
            ? 'center'
            : 'left';

        const handleHorizontalShift = (dir: -1 | 1) => {
          if (hasAlign) {
            const nextAlign = shiftAlignHorizontal(
              curAlign,
              dir,
              b.type === 'spacer' ? 'center' : 'left'
            );
            props.onUpdateBlock(kind, ownerIdx, bIdx, { align: nextAlign } as Partial<ContentBlock>);
          } else if (b.type === 'pair') {
            props.onMovePairItem(kind, ownerIdx, bIdx, 0, 1);
          } else if (b.type === 'grid' && b.items.length > 1) {
            const items = [...b.items];
            if (dir === -1) {
              const first = items.shift();
              if (first) items.push(first);
            } else {
              const last = items.pop();
              if (last) items.unshift(last);
            }
            props.onUpdateBlock(kind, ownerIdx, bIdx, { items } as Partial<ContentBlock>);
          } else if (b.type === 'gallery' && b.items.length > 1) {
            const items = [...b.items];
            if (dir === -1) {
              const first = items.shift();
              if (first) items.push(first);
            } else {
              const last = items.pop();
              if (last) items.unshift(last);
            }
            props.onUpdateBlock(kind, ownerIdx, bIdx, { items } as Partial<ContentBlock>);
          }
        };

        const blockTypeLabel: Record<ContentBlock['type'], string> = {
          container: 'Contenitore / Box',
          caseStudy:
            b.type === 'caseStudy' && b.openMode === 'modal'
              ? 'Modale Caso Studio'
              : 'Caso Studio (Accordion)',
          code: 'Box Codice',
          heading: 'Titolo',
          text: 'Paragrafo',
          single: 'Immagine',
          pair: '2 Foto',
          grid: 'Griglia',
          gallery: b.type === 'gallery' && b.displayMode === 'carousel' ? 'Carosello' : 'Galleria',
          accordion: 'Fisarmonica / FAQ',
          tabs: 'Schede / Tabs',
          map: 'Mappa',
          form: 'Modulo Contatti',
          buttons: 'Pulsanti',
          video: 'Video',
          spacer: 'Divisore / Spazio',
          callout: 'Box Link',
        };

        const customContentSlot = (
          <div className="flex flex-col gap-2.5">
            {b.type === 'single' && (
              <>
                <ImageControl
                  label="Immagine"
                  value={b.imageUrl}
                  onChangeUrl={(url) =>
                    props.onUpdateBlock(kind, ownerIdx, bIdx, { imageUrl: url })
                  }
                  onOpenLibrary={() =>
                    props.onOpenMediaLibrary((url) =>
                      props.onUpdateBlock(kind, ownerIdx, bIdx, { imageUrl: url })
                    )
                  }
                  onNotify={props.onNotify}
                />
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Didascalia</label>
                  <input
                    type="text"
                    className={inputCls}
                    placeholder="Scrivi didascalia della foto..."
                    value={b.caption || ''}
                    onChange={(e) =>
                      props.onUpdateBlock(kind, ownerIdx, bIdx, { caption: e.target.value })
                    }
                  />
                </div>
                <PhotoSizeControls
                  width={b.width || '100%'}
                  align={b.align || 'left'}
                  aspect={b.aspect}
                  maxHeight={b.maxHeight}
                  imgFit={b.imgFit}
                  onChangeWidth={(val) => props.onUpdateBlock(kind, ownerIdx, bIdx, { width: val })}
                  onChangeAlign={(val) => props.onUpdateBlock(kind, ownerIdx, bIdx, { align: val })}
                  onChangeAspect={(val) =>
                    props.onUpdateBlock(kind, ownerIdx, bIdx, { aspect: val })
                  }
                  onChangeHeight={(val) =>
                    props.onUpdateBlock(kind, ownerIdx, bIdx, { maxHeight: val })
                  }
                  onChangeFit={(val) => props.onUpdateBlock(kind, ownerIdx, bIdx, { imgFit: val })}
                />
              </>
            )}

            {b.type === 'pair' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Proporzione Colonne</label>
                    <select
                      className={selectCls}
                      value={b.ratio || '1fr 1fr'}
                      onChange={(e) =>
                        props.onUpdateBlock(kind, ownerIdx, bIdx, { ratio: e.target.value })
                      }
                    >
                      <option value="1fr 1fr">50% / 50%</option>
                      <option value="2fr 1fr">66% / 33%</option>
                      <option value="1fr 2fr">33% / 66%</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Spazio tra Colonne</label>
                    <select
                      className={selectCls}
                      value={b.gap ?? ''}
                      onChange={(e) =>
                        props.onUpdateBlock(kind, ownerIdx, bIdx, {
                          gap: e.target.value || undefined,
                        })
                      }
                    >
                      <option value="">Predefinito ({data.theme.columnGap ?? 16}px)</option>
                      <option value="0px">0px (Unite)</option>
                      <option value="6px">6px (Minimo)</option>
                      <option value="12px">12px (Stretto)</option>
                      <option value="20px">20px (Medio)</option>
                      <option value="32px">32px (Ampio)</option>
                    </select>
                  </div>
                </div>
                {b.items.map((item, iIdx) => (
                  <div
                    key={iIdx}
                    className="flex flex-col gap-2 border-t border-neutral-200 pt-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-neutral-700">
                        {iIdx === 0 ? 'Colonna Sinistra' : 'Colonna Destra'}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={iIdx === 0}
                          title="Sposta a sinistra"
                          onClick={() => props.onMovePairItem(kind, ownerIdx, bIdx, iIdx, -1)}
                          className={`${btnCls} px-1 py-0.5`}
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={iIdx === b.items.length - 1}
                          title="Sposta a destra"
                          onClick={() => props.onMovePairItem(kind, ownerIdx, bIdx, iIdx, 1)}
                          className={`${btnCls} px-1 py-0.5`}
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <ImageControl
                      label="Immagine"
                      value={item.imageUrl}
                      maxDimension={1400}
                      onChangeUrl={(url) =>
                        props.onUpdatePairItem(kind, ownerIdx, bIdx, iIdx, { imageUrl: url })
                      }
                      onOpenLibrary={() =>
                        props.onOpenMediaLibrary((url) =>
                          props.onUpdatePairItem(kind, ownerIdx, bIdx, iIdx, { imageUrl: url })
                        )
                      }
                      onNotify={props.onNotify}
                    />
                    <input
                      type="text"
                      className={inputCls}
                      placeholder={`Didascalia foto ${iIdx + 1}...`}
                      value={item.caption || ''}
                      onChange={(e) =>
                        props.onUpdatePairItem(kind, ownerIdx, bIdx, iIdx, {
                          caption: e.target.value,
                        })
                      }
                    />
                    <PhotoSizeControls
                      width={item.width || '100%'}
                      align={item.align || 'left'}
                      aspect={item.aspect}
                      maxHeight={item.maxHeight}
                      imgFit={item.imgFit}
                      onChangeWidth={(val) =>
                        props.onUpdatePairItem(kind, ownerIdx, bIdx, iIdx, { width: val })
                      }
                      onChangeAlign={(val) =>
                        props.onUpdatePairItem(kind, ownerIdx, bIdx, iIdx, { align: val })
                      }
                      onChangeAspect={(val) =>
                        props.onUpdatePairItem(kind, ownerIdx, bIdx, iIdx, { aspect: val })
                      }
                      onChangeHeight={(val) =>
                        props.onUpdatePairItem(kind, ownerIdx, bIdx, iIdx, { maxHeight: val })
                      }
                      onChangeFit={(val) =>
                        props.onUpdatePairItem(kind, ownerIdx, bIdx, iIdx, { imgFit: val })
                      }
                    />
                  </div>
                ))}
              </>
            )}

            {b.type === 'grid' && (
              <>
                <div className="grid grid-cols-[1fr_115px] gap-2">
                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Struttura Colonne</label>
                    <select
                      className={selectCls}
                      value={b.cols || '1fr 1fr 1fr'}
                      onChange={(e) => props.onSetGridCols(kind, ownerIdx, bIdx, e.target.value)}
                    >
                      <option value="1fr 1fr">2 Colonne (50/50)</option>
                      <option value="2fr 1fr">2 Colonne (66/33)</option>
                      <option value="1fr 2fr">2 Colonne (33/66)</option>
                      <option value="1fr 1fr 1fr">3 Colonne</option>
                      <option value="1fr 1fr 1fr 1fr">4 Colonne</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Spazio Colonne</label>
                    <select
                      className={selectCls}
                      value={b.gap ?? ''}
                      onChange={(e) =>
                        props.onUpdateBlock(kind, ownerIdx, bIdx, { gap: e.target.value })
                      }
                    >
                      <option value="0px">0px (Unite)</option>
                      <option value="6px">6px</option>
                      <option value="12px">12px</option>
                      <option value="16px">16px</option>
                      <option value="1.5rem">24px</option>
                      <option value="2.5rem">40px</option>
                    </select>
                  </div>
                </div>
                {b.items.map((col, cIdx) => (
                  <div
                    key={cIdx}
                    className="flex flex-col gap-2 border-t border-neutral-200 pt-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-neutral-700">
                        Colonna {cIdx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={cIdx === 0}
                          title="Sposta colonna a sinistra"
                          onClick={() => props.onMoveGridItem(kind, ownerIdx, bIdx, cIdx, -1)}
                          className={`${btnCls} px-1 py-0.5`}
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={cIdx === b.items.length - 1}
                          title="Sposta colonna a destra"
                          onClick={() => props.onMoveGridItem(kind, ownerIdx, bIdx, cIdx, 1)}
                          className={`${btnCls} px-1 py-0.5`}
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <select
                          className="rounded border border-neutral-200 bg-white px-2 py-0.5 text-[11px]"
                          value={col.kind || 'image'}
                          onChange={(e) =>
                            props.onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, {
                              kind: e.target.value as 'image' | 'text',
                            })
                          }
                        >
                          <option value="image">Immagine</option>
                          <option value="text">Testo</option>
                        </select>
                      </div>
                    </div>

                    {col.kind === 'text' ? (
                      <>
                        <input
                          type="text"
                          className={inputCls}
                          placeholder="Titolo colonna"
                          value={col.heading || ''}
                          onChange={(e) =>
                            props.onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, {
                              heading: e.target.value,
                            })
                          }
                        />
                        <textarea
                          rows={3}
                          className={inputCls}
                          placeholder="Testo colonna..."
                          value={col.text || ''}
                          onChange={(e) =>
                            props.onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, {
                              text: e.target.value,
                            })
                          }
                        />
                        <ButtonsListEditor
                          title="Bottoni in Colonna"
                          buttons={col.buttons}
                          onChange={(buttons) =>
                            props.onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, { buttons })
                          }
                        />
                      </>
                    ) : (
                      <>
                        <ImageControl
                          label="Immagine"
                          value={col.imageUrl || ''}
                          maxDimension={1200}
                          onChangeUrl={(url) =>
                            props.onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, { imageUrl: url })
                          }
                          onOpenLibrary={() =>
                            props.onOpenMediaLibrary((url) =>
                              props.onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, { imageUrl: url })
                            )
                          }
                          onNotify={props.onNotify}
                        />
                        <input
                          type="text"
                          className={inputCls}
                          placeholder="Didascalia foto..."
                          value={col.caption || ''}
                          onChange={(e) =>
                            props.onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, {
                              caption: e.target.value,
                            })
                          }
                        />
                        <PhotoSizeControls
                          width={col.width || '100%'}
                          align={col.align || 'left'}
                          aspect={col.aspect}
                          maxHeight={col.maxHeight}
                          imgFit={col.imgFit}
                          onChangeWidth={(val) =>
                            props.onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, { width: val })
                          }
                          onChangeAlign={(val) =>
                            props.onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, { align: val })
                          }
                          onChangeAspect={(val) =>
                            props.onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, { aspect: val })
                          }
                          onChangeHeight={(val) =>
                            props.onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, { maxHeight: val })
                          }
                          onChangeFit={(val) =>
                            props.onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, { imgFit: val })
                          }
                        />
                      </>
                    )}
                  </div>
                ))}
              </>
            )}

            {b.type === 'buttons' && (
              <>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Allineamento Pulsanti</label>
                  <select
                    className={selectCls}
                    value={b.align || 'left'}
                    onChange={(e) =>
                      props.onUpdateBlock(kind, ownerIdx, bIdx, {
                        align: e.target.value as ExtendedAlignOption,
                      })
                    }
                  >
                    <option value="left">Sinistra</option>
                    <option value="center">Centro</option>
                    <option value="right">Destra</option>
                    <option value="justify">Giustificato (Tutta larghezza)</option>
                  </select>
                </div>

                {(b.items || []).map((btn, btnIdx) => (
                  <div
                    key={btn.id || btnIdx}
                    className="flex flex-col gap-2 rounded border border-neutral-200 bg-white p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-neutral-700">
                        Bottone {btnIdx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Sposta a sinistra"
                          disabled={btnIdx === 0}
                          onClick={() =>
                            props.onMoveButtonInBlock(kind, ownerIdx, bIdx, btnIdx, -1)
                          }
                          className={`${btnCls} px-1 py-0.5`}
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          title="Sposta a destra"
                          disabled={btnIdx === b.items.length - 1}
                          onClick={() =>
                            props.onMoveButtonInBlock(kind, ownerIdx, bIdx, btnIdx, 1)
                          }
                          className={`${btnCls} px-1 py-0.5`}
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            props.onRemoveButtonFromBlock(kind, ownerIdx, bIdx, btnIdx)
                          }
                          className={`${btnDangerCls} px-1 py-0.5`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      className={inputCls}
                      placeholder="Testo bottone"
                      value={btn.label || ''}
                      onChange={(e) =>
                        props.onUpdateButtonItem(kind, ownerIdx, bIdx, btnIdx, {
                          label: e.target.value,
                        })
                      }
                    />
                    <input
                      type="text"
                      className={inputCls}
                      placeholder="https://..., mailto:..., oppure #info"
                      value={btn.url || ''}
                      onChange={(e) =>
                        props.onUpdateButtonItem(kind, ownerIdx, bIdx, btnIdx, {
                          url: e.target.value,
                        })
                      }
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        className={selectCls}
                        value={btn.variant || 'accent'}
                        onChange={(e) =>
                          props.onUpdateButtonItem(kind, ownerIdx, bIdx, btnIdx, {
                            variant: e.target.value as ButtonVariant,
                          })
                        }
                      >
                        <option value="accent">Colore Accento</option>
                        <option value="solid">Pieno (Testo)</option>
                        <option value="outline">Contorno</option>
                        <option value="ghost">Testo / Link</option>
                      </select>
                      <select
                        className={selectCls}
                        value={btn.size || 'md'}
                        onChange={(e) =>
                          props.onUpdateButtonItem(kind, ownerIdx, bIdx, btnIdx, {
                            size: e.target.value as ButtonSize,
                          })
                        }
                      >
                        <option value="sm">Piccolo</option>
                        <option value="md">Medio</option>
                        <option value="lg">Grande</option>
                      </select>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[10.5px] text-neutral-500">Simbolo:</span>
                      {['', '→', '↗', '↓', '✦', '✉', '•'].map((sym) => (
                        <button
                          key={sym || 'none'}
                          type="button"
                          onClick={() =>
                            props.onUpdateButtonItem(kind, ownerIdx, bIdx, btnIdx, { symbol: sym })
                          }
                          className={`rounded border px-1.5 py-0.5 text-[11px] ${
                            (btn.symbol || '') === sym
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
                          }`}
                        >
                          {sym || 'No'}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex flex-col gap-1">
                        <label className={labelCls}>Raggio Bordo (px)</label>
                        <div className="flex items-center gap-1">
                          {[0, 4, 15, 50].map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() =>
                                props.onUpdateButtonItem(kind, ownerIdx, bIdx, btnIdx, {
                                  borderRadius: r,
                                })
                              }
                              className={`flex-1 rounded border py-0.5 text-[10px] ${
                                (btn.borderRadius ?? 4) === r
                                  ? 'border-blue-600 bg-blue-50 font-semibold text-blue-700'
                                  : 'border-neutral-200 bg-white text-neutral-600'
                              }`}
                            >
                              {r === 50 ? 'Pill' : r}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className={labelCls}>Colore Custom</label>
                        <div className="flex items-center gap-1">
                          <input
                            type="color"
                            value={btn.customBg || '#111111'}
                            onChange={(e) =>
                              props.onUpdateButtonItem(kind, ownerIdx, bIdx, btnIdx, {
                                customBg: e.target.value,
                                customColor: '#ffffff',
                              })
                            }
                            className="h-6 w-7 cursor-pointer rounded border border-neutral-200 bg-white p-0.5"
                          />
                          {btn.customBg && (
                            <button
                              type="button"
                              onClick={() =>
                                props.onUpdateButtonItem(kind, ownerIdx, bIdx, btnIdx, {
                                  customBg: '',
                                  customColor: '',
                                })
                              }
                              className="text-[10px] text-neutral-500 underline"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    <label className="flex items-center gap-2 text-[11.5px] text-neutral-600">
                      <input
                        type="checkbox"
                        checked={btn.newTab !== false}
                        onChange={(e) =>
                          props.onUpdateButtonItem(kind, ownerIdx, bIdx, btnIdx, {
                            newTab: e.target.checked,
                          })
                        }
                      />
                      <span>Apri link esterno in nuova scheda</span>
                    </label>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => props.onAddButtonToBlock(kind, ownerIdx, bIdx)}
                  className={btnCls}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Aggiungi Bottone</span>
                </button>
              </>
            )}

            {b.type === 'video' && (
              <>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>URL Video (YouTube, Vimeo o MP4)</label>
                  <input
                    type="text"
                    className={inputCls}
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={b.videoUrl || ''}
                    onChange={(e) =>
                      props.onUpdateBlock(kind, ownerIdx, bIdx, { videoUrl: e.target.value })
                    }
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Didascalia Video</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={b.caption || ''}
                    onChange={(e) =>
                      props.onUpdateBlock(kind, ownerIdx, bIdx, { caption: e.target.value })
                    }
                  />
                </div>
                <div className="flex flex-wrap gap-3 text-[11px] text-neutral-700">
                  <label className="inline-flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={Boolean(b.autoplay)}
                      onChange={(e) =>
                        props.onUpdateBlock(kind, ownerIdx, bIdx, { autoplay: e.target.checked })
                      }
                    />
                    <span>Autoplay</span>
                  </label>
                  <label className="inline-flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={Boolean(b.muted)}
                      onChange={(e) =>
                        props.onUpdateBlock(kind, ownerIdx, bIdx, { muted: e.target.checked })
                      }
                    />
                    <span>Muto</span>
                  </label>
                  <label className="inline-flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={Boolean(b.loop)}
                      onChange={(e) =>
                        props.onUpdateBlock(kind, ownerIdx, bIdx, { loop: e.target.checked })
                      }
                    />
                    <span>Loop</span>
                  </label>
                </div>
              </>
            )}

            {b.type === 'spacer' && (() => {
              const currentStyle: DividerStyle =
                b.lineStyle || (b.showLine ? 'solid' : 'none');
              return (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Stile Separatore</label>
                      <select
                        className={selectCls}
                        value={currentStyle}
                        onChange={(e) => {
                          const nextStyle = e.target.value as DividerStyle;
                          props.onUpdateBlock(kind, ownerIdx, bIdx, {
                            lineStyle: nextStyle,
                            showLine: nextStyle !== 'none',
                            symbol:
                              nextStyle === 'symbol' && !b.symbol ? '✦' : b.symbol || '',
                          });
                        }}
                      >
                        <option value="none">Solo spazio</option>
                        <option value="solid">Linea continua</option>
                        <option value="dashed">Linea tratteggiata</option>
                        <option value="dotted">Linea punteggiata</option>
                        <option value="double">Doppia linea</option>
                        <option value="short">Filetto corto</option>
                        <option value="symbol">Simbolo / Ornamento</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Altezza (px)</label>
                      <input
                        type="number"
                        className={inputCls}
                        value={b.height || 32}
                        onChange={(e) =>
                          props.onUpdateBlock(kind, ownerIdx, bIdx, {
                            height: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Allineamento</label>
                      <select
                        className={selectCls}
                        value={b.align || 'center'}
                        onChange={(e) =>
                          props.onUpdateBlock(kind, ownerIdx, bIdx, {
                            align: e.target.value as AlignOption,
                          })
                        }
                      >
                        <option value="left">Sinistra</option>
                        <option value="center">Centro</option>
                        <option value="right">Destra</option>
                      </select>
                    </div>
                    <label className="mt-4 flex items-center gap-2 text-xs text-neutral-700">
                      <input
                        type="checkbox"
                        checked={Boolean(b.useAccentColor)}
                        onChange={(e) =>
                          props.onUpdateBlock(kind, ownerIdx, bIdx, {
                            useAccentColor: e.target.checked,
                          })
                        }
                      />
                      <span>Colore accento</span>
                    </label>
                  </div>

                  {currentStyle === 'symbol' && (
                    <div className="flex flex-col gap-2 border-t border-neutral-200 pt-2">
                      <div className="flex flex-col gap-1">
                        <label className={labelCls}>Scegli Simbolo</label>
                        <div className="flex flex-wrap gap-1">
                          {EDITORIAL_SYMBOLS.map((sym) => (
                            <button
                              key={sym}
                              type="button"
                              onClick={() =>
                                props.onUpdateBlock(kind, ownerIdx, bIdx, { symbol: sym })
                              }
                              className={`rounded border px-2 py-1 text-xs transition-colors ${
                                (b.symbol || '✦') === sym
                                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                                  : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400'
                              }`}
                            >
                              {sym}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex flex-col gap-1">
                          <label className={labelCls}>Simbolo personalizzato</label>
                          <input
                            type="text"
                            className={inputCls}
                            value={b.symbol || ''}
                            onChange={(e) =>
                              props.onUpdateBlock(kind, ownerIdx, bIdx, { symbol: e.target.value })
                            }
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className={labelCls}>Etichetta (opz.)</label>
                          <input
                            type="text"
                            className={inputCls}
                            placeholder="es. Capitolo 02"
                            value={b.label || ''}
                            onChange={(e) =>
                              props.onUpdateBlock(kind, ownerIdx, bIdx, { label: e.target.value })
                            }
                          />
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-neutral-700">
                        <input
                          type="checkbox"
                          checked={b.showLine !== false}
                          onChange={(e) =>
                            props.onUpdateBlock(kind, ownerIdx, bIdx, {
                              showLine: e.target.checked,
                            })
                          }
                        />
                        <span>Mostra filetti laterali</span>
                      </label>
                    </div>
                  )}
                </>
              );
            })()}

            {b.type === 'callout' && (
              <>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Titolo Box</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={b.title || ''}
                    onChange={(e) =>
                      props.onUpdateBlock(kind, ownerIdx, bIdx, { title: e.target.value })
                    }
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Sottotitolo</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={b.subtitle || ''}
                    onChange={(e) =>
                      props.onUpdateBlock(kind, ownerIdx, bIdx, { subtitle: e.target.value })
                    }
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Testo Pulsante &amp; URL</label>
                  <input
                    type="text"
                    className={inputCls}
                    placeholder="Testo pulsante"
                    value={b.linkText || ''}
                    onChange={(e) =>
                      props.onUpdateBlock(kind, ownerIdx, bIdx, { linkText: e.target.value })
                    }
                  />
                  <input
                    type="text"
                    className={inputCls}
                    placeholder="https://... oppure #pagina"
                    value={b.linkUrl || ''}
                    onChange={(e) =>
                      props.onUpdateBlock(kind, ownerIdx, bIdx, { linkUrl: e.target.value })
                    }
                  />
                </div>
              </>
            )}

          </div>
        );

        return (
          <div
            key={bIdx}
            id={`cms-block-card-${bIdx}`}
            className={`flex flex-col gap-2.5 rounded-md border p-3 ${
              isHighlighted
                ? 'border-blue-600 bg-blue-50/60'
                : 'border-neutral-200 bg-neutral-50'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="truncate text-xs font-semibold text-neutral-800">
                #{bIdx + 1} {blockTypeLabel[b.type]}
              </span>
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  title="Sposta a sinistra"
                  disabled={hasAlign && curAlign === 'left'}
                  onClick={() => handleHorizontalShift(-1)}
                  className={`${btnCls} px-1 py-1`}
                >
                  <ArrowLeft className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Sposta a destra"
                  disabled={hasAlign && curAlign === 'right'}
                  onClick={() => handleHorizontalShift(1)}
                  className={`${btnCls} px-1 py-1`}
                >
                  <ArrowRight className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Sposta su"
                  disabled={bIdx === 0}
                  onClick={() => props.onMoveBlock(kind, ownerIdx, bIdx, -1)}
                  className={`${btnCls} px-1 py-1`}
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Sposta giù"
                  disabled={bIdx === blocks.length - 1}
                  onClick={() => props.onMoveBlock(kind, ownerIdx, bIdx, 1)}
                  className={`${btnCls} px-1 py-1`}
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Duplica"
                  onClick={() => props.onDuplicateBlock(kind, ownerIdx, bIdx)}
                  className={`${btnCls} px-1 py-1`}
                >
                  <Copy className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Elimina"
                  onClick={() => props.onRemoveBlock(kind, ownerIdx, bIdx)}
                  className={`${btnDangerCls} px-1 py-1`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>

            <BlockInspectorTabs
              block={b}
              theme={data.theme}
              onUpdateBlock={(patch) => props.onUpdateBlock(kind, ownerIdx, bIdx, patch)}
              onOpenMediaLibrary={props.onOpenMediaLibrary}
              onNotify={props.onNotify}
              contentSlot={customContentSlot}
            />

            {(b.type === 'grid' || b.type === 'callout' || b.type === 'text' || b.type === 'single') && (
              <button
                type="button"
                onClick={() => {
                  const converted = convertBlockToContainer(b);
                  props.onUpdateBlock(kind, ownerIdx, bIdx, converted);
                  props.onNotify('Convertito in Contenitore: ora puoi aggiungere più elementi nello stesso box');
                }}
                className="w-full rounded border border-dashed border-blue-300 bg-blue-50/50 px-2.5 py-1.5 text-[11px] font-medium text-blue-700 transition-colors hover:bg-blue-50"
              >
                Converti in Contenitore (aggiungi più elementi nel box)
              </button>
            )}
          </div>
        );
      })}
    </div>
  );

  const renderAddBlockButtons = (kind: BlockOwnerKind, ownerIdx: number) => (
    <div className="flex flex-col gap-2.5 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-3">
      <div>
        <span className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-wide text-blue-700">
          Contenitori / Box (più elementi nello stesso box)
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['container1', '+ Contenitore / Box'],
              ['container2', '+ Box 2 Colonne'],
              ['container3', '+ Box 3 Colonne'],
              ['caseStudy', '+ Caso Studio (Accordion / Modale)'],
              ['code', '+ Box Codice'],
            ] as Array<[NewBlockPreset, string]>
          ).map(([preset, text]) => (
            <button
              key={preset}
              type="button"
              onClick={() => props.onAddBlock(kind, ownerIdx, preset)}
              className="inline-flex items-center justify-center gap-1 rounded border border-blue-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-600 hover:text-white"
            >
              {text}
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-wide text-neutral-600">
          Widget Base
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['heading', '+ Titolo H1–H6'],
              ['text', '+ Paragrafo + Bottoni'],
              ['single', '+ Immagine'],
              ['video', '+ Video'],
              ['buttons', '+ Pulsante'],
              ['spacer', '+ Divisore / Spazio'],
              ['symbol', '+ Simbolo ✦'],
              ['gallery', '+ Galleria'],
              ['carousel', '+ Carosello'],
              ['accordion', '+ Fisarmonica'],
              ['tabs', '+ Schede / Tabs'],
              ['map', '+ Mappa'],
              ['form', '+ Modulo Contatti'],
            ] as Array<[NewBlockPreset, string]>
          ).map(([preset, text]) => (
            <button
              key={preset}
              type="button"
              onClick={() => props.onAddBlock(kind, ownerIdx, preset)}
              className={btnCls}
            >
              {text}
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-wide text-neutral-500">
          Griglie Rapide
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['pair', '+ 2 Foto'],
              ['grid3', '+ 3 Colonne'],
              ['grid4', '+ 4 Colonne'],
              ['textImage', '+ Testo + Foto'],
              ['callout', '+ Box Link'],
            ] as Array<[NewBlockPreset, string]>
          ).map(([preset, text]) => (
            <button
              key={preset}
              type="button"
              onClick={() => props.onAddBlock(kind, ownerIdx, preset)}
              className={btnCls}
            >
              {text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const stats = getPortfolioStats(data);
  const fsSupported = canUseFileSystemAccess();
  const isEditingHome = editingPageKind === 'home' || data.customPages.length === 0;
  const safePgIdx = Math.max(0, Math.min(editingPageIndex, Math.max(0, data.customPages.length - 1)));
  const activeCustomPage = data.customPages[safePgIdx];

  return (
    <>
      {/* TOP ELEMENTOR WORKSPACE BAR */}
      <div
        role="toolbar"
        aria-label="Barra strumenti Visual Builder"
        className="fixed left-0 right-0 top-0 z-[950] flex h-11 items-center justify-between gap-3 border-b border-neutral-800 bg-neutral-950 px-4 text-xs text-white lg:right-[405px]"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            disabled={!canUndo}
            onClick={props.onUndo}
            title="Annulla (Ctrl+Z)"
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white disabled:opacity-35 whitespace-nowrap"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Annulla</span>
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={props.onRedo}
            title="Ripeti (Ctrl+Shift+Z)"
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white disabled:opacity-35 whitespace-nowrap"
          >
            <Redo2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Ripeti</span>
          </button>
          <span className="mx-1 h-4 w-px bg-neutral-700" />
          <span className="truncate text-[11.5px] text-neutral-400">{editingLabel}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {(
            [
              ['desktop', 'Desktop', Monitor],
              ['tablet', 'Tablet', Tablet],
              ['mobile', 'Mobile', Smartphone],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => props.onChangeViewport(id)}
              title={`Anteprima ${label}`}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11.5px] transition-colors whitespace-nowrap ${
                viewport === id
                  ? 'bg-blue-600 text-white'
                  : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{label}</span>
            </button>
          ))}

          <span className="mx-1 h-4 w-px bg-neutral-700" />

          <button
            type="button"
            onClick={props.onTogglePreview}
            title="Nascondi griglie e controlla il risultato pubblico"
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11.5px] transition-colors whitespace-nowrap ${
              previewMode
                ? 'bg-blue-600 text-white'
                : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
            }`}
          >
            {previewMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>Anteprima</span>
          </button>
        </div>
      </div>

      {/* RIGHT VISUAL INSPECTOR DRAWER */}
      <aside
        aria-label="Visual Builder Inspector"
        className="fixed right-0 top-0 z-[1000] flex h-screen w-[405px] max-w-full flex-col border-l border-neutral-200 bg-white text-neutral-900 shadow-[-8px_0_30px_rgba(0,0,0,0.08)]"
      >
        {/* Header */}
        <div className="flex h-11 items-center justify-between border-b border-neutral-800 bg-neutral-950 px-4 text-white">
          <div className="flex items-center gap-2 text-[13px] font-semibold">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-blue-600 text-[11px] font-bold">
              E
            </span>
            <span>Visual Builder</span>
          </div>
          <button
            type="button"
            onClick={props.onClose}
            aria-label="Chiudi Visual Builder"
            className="inline-flex h-7 w-7 items-center justify-center rounded text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 5 Clean Tabs (No Progetti tab) */}
        <div className="grid grid-cols-5 border-b border-neutral-200 bg-neutral-50">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => props.onChangeTab(tab.id)}
              className={`border-b-2 py-2.5 text-center text-[11px] font-semibold transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-blue-600 bg-white text-blue-600'
                  : 'border-transparent text-neutral-500 hover:text-neutral-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Scrollable Body */}
        <div className="cms-scroll flex flex-1 flex-col gap-4 overflow-y-auto p-4">
          {/* TAB 1: PAGINE (Include Home + tutte le pagine personalizzate) */}
          {activeTab === 'pages' && (
            <>
              <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tabular-nums">
                    Pagine del Sito ({data.customPages.length + 1})
                  </span>
                  <div className="flex items-center gap-1">
                    {!isEditingHome && activeCustomPage && (
                      <>
                        <button
                          type="button"
                          disabled={safePgIdx === 0}
                          onClick={() => props.onMovePage(safePgIdx, -1)}
                          title="Sposta su"
                          className={`${btnCls} px-1.5 py-1`}
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={safePgIdx === data.customPages.length - 1}
                          onClick={() => props.onMovePage(safePgIdx, 1)}
                          title="Sposta giù"
                          className={`${btnCls} px-1.5 py-1`}
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={props.onAddNewPage}
                      className={`${btnPrimaryCls} px-2 py-1`}
                    >
                      <Plus className="h-3 w-3" />
                      <span>Nuova</span>
                    </button>
                    {!isEditingHome && activeCustomPage && (
                      <button
                        type="button"
                        onClick={() => props.onDeletePage(safePgIdx)}
                        title="Elimina pagina"
                        className={`${btnDangerCls} px-1.5 py-1`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Page selector with Home always at top */}
                <select
                  className={selectCls}
                  value={isEditingHome ? 'home' : `page-${safePgIdx}`}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === 'home') props.onSelectHomeInPages();
                    else props.onSelectPage(Number(v.replace('page-', '')));
                  }}
                >
                  <option value="home">🏠 Home (Pagina Principale)</option>
                  {data.customPages.map((p, i) => (
                    <option key={p.id} value={`page-${i}`}>
                      {i + 1}. {p.title}
                      {p.status === 'draft' ? ' [Bozza]' : ''}
                    </option>
                  ))}
                </select>

                {!isEditingHome && activeCustomPage && (
                  <div className="flex items-center justify-between gap-2">
                    <select
                      className="rounded border border-neutral-200 bg-white px-2 py-1 text-[11px]"
                      value={activeCustomPage.status || 'published'}
                      onChange={(e) =>
                        props.onUpdatePageField(safePgIdx, {
                          status: e.target.value as PublishStatus,
                        })
                      }
                    >
                      <option value="published">Pubblicata</option>
                      <option value="draft">Bozza (nascosta)</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => props.onCopyHash(activeCustomPage.id)}
                      className={`${btnCls} px-2 py-1 text-[11px]`}
                    >
                      Copia #{activeCustomPage.id}
                    </button>
                  </div>
                )}
              </div>

              {/* HOME PAGE EDITOR INSIDE PAGINE */}
              {isEditingHome ? (
                <>
                  <div className="flex flex-col gap-2.5 rounded-md border border-blue-200 bg-blue-50/50 p-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
                      <HomeIcon className="h-3.5 w-3.5 text-blue-600" />
                      <span>Intestazione Home Page</span>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Impaginazione Copertina Home</label>
                      <select
                        className={selectCls}
                        value={data.theme.homeLayout}
                        onChange={(e) =>
                          props.onUpdateTheme({ homeLayout: e.target.value as HomeLayoutPreset })
                        }
                      >
                        <option value="wireframe">2 Colonne: Foto + Testo</option>
                        <option value="left">Solo Testo Sinistra</option>
                        <option value="center">Centrata (Manifesto)</option>
                        <option value="split">Due Colonne Testuali</option>
                        <option value="blocks-only">Solo Sezioni Libere (nascondi copertina)</option>
                      </select>
                    </div>

                    {data.theme.homeLayout !== 'blocks-only' && (
                      <>
                        {data.theme.homeLayout === 'wireframe' && (
                          <div className="flex flex-col gap-2.5 border-t border-blue-200/80 pt-2.5">
                            <ImageControl
                              label="Foto Copertina Home"
                              value={data.home.heroImageUrl}
                              maxDimension={1600}
                              onChangeUrl={(url) => props.onUpdateHome({ heroImageUrl: url })}
                              onOpenLibrary={() =>
                                props.onOpenMediaLibrary((url) =>
                                  props.onUpdateHome({ heroImageUrl: url })
                                )
                              }
                              onNotify={props.onNotify}
                            />
                            <div className="flex flex-col gap-1">
                              <label className={labelCls}>Didascalia Foto Copertina</label>
                              <input
                                type="text"
                                className={inputCls}
                                placeholder="Didascalia opzionale sotto la foto..."
                                value={data.home.heroCaption || ''}
                                onChange={(e) =>
                                  props.onUpdateHome({ heroCaption: e.target.value })
                                }
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="flex flex-col gap-1">
                                <label className={labelCls}>Posizione Foto</label>
                                <select
                                  className={selectCls}
                                  value={data.home.heroSide || 'left'}
                                  onChange={(e) =>
                                    props.onUpdateHome({
                                      heroSide: e.target.value as HorizontalSide,
                                    })
                                  }
                                >
                                  <option value="left">← Sinistra</option>
                                  <option value="right">→ Destra</option>
                                </select>
                              </div>
                              <div className="flex flex-col gap-1">
                                <label className={labelCls}>Spazio Foto/Testo (px)</label>
                                <input
                                  type="number"
                                  className={inputCls}
                                  min={0}
                                  max={96}
                                  value={data.home.heroGap ?? 32}
                                  onChange={(e) =>
                                    props.onUpdateHome({ heroGap: Number(e.target.value) || 0 })
                                  }
                                />
                              </div>
                            </div>
                            <PhotoSizeControls
                              width={data.home.heroWidth || '100%'}
                              aspect={data.home.heroAspect || 'auto'}
                              maxHeight={data.home.heroMaxHeight}
                              imgFit={data.home.heroFit || 'cover'}
                              showAlign={false}
                              onChangeWidth={(val) => props.onUpdateHome({ heroWidth: val })}
                              onChangeAspect={(val) => props.onUpdateHome({ heroAspect: val })}
                              onChangeHeight={(val) => props.onUpdateHome({ heroMaxHeight: val })}
                              onChangeFit={(val) => props.onUpdateHome({ heroFit: val })}
                            />
                          </div>
                        )}

                        <div className="flex flex-col gap-1">
                          <label className={labelCls}>Occhiello</label>
                          <input
                            type="text"
                            className={inputCls}
                            value={data.home.eyebrow}
                            onChange={(e) => props.onUpdateHome({ eyebrow: e.target.value })}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className={labelCls}>Titolo Home</label>
                          <textarea
                            rows={2}
                            className={inputCls}
                            value={data.home.headline}
                            onChange={(e) => props.onUpdateHome({ headline: e.target.value })}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className={labelCls}>Introduzione Home</label>
                          <textarea
                            rows={3}
                            className={inputCls}
                            value={data.home.intro}
                            onChange={(e) => props.onUpdateHome({ intro: e.target.value })}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <label className={labelCls}>Pulsante 1 (vuoto=nascondi)</label>
                            <input
                              type="text"
                              className={inputCls}
                              placeholder="es. Fotografia →"
                              value={data.home.ctaText || ''}
                              onChange={(e) => props.onUpdateHome({ ctaText: e.target.value })}
                            />
                            <input
                              type="text"
                              className={inputCls}
                              placeholder="#slug-pagina o URL"
                              value={data.home.ctaUrl || ''}
                              onChange={(e) => props.onUpdateHome({ ctaUrl: e.target.value })}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className={labelCls}>Pulsante 2 (vuoto=nascondi)</label>
                            <input
                              type="text"
                              className={inputCls}
                              placeholder="Chi sono & CV"
                              value={data.home.secondaryCtaText ?? 'Chi sono & CV'}
                              onChange={(e) =>
                                props.onUpdateHome({ secondaryCtaText: e.target.value })
                              }
                            />
                            <input
                              type="text"
                              className={inputCls}
                              placeholder="#info o URL"
                              value={data.home.secondaryCtaUrl ?? '#info'}
                              onChange={(e) =>
                                props.onUpdateHome({ secondaryCtaUrl: e.target.value })
                              }
                            />
                          </div>
                        </div>

                        <div className="flex flex-col gap-2 border-t border-blue-200/80 pt-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-neutral-700">
                              Bottoni Aggiuntivi ({(data.home.extraButtons || []).length})
                            </span>
                            <button
                              type="button"
                              onClick={props.onAddHomeExtraButton}
                              className={`${btnCls} px-2 py-1 text-[11px]`}
                            >
                              + Bottone
                            </button>
                          </div>
                          {(data.home.extraButtons || []).map((btn, idx) => (
                            <div
                              key={btn.id || idx}
                              className="flex flex-col gap-1.5 rounded border border-neutral-200 bg-white p-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-medium text-neutral-600">
                                  Bottone {idx + 1}
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    title="Sposta a sinistra"
                                    onClick={() => props.onMoveHomeExtraButton(idx, -1)}
                                    className={`${btnCls} px-1 py-0.5`}
                                  >
                                    <ArrowLeft className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === (data.home.extraButtons || []).length - 1}
                                    title="Sposta a destra"
                                    onClick={() => props.onMoveHomeExtraButton(idx, 1)}
                                    className={`${btnCls} px-1 py-0.5`}
                                  >
                                    <ArrowRight className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => props.onRemoveHomeExtraButton(idx)}
                                    className={`${btnDangerCls} px-1 py-0.5`}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                              <input
                                type="text"
                                className={inputCls}
                                placeholder="Etichetta"
                                value={btn.label}
                                onChange={(e) =>
                                  props.onUpdateHomeExtraButton(idx, { label: e.target.value })
                                }
                              />
                              <input
                                type="text"
                                className={inputCls}
                                placeholder="https://..., mailto:..., #info"
                                value={btn.url}
                                onChange={(e) =>
                                  props.onUpdateHomeExtraButton(idx, { url: e.target.value })
                                }
                              />
                              <div className="grid grid-cols-2 gap-1.5">
                                <select
                                  className={selectCls}
                                  value={btn.variant || 'outline'}
                                  onChange={(e) =>
                                    props.onUpdateHomeExtraButton(idx, {
                                      variant: e.target.value as ButtonVariant,
                                    })
                                  }
                                >
                                  <option value="accent">Colore Accento</option>
                                  <option value="solid">Pieno</option>
                                  <option value="outline">Contorno</option>
                                  <option value="ghost">Testo</option>
                                </select>
                                <input
                                  type="text"
                                  className={inputCls}
                                  placeholder="Simbolo (es. ↗)"
                                  value={btn.symbol || ''}
                                  onChange={(e) =>
                                    props.onUpdateHomeExtraButton(idx, { symbol: e.target.value })
                                  }
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  <hr className="border-neutral-200" />
                  <div className="text-xs font-bold text-neutral-900">
                    Sezioni della Home ({(data.home.blocks || []).length})
                  </div>
                  {renderBlocksInspector('home', 0, data.home.blocks || [])}
                  {renderAddBlockButtons('home', 0)}
                </>
              ) : (
                activeCustomPage && (
                  <>
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Titolo Pagina</label>
                      <input
                        type="text"
                        className={inputCls}
                        value={activeCustomPage.title}
                        onChange={(e) =>
                          props.onUpdatePageField(safePgIdx, { title: e.target.value })
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Slug URL (#ancora)</label>
                      <input
                        type="text"
                        className={inputCls}
                        value={activeCustomPage.id}
                        onChange={(e) => props.onUpdatePageSlug(safePgIdx, e.target.value)}
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Sottotitolo</label>
                      <input
                        type="text"
                        className={inputCls}
                        value={activeCustomPage.meta}
                        onChange={(e) =>
                          props.onUpdatePageField(safePgIdx, { meta: e.target.value })
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Testo Introduttivo</label>
                      <textarea
                        rows={3}
                        className={inputCls}
                        value={activeCustomPage.description}
                        onChange={(e) =>
                          props.onUpdatePageField(safePgIdx, { description: e.target.value })
                        }
                      />
                    </div>

                    <hr className="border-neutral-200" />
                    <div className="text-xs font-bold text-neutral-900">
                      Sezioni della Pagina ({activeCustomPage.blocks.length})
                    </div>
                    {renderBlocksInspector('page', safePgIdx, activeCustomPage.blocks)}
                    {renderAddBlockButtons('page', safePgIdx)}
                  </>
                )
              )}
            </>
          )}

          {/* TAB 2: MENU WORDPRESS-STYLE */}
          {activeTab === 'menu' && (
            <>
              <div className="flex flex-col gap-2.5 rounded-md border border-blue-200 bg-blue-50/70 p-3.5">
                <div className="text-xs font-semibold text-neutral-900">
                  Gestione Menu (stile WordPress)
                </div>
                <p className="text-[11.5px] leading-relaxed text-neutral-600">
                  Rinomina, riordina, nascondi o aggiungi voci alla barra di navigazione superiore.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => props.onAddMenuItem('page')}
                    className={btnPrimaryCls}
                  >
                    + Pagina
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onAddMenuItem('url')}
                    className={btnCls}
                  >
                    + Link Esterno
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onAddMenuItem('info')}
                    className={btnCls}
                  >
                    + Chi sono
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onAddMenuItem('home')}
                    className={btnCls}
                  >
                    + Home
                  </button>
                </div>
              </div>

              {data.menu.map((item, idx) => (
                <div
                  key={item.id}
                  className={`flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3 ${
                    !item.visible ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-neutral-800">
                      {idx + 1}. {item.label || 'Voce Menu'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title={item.visible ? 'Nascondi voce' : 'Mostra voce'}
                        onClick={() =>
                          props.onUpdateMenuItem(idx, { visible: !item.visible })
                        }
                        className={`${btnCls} px-1.5 py-1`}
                      >
                        {item.visible ? (
                          <Eye className="h-3 w-3" />
                        ) : (
                          <EyeOff className="h-3 w-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        title="Sposta prima (sinistra)"
                        onClick={() => props.onMoveMenuItem(idx, -1)}
                        className={`${btnCls} px-1.5 py-1`}
                      >
                        <ArrowLeft className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === data.menu.length - 1}
                        title="Sposta dopo (destra)"
                        onClick={() => props.onMoveMenuItem(idx, 1)}
                        className={`${btnCls} px-1.5 py-1`}
                      >
                        <ArrowRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onRemoveMenuItem(idx)}
                        className={`${btnDangerCls} px-1.5 py-1`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Etichetta</label>
                      <input
                        type="text"
                        className={inputCls}
                        value={item.label}
                        onChange={(e) => props.onUpdateMenuItem(idx, { label: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Tipo Link</label>
                      <select
                        className={selectCls}
                        value={item.type}
                        onChange={(e) =>
                          props.onChangeMenuItemType(idx, e.target.value as MenuItemType)
                        }
                      >
                        <option value="home">Home Page</option>
                        <option value="info">Chi sono &amp; CV</option>
                        <option value="page">Pagina</option>
                        <option value="url">Link Esterno</option>
                      </select>
                    </div>
                  </div>

                  {item.type === 'page' && (
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Pagina di destinazione</label>
                      <select
                        className={selectCls}
                        value={item.target}
                        onChange={(e) => props.onUpdateMenuItem(idx, { target: e.target.value })}
                      >
                        {data.customPages.length === 0 ? (
                          <option value="">Nessuna pagina creata</option>
                        ) : (
                          data.customPages.map((pg) => (
                            <option key={pg.id} value={pg.id}>
                              {pg.title}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  )}

                  {item.type === 'url' && (
                    <>
                      <div className="flex flex-col gap-1">
                        <label className={labelCls}>URL Esterno</label>
                        <input
                          type="text"
                          className={inputCls}
                          placeholder="https://..."
                          value={item.target}
                          onChange={(e) => props.onUpdateMenuItem(idx, { target: e.target.value })}
                        />
                      </div>
                      <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-700">
                        <input
                          type="checkbox"
                          checked={item.newTab}
                          onChange={(e) =>
                            props.onUpdateMenuItem(idx, { newTab: e.target.checked })
                          }
                        />
                        <span>Apri in una nuova scheda</span>
                      </label>
                    </>
                  )}
                </div>
              ))}
            </>
          )}

          {/* TAB 3: BIO, CV & FOOTER */}
          {activeTab === 'bio' && (
            <>
              <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                <div className="text-xs font-semibold">Foto Ritratto / Studio (Chi sono)</div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    className={selectCls}
                    value={data.bio.showPortrait !== false ? 'true' : 'false'}
                    onChange={(e) => props.onUpdateBio({ showPortrait: e.target.value === 'true' })}
                  >
                    <option value="true">Mostra Foto</option>
                    <option value="false">Nascondi Foto</option>
                  </select>
                  <select
                    className={selectCls}
                    value={data.bio.portraitSide || 'right'}
                    onChange={(e) =>
                      props.onUpdateBio({ portraitSide: e.target.value as HorizontalSide })
                    }
                  >
                    <option value="right">→ Foto a Destra</option>
                    <option value="left">← Foto a Sinistra</option>
                  </select>
                </div>
                <ImageControl
                  label="Immagine"
                  value={data.bio.portraitUrl}
                  maxDimension={1200}
                  onChangeUrl={(url) =>
                    props.onUpdateBio({ portraitUrl: url, showPortrait: true })
                  }
                  onOpenLibrary={() =>
                    props.onOpenMediaLibrary((url) =>
                      props.onUpdateBio({ portraitUrl: url, showPortrait: true })
                    )
                  }
                  onNotify={props.onNotify}
                />
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Didascalia Foto</label>
                  <input
                    type="text"
                    className={inputCls}
                    placeholder="Didascalia opzionale..."
                    value={data.bio.portraitCaption || ''}
                    onChange={(e) => props.onUpdateBio({ portraitCaption: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Larghezza Foto (px)</label>
                    <input
                      type="number"
                      className={inputCls}
                      min={120}
                      max={420}
                      value={parseInt(data.bio.portraitWidth || '240', 10) || 240}
                      onChange={(e) =>
                        props.onUpdateBio({
                          portraitWidth: `${Math.max(120, Math.min(420, Number(e.target.value) || 240))}px`,
                        })
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Altezza Max (px)</label>
                    <input
                      type="number"
                      className={inputCls}
                      placeholder="Auto"
                      value={data.bio.portraitMaxHeight || ''}
                      onChange={(e) => props.onUpdateBio({ portraitMaxHeight: e.target.value })}
                    />
                  </div>
                </div>
                <AspectSelect
                  label="Adattamento Box Foto"
                  value={data.bio.portraitAspect || 'auto'}
                  onChange={(val) => props.onUpdateBio({ portraitAspect: val })}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className={labelCls}>Titolo Chi sono</label>
                <input
                  type="text"
                  className={inputCls}
                  value={data.bio.title}
                  onChange={(e) => props.onUpdateBio({ title: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Titolo Colonna Metodo</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={data.bio.methodTitle || 'Metodo & Pratica'}
                    onChange={(e) => props.onUpdateBio({ methodTitle: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Titolo Colonna Contatti</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={data.bio.contactsTitle || 'Contatti & Riferimenti'}
                    onChange={(e) => props.onUpdateBio({ contactsTitle: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className={labelCls}>Introduzione Bio</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={data.bio.intro}
                  onChange={(e) => props.onUpdateBio({ intro: e.target.value })}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className={labelCls}>Paragrafo 1</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={data.bio.paragraphs[0] || ''}
                  onChange={(e) => props.onUpdateBioParagraph(0, e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className={labelCls}>Paragrafo 2</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={data.bio.paragraphs[1] || ''}
                  onChange={(e) => props.onUpdateBioParagraph(1, e.target.value)}
                />
              </div>

              <hr className="border-neutral-200" />
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">Sezioni CV ({data.bio.cvSections.length})</span>
                <button type="button" onClick={props.onAddCvSection} className={btnPrimaryCls}>
                  + Sezione CV
                </button>
              </div>

              {data.bio.cvSections.map((sec, sIdx) => (
                <div
                  key={sIdx}
                  className="flex flex-col gap-2.5 rounded-md border border-neutral-300 bg-neutral-50 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Sezione CV {sIdx + 1}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={sIdx === 0}
                        onClick={() => props.onMoveCvSection(sIdx, -1)}
                        className={`${btnCls} px-1.5 py-1`}
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={sIdx === data.bio.cvSections.length - 1}
                        onClick={() => props.onMoveCvSection(sIdx, 1)}
                        className={`${btnCls} px-1.5 py-1`}
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onRemoveCvSection(sIdx)}
                        className={`${btnDangerCls} px-1.5 py-1`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    className={inputCls}
                    placeholder="Titolo sezione"
                    value={sec.title}
                    onChange={(e) => props.onUpdateCvSectionTitle(sIdx, e.target.value)}
                  />
                  {sec.items.map((item, iIdx) => (
                    <div
                      key={iIdx}
                      className="flex flex-col gap-1.5 border-t border-neutral-200 pt-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-neutral-600">
                          Voce {iIdx + 1}
                        </span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={iIdx === 0}
                            onClick={() => props.onMoveCvItem(sIdx, iIdx, -1)}
                            className={`${btnCls} px-1.5 py-0.5`}
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={iIdx === sec.items.length - 1}
                            onClick={() => props.onMoveCvItem(sIdx, iIdx, 1)}
                            className={`${btnCls} px-1.5 py-0.5`}
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onRemoveCvItem(sIdx, iIdx)}
                            className={`${btnDangerCls} px-1.5 py-0.5`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        className={inputCls}
                        placeholder="Periodo"
                        value={item.period}
                        onChange={(e) => props.onUpdateCvItem(sIdx, iIdx, 'period', e.target.value)}
                      />
                      <input
                        type="text"
                        className={inputCls}
                        placeholder="Ruolo / Titolo"
                        value={item.role}
                        onChange={(e) => props.onUpdateCvItem(sIdx, iIdx, 'role', e.target.value)}
                      />
                      <input
                        type="text"
                        className={inputCls}
                        placeholder="Ente / Studio"
                        value={item.org}
                        onChange={(e) => props.onUpdateCvItem(sIdx, iIdx, 'org', e.target.value)}
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => props.onAddCvItem(sIdx)}
                    className={btnCls}
                  >
                    + Aggiungi Voce
                  </button>
                </div>
              ))}

              <hr className="border-neutral-200" />
              <div className="text-xs font-bold">Contatti &amp; Link</div>
              {data.bio.contacts.map((c, cIdx) => (
                <div
                  key={cIdx}
                  className="flex flex-col gap-1.5 rounded-md border border-neutral-200 bg-neutral-50 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Contatto {cIdx + 1}</span>
                    <button
                      type="button"
                      onClick={() => props.onRemoveContact(cIdx)}
                      className={`${btnDangerCls} px-1.5 py-0.5`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <input
                    type="text"
                    className={inputCls}
                    placeholder="Etichetta"
                    value={c.label}
                    onChange={(e) => props.onUpdateContact(cIdx, 'label', e.target.value)}
                  />
                  <input
                    type="text"
                    className={inputCls}
                    placeholder="Valore"
                    value={c.value}
                    onChange={(e) => props.onUpdateContact(cIdx, 'value', e.target.value)}
                  />
                  <input
                    type="text"
                    className={inputCls}
                    placeholder="Link (mailto:, https://...)"
                    value={c.href}
                    onChange={(e) => props.onUpdateContact(cIdx, 'href', e.target.value)}
                  />
                </div>
              ))}
              <button type="button" onClick={props.onAddContact} className={btnCls}>
                + Aggiungi Contatto
              </button>

              <hr className="border-neutral-200" />
              <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                <div className="text-xs font-semibold">Footer &amp; Identità Sito</div>
                <ImageControl
                  label="Immagine Colophon Footer"
                  value={data.footerImageUrl}
                  maxDimension={900}
                  onChangeUrl={(url) => props.onUpdateGlobal({ footerImageUrl: url })}
                  onOpenLibrary={() =>
                    props.onOpenMediaLibrary((url) =>
                      props.onUpdateGlobal({ footerImageUrl: url })
                    )
                  }
                  onNotify={props.onNotify}
                />
                <AspectSelect
                  label="Adattamento Box Footer"
                  value={data.footerImageAspect || 'auto'}
                  onChange={(val) => props.onUpdateGlobal({ footerImageAspect: val })}
                />
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Nome / Studio (Header)</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={data.siteTitle}
                    onChange={(e) => props.onUpdateGlobal({ siteTitle: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Qualifica / Sottotitolo</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={data.siteSubtitle}
                    onChange={(e) => props.onUpdateGlobal({ siteSubtitle: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Footer Riga 1</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={data.footerCopy}
                    onChange={(e) => props.onUpdateGlobal({ footerCopy: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Footer Riga 2</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={data.footerNote}
                    onChange={(e) => props.onUpdateGlobal({ footerNote: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>SEO Meta Description</label>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={data.siteDescription}
                    onChange={(e) => props.onUpdateGlobal({ siteDescription: e.target.value })}
                  />
                </div>
              </div>
            </>
          )}

          {/* TAB 4: STILE & SPAZIATURE */}
          {activeTab === 'style' && (() => {
            const resolved = resolveThemeColors(data.theme, THEME_PRESETS);
            const sectionGap = data.theme.sectionGap ?? 24;
            const columnGap = data.theme.columnGap ?? 16;
            const headerGap = data.theme.headerGap ?? 28;
            const pageBottomGap = data.theme.pageBottomGap ?? 40;
            const headerPadding = data.theme.headerPadding ?? 14;

            return (
              <>
                {/* GLOBAL SPACING CONTROLS */}
                <div className="flex flex-col gap-2.5 rounded-md border border-blue-200 bg-blue-50/50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-neutral-900">
                      Spaziature Griglia &amp; Sezioni
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          props.onUpdateTheme({
                            sectionGap: 10,
                            columnGap: 8,
                            headerGap: 16,
                            pageBottomGap: 20,
                            headerPadding: 10,
                          })
                        }
                        className="rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-[10px] font-medium hover:border-blue-600"
                      >
                        Compatta
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          props.onUpdateTheme({
                            sectionGap: 24,
                            columnGap: 16,
                            headerGap: 28,
                            pageBottomGap: 40,
                            headerPadding: 14,
                          })
                        }
                        className="rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-[10px] font-medium hover:border-blue-600"
                      >
                        Media
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          props.onUpdateTheme({
                            sectionGap: 44,
                            columnGap: 28,
                            headerGap: 44,
                            pageBottomGap: 64,
                            headerPadding: 18,
                          })
                        }
                        className="rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-[10px] font-medium hover:border-blue-600"
                      >
                        Ampia
                      </button>
                    </div>
                  </div>

                  {(
                    [
                      ['Spazio tra Sezioni', 'sectionGap', sectionGap, 0, 80],
                      ['Spazio tra Colonne', 'columnGap', columnGap, 0, 48],
                      ['Spazio sotto Header', 'headerGap', headerGap, 0, 72],
                      ['Spazio prima del Footer', 'pageBottomGap', pageBottomGap, 0, 96],
                      ['Altezza Header (padding)', 'headerPadding', headerPadding, 6, 28],
                    ] as const
                  ).map(([lbl, key, val, min, max]) => (
                    <div key={key} className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between">
                        <label className={labelCls}>{lbl}</label>
                        <span className="text-[11px] font-semibold tabular-nums text-neutral-700">
                          {val}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={2}
                        value={val}
                        onChange={(e) => props.onUpdateTheme({ [key]: Number(e.target.value) })}
                        className="w-full accent-blue-600"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                  <div className="text-xs font-semibold">Tema Base</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      Object.entries(THEME_PRESETS) as Array<
                        [ColorScheme, typeof THEME_PRESETS.white]
                      >
                    ).map(([key, preset]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          props.onUpdateTheme({
                            colorScheme: key,
                            customBgColor: '',
                            customTextColor: '',
                          })
                        }
                        className={`flex items-center gap-2 rounded border px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                          data.theme.colorScheme === key && !data.theme.customBgColor
                            ? 'border-blue-600 bg-blue-50 text-blue-900'
                            : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border"
                          style={{ backgroundColor: preset.bg, borderColor: preset.text }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                  <div className="text-xs font-semibold">Colore Accento (Bottoni, Link, Simboli)</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {ACCENT_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => props.onUpdateTheme({ accentColor: sw.hex })}
                        title={sw.label}
                        className={`flex items-center gap-1.5 rounded border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                          (data.theme.accentColor || '').toLowerCase() === sw.hex.toLowerCase()
                            ? 'border-blue-600 bg-blue-50 text-blue-900'
                            : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
                        }`}
                      >
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="truncate">{sw.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <label className="relative flex h-8 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded border border-neutral-300 bg-white">
                      <input
                        type="color"
                        aria-label="Scegli colore accento personalizzato"
                        value={resolved.accent}
                        onChange={(e) => props.onUpdateTheme({ accentColor: e.target.value })}
                        className="h-10 w-12 cursor-pointer border-0 bg-transparent p-0"
                      />
                    </label>
                    <input
                      type="text"
                      className={inputCls}
                      value={data.theme.accentColor || resolved.accent}
                      onChange={(e) => props.onUpdateTheme({ accentColor: e.target.value })}
                      placeholder="#2563eb"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Sfondo &amp; Testo Personalizzati</span>
                    {(data.theme.customBgColor || data.theme.customTextColor) && (
                      <button
                        type="button"
                        onClick={() =>
                          props.onUpdateTheme({ customBgColor: '', customTextColor: '' })
                        }
                        className="text-[11px] font-medium text-blue-600 hover:underline"
                      >
                        Ripristina
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Sfondo</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          aria-label="Colore sfondo personalizzato"
                          value={resolved.bg}
                          onChange={(e) => props.onUpdateTheme({ customBgColor: e.target.value })}
                          className="h-8 w-9 shrink-0 cursor-pointer rounded border border-neutral-300 bg-white p-0.5"
                        />
                        <input
                          type="text"
                          className={inputCls}
                          value={data.theme.customBgColor || resolved.bg}
                          onChange={(e) => props.onUpdateTheme({ customBgColor: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Testo</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          aria-label="Colore testo personalizzato"
                          value={resolved.text}
                          onChange={(e) => props.onUpdateTheme({ customTextColor: e.target.value })}
                          className="h-8 w-9 shrink-0 cursor-pointer rounded border border-neutral-300 bg-white p-0.5"
                        />
                        <input
                          type="text"
                          className={inputCls}
                          value={data.theme.customTextColor || resolved.text}
                          onChange={(e) => props.onUpdateTheme({ customTextColor: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* GRANDEZZA BOX CONTENUTI & MARGINI DI PAGINA */}
                {(() => {
                  const isFullWidth = data.theme.maxWidth === '100%';
                  const numericWidth = isFullWidth
                    ? 1600
                    : Math.max(
                        640,
                        Math.min(
                          1600,
                          parseInt(String(data.theme.maxWidth || '1040').replace(/[^0-9]/g, ''), 10) ||
                            1040
                        )
                      );
                  const padX = data.theme.pagePaddingX ?? 24;
                  const padY = data.theme.pagePaddingY ?? 0;
                  const boxPad = data.theme.contentBoxPadding ?? 0;
                  const boxRadius = data.theme.contentBoxRadius ?? 0;

                  return (
                    <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                      <div className="text-xs font-semibold">
                        Grandezza Box Contenuti &amp; Margini di Pagina
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                          <label className={labelCls}>Larghezza Box Elementi</label>
                          <span className="text-[11px] font-semibold tabular-nums text-neutral-700">
                            {isFullWidth ? '100% (Full)' : `${numericWidth}px`}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={640}
                          max={1600}
                          step={20}
                          value={numericWidth}
                          onChange={(e) =>
                            props.onUpdateTheme({ maxWidth: `${e.target.value}px` })
                          }
                          className="w-full accent-blue-600"
                        />
                        <div className="flex gap-1">
                          {(['880px', '1040px', '1200px', '1400px', '100%'] as const).map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => props.onUpdateTheme({ maxWidth: w })}
                              className={`flex-1 rounded border py-0.5 text-[10px] font-medium ${
                                data.theme.maxWidth === w
                                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400'
                              }`}
                            >
                              {w === '100%' ? 'Full' : w.replace('px', '')}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center justify-between">
                            <label className={labelCls}>Margine Laterale</label>
                            <span className="text-[10.5px] font-semibold tabular-nums text-neutral-700">
                              {padX}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={4}
                            value={padX}
                            onChange={(e) =>
                              props.onUpdateTheme({ pagePaddingX: Number(e.target.value) })
                            }
                            className="w-full accent-blue-600"
                          />
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center justify-between">
                            <label className={labelCls}>Margine Verticale</label>
                            <span className="text-[10.5px] font-semibold tabular-nums text-neutral-700">
                              {padY}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={80}
                            step={4}
                            value={padY}
                            onChange={(e) =>
                              props.onUpdateTheme({ pagePaddingY: Number(e.target.value) })
                            }
                            className="w-full accent-blue-600"
                          />
                        </div>
                      </div>

                      <div className="border-t border-neutral-200 pt-2 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10.5px] font-semibold uppercase tracking-wide text-neutral-500">
                            Cornice Box Pagina (Opzionale)
                          </span>
                          {(data.theme.contentBoxBg || boxPad > 0 || data.theme.contentBoxBorder) && (
                            <button
                              type="button"
                              onClick={() =>
                                props.onUpdateTheme({
                                  contentBoxBg: '',
                                  contentBoxPadding: 0,
                                  contentBoxRadius: 0,
                                  contentBoxBorder: false,
                                })
                              }
                              className="text-[10px] text-blue-600 hover:underline"
                            >
                              Rimuovi box
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <div>
                            <label className={labelCls}>Sfondo Box</label>
                            <div className="flex items-center gap-1">
                              <input
                                type="color"
                                value={data.theme.contentBoxBg || resolved.bg}
                                onChange={(e) =>
                                  props.onUpdateTheme({ contentBoxBg: e.target.value })
                                }
                                className="h-7 w-8 cursor-pointer rounded border border-neutral-300 bg-white p-0.5"
                              />
                            </div>
                          </div>
                          <div>
                            <label className={labelCls}>Padding ({boxPad}px)</label>
                            <input
                              type="number"
                              min={0}
                              max={64}
                              value={boxPad}
                              onChange={(e) =>
                                props.onUpdateTheme({
                                  contentBoxPadding: Number(e.target.value) || 0,
                                })
                              }
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Raggio ({boxRadius}px)</label>
                            <input
                              type="number"
                              min={0}
                              max={32}
                              value={boxRadius}
                              onChange={(e) =>
                                props.onUpdateTheme({
                                  contentBoxRadius: Number(e.target.value) || 0,
                                })
                              }
                              className={inputCls}
                            />
                          </div>
                        </div>
                        <label className="flex items-center gap-2 text-xs text-neutral-700">
                          <input
                            type="checkbox"
                            checked={Boolean(data.theme.contentBoxBorder)}
                            onChange={(e) =>
                              props.onUpdateTheme({ contentBoxBorder: e.target.checked })
                            }
                          />
                          <span>Mostra bordo sottile attorno al box contenuti</span>
                        </label>
                      </div>
                    </div>
                  );
                })()}

                {/* TIPOGRAFIA & FONT GLOBALI */}
                <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                  <div className="text-xs font-semibold">
                    Gestione Font, Grandezza Corpo &amp; Stile Tipografico
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Preset Rapido Font</label>
                    <select
                      className={selectCls}
                      value={data.theme.fontFamily}
                      onChange={(e) => {
                        const preset = e.target.value as FontFamilyPreset;
                        const mapFonts: Record<
                          FontFamilyPreset,
                          { displayFont: string; bodyFont: string }
                        > = {
                          sans: { displayFont: 'Plus Jakarta Sans', bodyFont: 'DM Sans' },
                          serif: { displayFont: 'Cormorant Garamond', bodyFont: 'DM Sans' },
                          mono: { displayFont: 'IBM Plex Mono', bodyFont: 'IBM Plex Mono' },
                        };
                        props.onUpdateTheme({
                          fontFamily: preset,
                          ...mapFonts[preset],
                        });
                      }}
                    >
                      {(
                        Object.entries(FONT_PRESETS) as Array<
                          [FontFamilyPreset, typeof FONT_PRESETS.sans]
                        >
                      ).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Font Titoli (Display)</label>
                      <select
                        className={selectCls}
                        value={data.theme.displayFont || 'Plus Jakarta Sans'}
                        onChange={(e) => props.onUpdateTheme({ displayFont: e.target.value })}
                      >
                        {FONT_FAMILIES.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Font Corpo (Testo)</label>
                      <select
                        className={selectCls}
                        value={data.theme.bodyFont || 'DM Sans'}
                        onChange={(e) => props.onUpdateTheme({ bodyFont: e.target.value })}
                      >
                        {FONT_FAMILIES.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between">
                        <label className={labelCls}>Grandezza Corpo</label>
                        <span className="text-[11px] font-semibold tabular-nums text-neutral-700">
                          {data.theme.bodyFontSize ?? 14}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={12}
                        max={22}
                        step={1}
                        value={data.theme.bodyFontSize ?? 14}
                        onChange={(e) =>
                          props.onUpdateTheme({ bodyFontSize: Number(e.target.value) })
                        }
                        className="w-full accent-blue-600"
                      />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between">
                        <label className={labelCls}>Interlinea</label>
                        <span className="text-[11px] font-semibold tabular-nums text-neutral-700">
                          {(data.theme.bodyLineHeight ?? 1.6).toFixed(2)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1.2}
                        max={2.2}
                        step={0.05}
                        value={data.theme.bodyLineHeight ?? 1.6}
                        onChange={(e) =>
                          props.onUpdateTheme({ bodyLineHeight: Number(e.target.value) })
                        }
                        className="w-full accent-blue-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between">
                        <label className={labelCls}>Scala Titoli</label>
                        <span className="text-[11px] font-semibold tabular-nums text-neutral-700">
                          {Math.round((data.theme.headingScale ?? 1) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.8}
                        max={1.5}
                        step={0.05}
                        value={data.theme.headingScale ?? 1}
                        onChange={(e) =>
                          props.onUpdateTheme({ headingScale: Number(e.target.value) })
                        }
                        className="w-full accent-blue-600"
                      />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between">
                        <label className={labelCls}>Spaziatura Titoli</label>
                        <span className="text-[11px] font-semibold tabular-nums text-neutral-700">
                          {(data.theme.headingLetterSpacing ?? -0.02).toFixed(2)}em
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-0.04}
                        max={0.14}
                        step={0.01}
                        value={data.theme.headingLetterSpacing ?? -0.02}
                        onChange={(e) =>
                          props.onUpdateTheme({ headingLetterSpacing: Number(e.target.value) })
                        }
                        className="w-full accent-blue-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Peso Corpo</label>
                      <select
                        className={selectCls}
                        value={data.theme.bodyFontWeight || '400'}
                        onChange={(e) =>
                          props.onUpdateTheme({
                            bodyFontWeight: e.target.value as FontWeightOption,
                          })
                        }
                      >
                        <option value="300">Sottile (300)</option>
                        <option value="400">Normale (400)</option>
                        <option value="500">Medio (500)</option>
                        <option value="600">Semibold (600)</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Peso Titoli</label>
                      <select
                        className={selectCls}
                        value={data.theme.headingWeight || '600'}
                        onChange={(e) =>
                          props.onUpdateTheme({
                            headingWeight: e.target.value as FontWeightOption,
                          })
                        }
                      >
                        <option value="400">Normale (400)</option>
                        <option value="500">Medio (500)</option>
                        <option value="600">Semibold (600)</option>
                        <option value="700">Grassetto (700)</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Stile Titoli</label>
                      <select
                        className={selectCls}
                        value={data.theme.headingTransform || 'none'}
                        onChange={(e) =>
                          props.onUpdateTheme({
                            headingTransform: e.target.value as TextTransformOption,
                          })
                        }
                      >
                        <option value="none">Normale</option>
                        <option value="uppercase">MAIUSCOLO</option>
                        <option value="lowercase">minuscolo</option>
                        <option value="capitalize">Iniziali</option>
                      </select>
                    </div>
                  </div>
                </div>
              </>
            );
          })()}

          {/* TAB 5: DRIVE AUTOSAVE & ESPORTAZIONE ZIP */}
          {activeTab === 'export' && (
            <>
              <div
                className={`flex flex-col gap-2.5 rounded-md border p-3.5 ${
                  fsSupported
                    ? 'border-emerald-200 bg-emerald-50/60'
                    : 'border-amber-200 bg-amber-50/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
                    <FolderSync className="h-3.5 w-3.5" />
                    <span>Autosave Cartella Google Drive</span>
                  </span>
                  {driveFolderName && (
                    <span className="truncate text-[11px] font-medium text-emerald-800">
                      {driveFolderName}
                    </span>
                  )}
                </div>

                {!fsSupported ? (
                  <p className="text-[11.5px] leading-relaxed text-amber-900">
                    L&apos;autosave diretto su cartella locale Google Drive Desktop richiede una
                    scheda top-level su <strong>Chrome, Edge o Brave</strong> (non in iframe). Qui
                    il salvataggio automatico in <strong>IndexedDB</strong> e l&apos;esportazione{' '}
                    <strong>ZIP</strong> sono pienamente attivi.
                  </p>
                ) : (
                  <>
                    <p className="text-[11.5px] leading-relaxed text-emerald-950/80">
                      Collega la cartella sincronizzata con Google Drive Desktop: ogni modifica
                      scrive automaticamente <code>index.html</code>,{' '}
                      <code>portfolio-backup.json</code> e le foto in <code>assets/</code>.
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {!driveFolderName ? (
                        <button
                          type="button"
                          onClick={props.onConnectDrive}
                          className={btnPrimaryCls}
                        >
                          Collega Cartella Drive
                        </button>
                      ) : driveStatus === 'needs-permission' ? (
                        <>
                          <button
                            type="button"
                            onClick={props.onReconnectDrive}
                            className={btnPrimaryCls}
                          >
                            Riconnetti ({driveFolderName})
                          </button>
                          <button
                            type="button"
                            onClick={props.onDisconnectDrive}
                            className={btnDangerCls}
                          >
                            Scollega
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={props.onSyncDriveNow}
                            className={btnPrimaryCls}
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>Sincronizza Ora</span>
                          </button>
                          <button
                            type="button"
                            onClick={props.onConnectDrive}
                            className={btnCls}
                          >
                            Cambia
                          </button>
                          <button
                            type="button"
                            onClick={props.onDisconnectDrive}
                            className={btnDangerCls}
                          >
                            Scollega
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3.5">
                <div className="text-xs font-semibold text-neutral-900">
                  Esporta Sito Pubblicabile (GitHub Pages / Netlify)
                </div>
                <p className="text-[11.5px] leading-relaxed text-neutral-600">
                  Scarica il pacchetto pronto per la pubblicazione: foto ottimizzate in{' '}
                  <code>assets/</code>, pagina HTML pulita senza pannello editor e supporto
                  automatico GitHub Pages.
                </p>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={props.onExportZip}
                    className={`${btnPrimaryCls} w-full`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Scarica Pacchetto Sito (.zip)</span>
                  </button>
                  <button
                    type="button"
                    onClick={props.onExportSingleHtml}
                    className={`${btnCls} w-full`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Scarica Singolo index.html Autonomo</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3.5">
                <div className="text-xs font-semibold text-neutral-900">Backup Dati (.json)</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={props.onExportJson} className={btnCls}>
                    <Download className="h-3.5 w-3.5" />
                    <span>Salva Backup</span>
                  </button>
                  <label className={`${btnCls} cursor-pointer`}>
                    <Upload className="h-3.5 w-3.5" />
                    <span>Importa JSON</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) props.onImportJson(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                <div className="flex items-center justify-between border-t border-neutral-200 pt-2 text-[11px] text-neutral-500">
                  <span className="inline-flex items-center gap-1">
                    <HardDrive className="h-3 w-3" />
                    <span>
                      {stats.totalMB} MB · {stats.imageCount} immagini locali
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={props.onResetDefaults}
                    className="inline-flex items-center gap-1 text-red-700 hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Save Status */}
        <div className="flex items-center justify-between border-t border-neutral-200 bg-neutral-50 px-4 py-2 text-[11px] text-neutral-500">
          <span className="truncate">{lastSaveLabel}</span>
          <span className="tabular-nums">
            {data.customPages.length + 1} pagine
          </span>
        </div>
      </aside>
    </>
  );
};
