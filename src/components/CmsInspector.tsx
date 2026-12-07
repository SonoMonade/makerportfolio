import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  FolderSync,
  HardDrive,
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
  ButtonSize,
  ButtonVariant,
  CmsTab,
  ColorScheme,
  ContentBlock,
  DividerStyle,
  DriveSyncStatus,
  EDITORIAL_SYMBOLS,
  FONT_PRESETS,
  FontFamilyPreset,
  GridLayoutPreset,
  HomeLayoutPreset,
  ImageFitOption,
  MaxWidthPreset,
  MenuItemType,
  NewBlockPreset,
  PortfolioData,
  PublishStatus,
  THEME_PRESETS,
  ViewportMode,
} from '../types/portfolio';
import { compressImageFile, getPortfolioStats, resolveThemeColors } from '../utils/helpers';
import { canUseFileSystemAccess } from '../utils/storage';

interface CmsInspectorProps {
  isOpen: boolean;
  data: PortfolioData;
  activeTab: CmsTab;
  editingProjectIndex: number;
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
  onSelectProject: (idx: number) => void;
  onSelectPage: (idx: number) => void;
  onAddNewProject: () => void;
  onDeleteProject: (idx: number) => void;
  onAddNewPage: () => void;
  onDeletePage: (idx: number) => void;
  onMoveCollectionItem: (kind: 'project' | 'page', idx: number, dir: -1 | 1) => void;
  onUpdateOwnerField: (
    kind: 'project' | 'page',
    idx: number,
    patch: Record<string, unknown>
  ) => void;
  onUpdateOwnerSlug: (kind: 'project' | 'page', idx: number, slug: string) => void;
  onCopyHash: (slug: string) => void;
  onAddBlock: (kind: 'project' | 'page', ownerIdx: number, preset: NewBlockPreset) => void;
  onDuplicateBlock: (kind: 'project' | 'page', ownerIdx: number, blockIdx: number) => void;
  onMoveBlock: (kind: 'project' | 'page', ownerIdx: number, blockIdx: number, dir: -1 | 1) => void;
  onRemoveBlock: (kind: 'project' | 'page', ownerIdx: number, blockIdx: number) => void;
  onUpdateBlock: (
    kind: 'project' | 'page',
    ownerIdx: number,
    blockIdx: number,
    patch: Partial<ContentBlock>
  ) => void;
  onUpdatePairItem: (
    kind: 'project' | 'page',
    ownerIdx: number,
    blockIdx: number,
    itemIdx: number,
    patch: Record<string, unknown>
  ) => void;
  onUpdateGridItem: (
    kind: 'project' | 'page',
    ownerIdx: number,
    blockIdx: number,
    colIdx: number,
    patch: Record<string, unknown>
  ) => void;
  onSetGridCols: (kind: 'project' | 'page', ownerIdx: number, blockIdx: number, cols: string) => void;
  onAddButtonToBlock: (kind: 'project' | 'page', ownerIdx: number, blockIdx: number) => void;
  onUpdateButtonItem: (
    kind: 'project' | 'page',
    ownerIdx: number,
    blockIdx: number,
    btnIdx: number,
    patch: Partial<ActionButtonItem>
  ) => void;
  onRemoveButtonFromBlock: (
    kind: 'project' | 'page',
    ownerIdx: number,
    blockIdx: number,
    btnIdx: number
  ) => void;
  onMoveButtonInBlock: (
    kind: 'project' | 'page',
    ownerIdx: number,
    blockIdx: number,
    btnIdx: number,
    dir: -1 | 1
  ) => void;
  onAddHomeExtraButton: () => void;
  onUpdateHomeExtraButton: (btnIdx: number, patch: Partial<ActionButtonItem>) => void;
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
  onUpdateCvItem: (sIdx: number, iIdx: number, field: 'period' | 'role' | 'org', value: string) => void;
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
          <span>Carica foto</span>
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

const CropControls: React.FC<{
  aspect?: AspectPreset;
  maxHeight?: string;
  imgFit?: ImageFitOption;
  onChangeAspect: (val: AspectPreset) => void;
  onChangeHeight: (val: string) => void;
  onChangeFit: (val: ImageFitOption) => void;
}> = ({ aspect = 'auto', maxHeight, imgFit = 'cover', onChangeAspect, onChangeHeight, onChangeFit }) => (
  <div className="flex flex-col gap-2">
    <AspectSelect value={aspect} onChange={onChangeAspect} />
    <div className="grid grid-cols-2 gap-2">
      <div className="flex flex-col gap-1">
        <label className={labelCls}>Altezza Fissa (px)</label>
        <input
          type="number"
          className={inputCls}
          placeholder="Auto (adattiva)"
          min={80}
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

export const CmsInspector: React.FC<CmsInspectorProps> = (props) => {
  const {
    isOpen,
    data,
    activeTab,
    editingProjectIndex,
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
    { id: 'projects', label: 'Progetti' },
    { id: 'pages', label: 'Pagine' },
    { id: 'menu', label: 'Menu' },
    { id: 'bio', label: 'Bio/CV' },
    { id: 'style', label: 'Stile' },
    { id: 'export', label: 'Drive/Zip' },
  ];

  const renderBlocksInspector = (kind: 'project' | 'page', ownerIdx: number, blocks: ContentBlock[]) => (
    <div className="flex flex-col gap-3">
      {blocks.map((b, bIdx) => {
        const isHighlighted = selectedBlockIndex === bIdx;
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
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-neutral-800">
                Sezione {bIdx + 1}:{' '}
                {b.type === 'single'
                  ? 'Immagine Singola'
                  : b.type === 'pair'
                  ? '2 Colonne'
                  : b.type === 'grid'
                  ? 'Griglia Multi-Colonna'
                  : b.type === 'text'
                  ? 'Testo'
                  : b.type === 'buttons'
                  ? 'Bottoni / CTA'
                  : b.type === 'video'
                  ? 'Video Embed'
                  : b.type === 'spacer'
                  ? 'Simbolo / Separatore'
                  : 'Box Link'}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Duplica"
                  onClick={() => props.onDuplicateBlock(kind, ownerIdx, bIdx)}
                  className={`${btnCls} px-1.5 py-1`}
                >
                  <Copy className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Sposta su"
                  disabled={bIdx === 0}
                  onClick={() => props.onMoveBlock(kind, ownerIdx, bIdx, -1)}
                  className={`${btnCls} px-1.5 py-1`}
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Sposta giù"
                  disabled={bIdx === blocks.length - 1}
                  onClick={() => props.onMoveBlock(kind, ownerIdx, bIdx, 1)}
                  className={`${btnCls} px-1.5 py-1`}
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Elimina"
                  onClick={() => props.onRemoveBlock(kind, ownerIdx, bIdx)}
                  className={`${btnDangerCls} px-1.5 py-1`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>

            {b.type === 'single' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Larghezza</label>
                    <select
                      className={selectCls}
                      value={b.width || '100%'}
                      onChange={(e) =>
                        props.onUpdateBlock(kind, ownerIdx, bIdx, { width: e.target.value })
                      }
                    >
                      <option value="100%">100%</option>
                      <option value="75%">75%</option>
                      <option value="50%">50%</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Allineamento</label>
                    <select
                      className={selectCls}
                      value={b.align || 'left'}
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
                </div>
                <CropControls
                  aspect={b.aspect}
                  maxHeight={b.maxHeight}
                  imgFit={b.imgFit}
                  onChangeAspect={(val) =>
                    props.onUpdateBlock(kind, ownerIdx, bIdx, { aspect: val })
                  }
                  onChangeHeight={(val) =>
                    props.onUpdateBlock(kind, ownerIdx, bIdx, { maxHeight: val })
                  }
                  onChangeFit={(val) => props.onUpdateBlock(kind, ownerIdx, bIdx, { imgFit: val })}
                />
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
                    value={b.caption || ''}
                    onChange={(e) =>
                      props.onUpdateBlock(kind, ownerIdx, bIdx, { caption: e.target.value })
                    }
                  />
                </div>
              </>
            )}

            {b.type === 'pair' && (
              <>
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
                {b.items.map((item, iIdx) => (
                  <div
                    key={iIdx}
                    className="flex flex-col gap-2 border-t border-neutral-200 pt-2.5"
                  >
                    <ImageControl
                      label={iIdx === 0 ? 'Colonna Sinistra' : 'Colonna Destra'}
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
                    <CropControls
                      aspect={item.aspect}
                      maxHeight={item.maxHeight}
                      imgFit={item.imgFit}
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
                    <input
                      type="text"
                      className={inputCls}
                      placeholder={`Didascalia ${iIdx + 1}`}
                      value={item.caption || ''}
                      onChange={(e) =>
                        props.onUpdatePairItem(kind, ownerIdx, bIdx, iIdx, {
                          caption: e.target.value,
                        })
                      }
                    />
                  </div>
                ))}
              </>
            )}

            {b.type === 'grid' && (
              <>
                <div className="grid grid-cols-[1fr_92px] gap-2">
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
                    <label className={labelCls}>Spazio</label>
                    <select
                      className={selectCls}
                      value={b.gap || '1.5rem'}
                      onChange={(e) =>
                        props.onUpdateBlock(kind, ownerIdx, bIdx, { gap: e.target.value })
                      }
                    >
                      <option value="0.75rem">Stretto</option>
                      <option value="1.5rem">Medio</option>
                      <option value="2.5rem">Ampio</option>
                    </select>
                  </div>
                </div>
                {b.items.map((col, cIdx) => (
                  <div
                    key={cIdx}
                    className="flex flex-col gap-2 border-t border-neutral-200 pt-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-neutral-700">
                        Colonna {cIdx + 1}
                      </span>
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
                        <CropControls
                          aspect={col.aspect}
                          maxHeight={col.maxHeight}
                          imgFit={col.imgFit}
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
                        <input
                          type="text"
                          className={inputCls}
                          placeholder="Didascalia"
                          value={col.caption || ''}
                          onChange={(e) =>
                            props.onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, {
                              caption: e.target.value,
                            })
                          }
                        />
                      </>
                    )}
                  </div>
                ))}
              </>
            )}

            {b.type === 'text' && (
              <>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Titolo Paragrafo</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={b.heading || ''}
                    onChange={(e) =>
                      props.onUpdateBlock(kind, ownerIdx, bIdx, { heading: e.target.value })
                    }
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-neutral-700">
                  <input
                    type="checkbox"
                    checked={Boolean(b.accentHeading)}
                    onChange={(e) =>
                      props.onUpdateBlock(kind, ownerIdx, bIdx, { accentHeading: e.target.checked })
                    }
                  />
                  <span>Usa colore accento sul titolo</span>
                </label>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Contenuto</label>
                  <textarea
                    rows={4}
                    className={inputCls}
                    value={b.text || ''}
                    onChange={(e) =>
                      props.onUpdateBlock(kind, ownerIdx, bIdx, { text: e.target.value })
                    }
                  />
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    <span className="text-[10.5px] text-neutral-500">Simboli:</span>
                    {['✦', '—', '→', '↗', '§', '·', '◆', '©'].map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() =>
                          props.onUpdateBlock(kind, ownerIdx, bIdx, {
                            text: `${b.text || ''}${b.text ? ' ' : ''}${sym}`,
                          })
                        }
                        className="rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-[11px] hover:border-blue-600 hover:text-blue-600"
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {b.type === 'buttons' && (
              <>
                <div className="flex flex-col gap-1">
                  <label className={labelCls}>Allineamento Bottoni</label>
                  <select
                    className={selectCls}
                    value={b.align || 'left'}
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
                          disabled={btnIdx === 0}
                          onClick={() =>
                            props.onMoveButtonInBlock(kind, ownerIdx, bIdx, btnIdx, -1)
                          }
                          className={`${btnCls} px-1 py-0.5`}
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={btnIdx === b.items.length - 1}
                          onClick={() =>
                            props.onMoveButtonInBlock(kind, ownerIdx, bIdx, btnIdx, 1)
                          }
                          className={`${btnCls} px-1 py-0.5`}
                        >
                          <ArrowDown className="h-3 w-3" />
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
                        value={b.height || 40}
                        onChange={(e) =>
                          props.onUpdateBlock(kind, ownerIdx, bIdx, {
                            height: Number(e.target.value) || 40,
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
                    placeholder="https://..."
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
      })}
    </div>
  );

  const renderAddBlockButtons = (kind: 'project' | 'page', ownerIdx: number) => (
    <div className="flex flex-wrap gap-1.5">
      {(
        [
          ['single', '+ 1 Colonna'],
          ['pair', '+ 2 Colonne'],
          ['grid3', '+ 3 Colonne'],
          ['textImage', '+ Testo/Foto'],
          ['text', '+ Testo'],
          ['buttons', '+ Bottoni'],
          ['video', '+ Video'],
          ['spacer', '+ Separatore'],
          ['symbol', '+ Simbolo ✦'],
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
  );

  const stats = getPortfolioStats(data);
  const fsSupported = canUseFileSystemAccess();
  const allTags = Array.from(new Set(data.projects.flatMap((p) => p.tags || [])));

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

      {/* RIGHT ELEMENTOR INSPECTOR DRAWER */}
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

        {/* Tabs */}
        <div className="grid grid-cols-6 border-b border-neutral-200 bg-neutral-50">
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
          {/* TAB 1: PROGETTI */}
          {activeTab === 'projects' &&
            (data.projects.length === 0 ? (
              <div className="flex flex-col gap-3 rounded-md border border-neutral-200 bg-neutral-50 p-4">
                <div className="text-xs font-semibold text-neutral-900">
                  Progetti Portfolio (0)
                </div>
                <p className="text-xs leading-relaxed text-neutral-600">
                  Il sito parte pulito con le sole pagine base e la grafica. Crea il tuo primo
                  progetto da qui e componilo a sezioni modulari.
                </p>
                <button type="button" onClick={props.onAddNewProject} className={btnPrimaryCls}>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Crea Primo Progetto</span>
                </button>
              </div>
            ) : (
              (() => {
                const pIdx = Math.min(editingProjectIndex, data.projects.length - 1);
                const proj = data.projects[pIdx];
                return (
                  <>
                    <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold tabular-nums">
                          Progetto ({pIdx + 1}/{data.projects.length})
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={pIdx === 0}
                            onClick={() => props.onMoveCollectionItem('project', pIdx, -1)}
                            title="Sposta prima nell'indice"
                            className={`${btnCls} px-1.5 py-1`}
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={pIdx === data.projects.length - 1}
                            onClick={() => props.onMoveCollectionItem('project', pIdx, 1)}
                            title="Sposta dopo nell'indice"
                            className={`${btnCls} px-1.5 py-1`}
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={props.onAddNewProject}
                            className={`${btnPrimaryCls} px-2 py-1`}
                          >
                            <Plus className="h-3 w-3" />
                            <span>Nuovo</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onDeleteProject(pIdx)}
                            title="Elimina progetto"
                            className={`${btnDangerCls} px-1.5 py-1`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <select
                        className={selectCls}
                        value={pIdx}
                        onChange={(e) => props.onSelectProject(Number(e.target.value))}
                      >
                        {data.projects.map((p, i) => (
                          <option key={p.id} value={i}>
                            {i + 1}. {p.title}
                            {p.status === 'draft' ? ' [Bozza]' : ''}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center justify-between gap-2">
                        <select
                          className="rounded border border-neutral-200 bg-white px-2 py-1 text-[11px]"
                          value={proj.status || 'published'}
                          onChange={(e) =>
                            props.onUpdateOwnerField('project', pIdx, {
                              status: e.target.value as PublishStatus,
                            })
                          }
                        >
                          <option value="published">Pubblicato</option>
                          <option value="draft">Bozza (nascosto)</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => props.onCopyHash(proj.id)}
                          className={`${btnCls} px-2 py-1 text-[11px]`}
                        >
                          Copia #{proj.id}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Titolo Progetto</label>
                      <input
                        type="text"
                        className={inputCls}
                        value={proj.title}
                        onChange={(e) =>
                          props.onUpdateOwnerField('project', pIdx, { title: e.target.value })
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Slug URL (#ancora)</label>
                      <input
                        type="text"
                        className={inputCls}
                        value={proj.id}
                        onChange={(e) => props.onUpdateOwnerSlug('project', pIdx, e.target.value)}
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Sottotitolo / Anno</label>
                      <input
                        type="text"
                        className={inputCls}
                        value={proj.meta}
                        onChange={(e) =>
                          props.onUpdateOwnerField('project', pIdx, { meta: e.target.value })
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Tag (separati da virgola)</label>
                      <input
                        type="text"
                        className={inputCls}
                        value={(proj.tags || []).join(', ')}
                        onChange={(e) =>
                          props.onUpdateOwnerField('project', pIdx, {
                            tags: e.target.value
                              .split(',')
                              .map((t) => t.trim().toLowerCase())
                              .filter(Boolean),
                          })
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Descrizione Progetto</label>
                      <textarea
                        rows={3}
                        className={inputCls}
                        value={proj.description}
                        onChange={(e) =>
                          props.onUpdateOwnerField('project', pIdx, { description: e.target.value })
                        }
                      />
                    </div>

                    <ImageControl
                      label="Miniatura Indice"
                      value={proj.thumbUrl}
                      maxDimension={720}
                      onChangeUrl={(url) =>
                        props.onUpdateOwnerField('project', pIdx, { thumbUrl: url })
                      }
                      onOpenLibrary={() =>
                        props.onOpenMediaLibrary((url) =>
                          props.onUpdateOwnerField('project', pIdx, { thumbUrl: url })
                        )
                      }
                      onNotify={props.onNotify}
                    />

                    <hr className="border-neutral-200" />
                    <div className="text-xs font-bold text-neutral-900">
                      Sezioni del Layout ({proj.blocks.length})
                    </div>
                    {renderBlocksInspector('project', pIdx, proj.blocks)}
                    {renderAddBlockButtons('project', pIdx)}
                  </>
                );
              })()
            ))}

          {/* TAB 2: PAGINE CUSTOM */}
          {activeTab === 'pages' &&
            (data.customPages.length === 0 ? (
              <div className="flex flex-col gap-3 rounded-md border border-neutral-200 bg-neutral-50 p-4">
                <div className="text-xs font-semibold text-neutral-900">
                  Pagine Personalizzate (0)
                </div>
                <p className="text-xs leading-relaxed text-neutral-600">
                  Crea pagine libere (es. Pubblicazioni, Mostre, Servizi) con blocchi modulari:
                  verranno aggiunte automaticamente al menu superiore.
                </p>
                <button type="button" onClick={props.onAddNewPage} className={btnPrimaryCls}>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Crea Nuova Pagina</span>
                </button>
              </div>
            ) : (
              (() => {
                const pgIdx = Math.min(editingPageIndex, data.customPages.length - 1);
                const page = data.customPages[pgIdx];
                return (
                  <>
                    <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold tabular-nums">
                          Pagina ({pgIdx + 1}/{data.customPages.length})
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={pgIdx === 0}
                            onClick={() => props.onMoveCollectionItem('page', pgIdx, -1)}
                            className={`${btnCls} px-1.5 py-1`}
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={pgIdx === data.customPages.length - 1}
                            onClick={() => props.onMoveCollectionItem('page', pgIdx, 1)}
                            className={`${btnCls} px-1.5 py-1`}
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={props.onAddNewPage}
                            className={`${btnPrimaryCls} px-2 py-1`}
                          >
                            <Plus className="h-3 w-3" />
                            <span>Nuova</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onDeletePage(pgIdx)}
                            className={`${btnDangerCls} px-1.5 py-1`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <select
                        className={selectCls}
                        value={pgIdx}
                        onChange={(e) => props.onSelectPage(Number(e.target.value))}
                      >
                        {data.customPages.map((p, i) => (
                          <option key={p.id} value={i}>
                            {i + 1}. {p.title}
                            {p.status === 'draft' ? ' [Bozza]' : ''}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center justify-between gap-2">
                        <select
                          className="rounded border border-neutral-200 bg-white px-2 py-1 text-[11px]"
                          value={page.status || 'published'}
                          onChange={(e) =>
                            props.onUpdateOwnerField('page', pgIdx, {
                              status: e.target.value as PublishStatus,
                            })
                          }
                        >
                          <option value="published">Pubblicata</option>
                          <option value="draft">Bozza (nascosta)</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => props.onCopyHash(page.id)}
                          className={`${btnCls} px-2 py-1 text-[11px]`}
                        >
                          Copia #{page.id}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Titolo Pagina</label>
                      <input
                        type="text"
                        className={inputCls}
                        value={page.title}
                        onChange={(e) =>
                          props.onUpdateOwnerField('page', pgIdx, { title: e.target.value })
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Slug URL (#ancora)</label>
                      <input
                        type="text"
                        className={inputCls}
                        value={page.id}
                        onChange={(e) => props.onUpdateOwnerSlug('page', pgIdx, e.target.value)}
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Sottotitolo</label>
                      <input
                        type="text"
                        className={inputCls}
                        value={page.meta}
                        onChange={(e) =>
                          props.onUpdateOwnerField('page', pgIdx, { meta: e.target.value })
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Testo Introduttivo</label>
                      <textarea
                        rows={3}
                        className={inputCls}
                        value={page.description}
                        onChange={(e) =>
                          props.onUpdateOwnerField('page', pgIdx, { description: e.target.value })
                        }
                      />
                    </div>

                    <hr className="border-neutral-200" />
                    <div className="text-xs font-bold text-neutral-900">
                      Sezioni della Pagina ({page.blocks.length})
                    </div>
                    {renderBlocksInspector('page', pgIdx, page.blocks)}
                    {renderAddBlockButtons('page', pgIdx)}
                  </>
                );
              })()
            ))}

          {/* TAB 3: MENU WORDPRESS-STYLE */}
          {activeTab === 'menu' && (
            <>
              <datalist id="menu-tags-datalist">
                {allTags.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>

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
                    onClick={() => props.onAddMenuItem('tag')}
                    className={btnCls}
                  >
                    + Filtro Tag
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onAddMenuItem('project')}
                    className={btnCls}
                  >
                    + Progetto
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
                        onClick={() => props.onMoveMenuItem(idx, -1)}
                        className={`${btnCls} px-1.5 py-1`}
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === data.menu.length - 1}
                        onClick={() => props.onMoveMenuItem(idx, 1)}
                        className={`${btnCls} px-1.5 py-1`}
                      >
                        <ArrowDown className="h-3 w-3" />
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
                        <option value="page">Pagina Custom</option>
                        <option value="project">Progetto</option>
                        <option value="tag">Filtro Tag</option>
                        <option value="url">Link Esterno</option>
                        <option value="next">Azione: Next →</option>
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

                  {item.type === 'project' && (
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Progetto di destinazione</label>
                      <select
                        className={selectCls}
                        value={item.target}
                        onChange={(e) => props.onUpdateMenuItem(idx, { target: e.target.value })}
                      >
                        {data.projects.length === 0 ? (
                          <option value="">Nessun progetto creato</option>
                        ) : (
                          data.projects.map((pr) => (
                            <option key={pr.id} value={pr.id}>
                              {pr.title}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  )}

                  {item.type === 'tag' && (
                    <div className="flex flex-col gap-1">
                      <label className={labelCls}>Tag da filtrare</label>
                      <input
                        type="text"
                        list="menu-tags-datalist"
                        className={inputCls}
                        placeholder="es. fotografia"
                        value={item.target}
                        onChange={(e) => props.onUpdateMenuItem(idx, { target: e.target.value })}
                      />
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

          {/* TAB 4: BIO, CV, HOME & FOOTER */}
          {activeTab === 'bio' && (
            <>
              <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                <div className="text-xs font-semibold">Foto Ritratto / Studio (Chi sono)</div>
                <select
                  className={selectCls}
                  value={data.bio.showPortrait !== false ? 'true' : 'false'}
                  onChange={(e) => props.onUpdateBio({ showPortrait: e.target.value === 'true' })}
                >
                  <option value="true">Mostra Foto</option>
                  <option value="false">Nascondi Foto</option>
                </select>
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
                <div className="text-xs font-semibold">Intestazione Home Page</div>
                <ImageControl
                  label="Immagine Copertina Home"
                  value={data.home.heroImageUrl}
                  maxDimension={1600}
                  onChangeUrl={(url) => props.onUpdateHome({ heroImageUrl: url })}
                  onOpenLibrary={() =>
                    props.onOpenMediaLibrary((url) => props.onUpdateHome({ heroImageUrl: url }))
                  }
                  onNotify={props.onNotify}
                />
                <AspectSelect
                  label="Adattamento Box Copertina"
                  value={data.home.heroAspect || 'auto'}
                  onChange={(val) => props.onUpdateHome({ heroAspect: val })}
                />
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
                    <label className={labelCls}>Pulsante Principale</label>
                    <input
                      type="text"
                      className={inputCls}
                      value={data.home.ctaText}
                      onChange={(e) => props.onUpdateHome({ ctaText: e.target.value })}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Pulsante Secondario</label>
                    <input
                      type="text"
                      className={inputCls}
                      placeholder="Vuoto = nascondi"
                      value={data.home.secondaryCtaText ?? 'Chi sono & CV'}
                      onChange={(e) => props.onUpdateHome({ secondaryCtaText: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2 border-t border-neutral-200 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-neutral-700">
                      Bottoni Aggiuntivi Home ({(data.home.extraButtons || []).length})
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
                        <button
                          type="button"
                          onClick={() => props.onRemoveHomeExtraButton(idx)}
                          className={`${btnDangerCls} px-1 py-0.5`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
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
              </div>

              <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                <div className="text-xs font-semibold">Footer, Indice &amp; Identità Sito</div>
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
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Titolo Indice</label>
                    <input
                      type="text"
                      className={inputCls}
                      value={data.indexTitle ?? 'Progetti'}
                      onChange={(e) => props.onUpdateGlobal({ indexTitle: e.target.value })}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Testo Indice Vuoto</label>
                    <input
                      type="text"
                      className={inputCls}
                      value={data.indexEmptyText ?? 'Nessun progetto pubblicato ancora.'}
                      onChange={(e) => props.onUpdateGlobal({ indexEmptyText: e.target.value })}
                    />
                  </div>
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

          {/* TAB 5: STILE */}
          {activeTab === 'style' && (() => {
            const resolved = resolveThemeColors(data.theme, THEME_PRESETS);
            return (
              <>
                <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                  <div className="text-xs font-semibold">1. Tema Base</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      Object.entries(THEME_PRESETS) as Array<[ColorScheme, typeof THEME_PRESETS.white]>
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
                  <div className="text-xs font-semibold">2. Colore Accento (Bottoni, Link, Simboli)</div>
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
                    <span className="text-xs font-semibold">3. Sfondo &amp; Testo Personalizzati</span>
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

                <div className="flex flex-col gap-2 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                  <div className="text-xs font-semibold">4. Tipografia Principale</div>
                  <select
                    className={selectCls}
                    value={data.theme.fontFamily}
                    onChange={(e) =>
                      props.onUpdateTheme({ fontFamily: e.target.value as FontFamilyPreset })
                    }
                  >
                    {(
                      Object.entries(FONT_PRESETS) as Array<[FontFamilyPreset, typeof FONT_PRESETS.sans]>
                    ).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                  <div className="text-xs font-semibold">5. Griglia Progetti &amp; Box Miniature</div>
                  <select
                    className={selectCls}
                    value={data.theme.gridLayout}
                    onChange={(e) =>
                      props.onUpdateTheme({ gridLayout: e.target.value as GridLayoutPreset })
                    }
                  >
                    <option value="cols-4">Griglia 4 Colonne</option>
                    <option value="cols-3">Griglia 3 Colonne</option>
                    <option value="cols-2">Griglia 2 Colonne</option>
                    <option value="list">Lista Minimal</option>
                  </select>
                  <AspectSelect
                    label="Box Miniature Indice"
                    value={data.theme.thumbAspect || 'auto'}
                    onChange={(val) => props.onUpdateTheme({ thumbAspect: val })}
                  />
                </div>

                <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                  <div className="text-xs font-semibold">6. Layout Home &amp; Contenitore</div>
                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Impaginazione Home Page</label>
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
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className={labelCls}>Larghezza Contenitore</label>
                    <select
                      className={selectCls}
                      value={data.theme.maxWidth}
                      onChange={(e) =>
                        props.onUpdateTheme({ maxWidth: e.target.value as MaxWidthPreset })
                      }
                    >
                      <option value="880px">Compatta (880px)</option>
                      <option value="1040px">Standard (1040px)</option>
                      <option value="1280px">Ampia (1280px)</option>
                    </select>
                  </div>
                </div>
              </>
            );
          })()}

          {/* TAB 6: DRIVE AUTOSAVE & ESPORTAZIONE ZIP */}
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

              <div className="flex flex-col gap-2.5 rounded-md border border-blue-200 bg-blue-50/70 p-3.5">
                <div className="text-xs font-semibold text-neutral-900">
                  1. Pubblica su GitHub Pages — File Unico (più veloce)
                </div>
                <p className="text-[11.5px] leading-relaxed text-neutral-600">
                  Scarica un unico <code>index.html</code> pubblico con tutte le immagini già
                  incorporate (senza editor e senza bozze). Su GitHub fai{' '}
                  <strong>Add file → Upload files</strong>, carica <code>index.html</code> e attiva{' '}
                  <strong>Settings → Pages → Branch: main</strong>.
                </p>
                <button type="button" onClick={props.onExportSingleHtml} className={btnPrimaryCls}>
                  <Download className="h-3.5 w-3.5" />
                  <span>Scarica index.html tutto-incluso</span>
                </button>
              </div>

              <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                <div className="text-xs font-semibold text-neutral-900">
                  2. Pacchetto ZIP con cartella assets/
                </div>
                <p className="text-[11.5px] leading-relaxed text-neutral-600">
                  Ideale se hai molte foto: decomprimi lo ZIP e carica insieme{' '}
                  <code>index.html</code>, la cartella <code>assets/</code> e <code>.nojekyll</code>{' '}
                  nel repository GitHub.
                </p>
                <button type="button" onClick={props.onExportZip} className={btnCls}>
                  <Download className="h-3.5 w-3.5" />
                  <span>Scarica portfolio-sito.zip</span>
                </button>
              </div>

              <div className="flex flex-col gap-2.5 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <HardDrive className="h-3.5 w-3.5 text-neutral-500" />
                  <span>3. IndexedDB &amp; Backup (.json)</span>
                </div>
                <p className="text-xs text-neutral-600 tabular-nums">
                  Spazio locale usato: <strong>{stats.totalMB} MB</strong> ({stats.imageCount}{' '}
                  immagini compresse).
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={props.onExportJson} className={btnCls}>
                    Scarica Backup (.json)
                  </button>
                  <label className={`${btnCls} cursor-pointer`}>
                    Carica Backup (.json)
                    <input
                      type="file"
                      accept=".json"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) props.onImportJson(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-col gap-2 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                <div className="text-xs font-semibold">4. Ripristino Pulito</div>
                <button type="button" onClick={props.onResetDefaults} className={btnDangerCls}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Ripristina Stato Iniziale Pulito</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-neutral-200 bg-neutral-50 px-4 py-3">
          <span className="truncate text-[11px] text-neutral-500">{lastSaveLabel}</span>
          <button type="button" onClick={props.onExportZip} className={btnPrimaryCls}>
            <Download className="h-3.5 w-3.5" />
            <span>Esporta ZIP</span>
          </button>
        </div>
      </aside>
    </>
  );
};
