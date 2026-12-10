import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Camera,
  Copy,
  GripVertical,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  ActionButtonItem,
  AlignOption,
  AppView,
  AspectPreset,
  BlockOwnerKind,
  ContentBlock,
  DividerStyle,
  ExtendedAlignOption,
  NewBlockPreset,
  PortfolioData,
} from '../types/portfolio';
import {
  createContainerColumn,
  parseVideoEmbed,
  safeUrl,
  shiftAlignHorizontal,
} from '../utils/helpers';
import { ActionButtonRenderer, InlineButtonsRow } from './ActionButton';
import { CaseStudyWidgetRenderer } from './CaseStudyWidgetRenderer';
import { CodeWidgetRenderer } from './CodeWidgetRenderer';
import { ContainerWidgetRenderer } from './ContainerWidgetRenderer';
import { EditableText } from './EditableText';
import {
  AccordionWidgetRenderer,
  BlockSurfaceWrapper,
  FormWidgetRenderer,
  GalleryWidgetRenderer,
  HeadingWidgetRenderer,
  MapWidgetRenderer,
  RichTextWidgetRenderer,
  TabsWidgetRenderer,
} from './WidgetRenderers';

export interface QuickUploadRequest {
  kind:
    | 'single'
    | 'pair'
    | 'grid'
    | 'gallery'
    | 'container'
    | 'caseStudy'
    | 'bioPortrait'
    | 'homeHero'
    | 'footerImage';
  targetKind?: BlockOwnerKind;
  ownerIdx?: number;
  blockIdx?: number;
  subIdx?: number;
  containerColIdx?: number;
  childBlockIdx?: number;
}

interface PortfolioStageProps {
  data: PortfolioData;
  view: AppView;
  projectIndex: number;
  customPageIndex: number;
  canEdit: boolean;
  selectedBlockIndex: number | null;
  onSelectBlock: (blockIdx: number) => void;
  onFocusBlockInCms: (kind: BlockOwnerKind, blockIdx: number) => void;
  onOpenProject: (idx: number) => void;
  onOpenPage: (idx: number) => void;
  onOpenInfo: () => void;
  onNavigateHash: (hash: string) => void;
  onOpenLightbox: (src: string) => void;
  onQuickUpload: (req: QuickUploadRequest) => void;
  onUpdateHomeField: (patch: Partial<PortfolioData['home']>) => void;
  onUpdateHomeExtraButton: (btnIdx: number, patch: Partial<ActionButtonItem>) => void;
  onMoveHomeExtraButton: (btnIdx: number, dir: -1 | 1) => void;
  onAddHomeExtraButton: () => void;
  onUpdateBioField: (patch: Partial<PortfolioData['bio']>) => void;
  onUpdateBioParagraph: (idx: number, value: string) => void;
  onUpdateContact: (cIdx: number, field: 'label' | 'value' | 'href', value: string) => void;
  onUpdateCvSectionTitle: (sIdx: number, value: string) => void;
  onUpdateCvItem: (sIdx: number, iIdx: number, field: 'period' | 'role' | 'org', value: string) => void;
  onUpdateOwnerField: (
    kind: 'project' | 'page',
    idx: number,
    field: 'title' | 'meta' | 'description',
    value: string
  ) => void;
  onUpdateBlockField: (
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
  onUpdateButtonItem: (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    btnIdx: number,
    patch: Partial<ActionButtonItem>
  ) => void;
  onMoveButtonInBlock: (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blockIdx: number,
    btnIdx: number,
    dir: -1 | 1
  ) => void;
  onAddButtonToBlock: (kind: BlockOwnerKind, ownerIdx: number, blockIdx: number) => void;
  onSetGridCols: (kind: BlockOwnerKind, ownerIdx: number, blockIdx: number, cols: string) => void;
  onDuplicateBlock: (kind: BlockOwnerKind, ownerIdx: number, blockIdx: number) => void;
  onMoveBlock: (kind: BlockOwnerKind, ownerIdx: number, blockIdx: number, dir: -1 | 1) => void;
  onReorderBlocks: (
    kind: BlockOwnerKind,
    ownerIdx: number,
    fromIdx: number,
    toIdx: number
  ) => void;
  onRemoveBlock: (kind: BlockOwnerKind, ownerIdx: number, blockIdx: number) => void;
  onAddBlock: (kind: BlockOwnerKind, ownerIdx: number, preset: NewBlockPreset) => void;
}

const ALIGN_CLASS: Record<AlignOption, string> = {
  left: 'mr-auto ml-0',
  center: 'mx-auto',
  right: 'ml-auto mr-0',
};

const TEXT_ALIGN_CLASS: Record<AlignOption, string> = {
  left: 'mr-auto ml-0 text-left',
  center: 'mx-auto text-center',
  right: 'ml-auto mr-0 text-right',
};

const FLEX_JUSTIFY_CLASS: Record<ExtendedAlignOption, string> = {
  left: 'justify-start',
  center: 'justify-center',
  right: 'justify-end',
  justify: 'justify-between',
};

export { getButtonInlineStyle } from './ActionButton';

const MediaFrameVisual: React.FC<{
  imageUrl?: string;
  fallbackSvg?: string;
  alt: string;
  canEdit: boolean;
  aspect?: AspectPreset;
  maxHeight?: string;
  imgFit?: 'cover' | 'contain';
  onQuickUpload: () => void;
  onOpenLightbox: (src: string) => void;
  extraOverlay?: React.ReactNode;
  className?: string;
}> = ({
  imageUrl,
  fallbackSvg,
  alt,
  canEdit,
  aspect = 'auto',
  maxHeight,
  imgFit = 'cover',
  onQuickUpload,
  onOpenLightbox,
  extraOverlay,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const cleanUrl = safeUrl(imageUrl);

  useEffect(() => {
    setImgError(false);
  }, [cleanUrl]);

  const showImage = Boolean(cleanUrl && !imgError);
  const hasFixedAspect = Boolean(aspect && aspect !== 'auto');
  const hasMaxH = Boolean(maxHeight && Number(maxHeight) > 0);
  const isAdaptive = !hasFixedAspect && !hasMaxH;

  const frameStyle: React.CSSProperties = {
    backgroundColor: 'var(--surface-color)',
    borderColor: 'var(--border-color)',
    aspectRatio: hasFixedAspect ? aspect : undefined,
  };

  const imgStyle: React.CSSProperties = isAdaptive
    ? { width: '100%', height: 'auto', display: 'block' }
    : {
        width: '100%',
        height: hasMaxH ? `${Number(maxHeight)}px` : '100%',
        objectFit: imgFit,
        display: 'block',
      };

  return (
    <div
      className={`group/frame relative w-full overflow-hidden rounded-[4px] border ${className}`}
      style={frameStyle}
    >
      {canEdit && (
        <div className="pointer-events-none absolute right-2 top-2 z-20 flex flex-wrap items-center justify-end gap-1 opacity-0 transition-opacity duration-150 group-hover/frame:pointer-events-auto group-hover/frame:opacity-100">
          {extraOverlay}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickUpload();
            }}
            className="inline-flex items-center gap-1 rounded bg-neutral-900/90 px-2 py-1 text-[10.5px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-blue-600"
          >
            <Camera className="h-3 w-3" />
            <span>Foto</span>
          </button>
        </div>
      )}

      {showImage ? (
        <img
          src={cleanUrl}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          onClick={() => {
            if (!canEdit) onOpenLightbox(cleanUrl);
          }}
          style={imgStyle}
          className={`transition-transform duration-300 ${
            !canEdit ? 'cursor-zoom-in group-hover/frame:scale-[1.008]' : ''
          }`}
        />
      ) : fallbackSvg ? (
        <div
          className="w-full [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
          dangerouslySetInnerHTML={{ __html: fallbackSvg }}
        />
      ) : (
        <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 p-6 text-center">
          <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            {alt || 'Spazio Immagine'}
          </span>
          {canEdit && (
            <button
              type="button"
              onClick={onQuickUpload}
              className="rounded border px-3 py-1.5 text-xs transition-colors hover:border-blue-600 hover:text-blue-600"
              style={{ borderColor: 'var(--border-color)' }}
            >
              Carica immagine
            </button>
          )}
        </div>
      )}
    </div>
  );
};

const PRESET_BUTTONS: Array<{ preset: NewBlockPreset; label: string }> = [
  { preset: 'container1', label: 'Contenitore / Box' },
  { preset: 'container2', label: 'Box 2 Colonne' },
  { preset: 'container3', label: 'Box 3 Colonne' },
  { preset: 'caseStudy', label: 'Caso Studio (Accordion / Modale)' },
  { preset: 'code', label: 'Box Codice' },
  { preset: 'heading', label: 'Titolo (H1–H6)' },
  { preset: 'text', label: 'Paragrafo' },
  { preset: 'single', label: 'Immagine' },
  { preset: 'gallery', label: 'Galleria' },
  { preset: 'carousel', label: 'Carosello' },
  { preset: 'video', label: 'Video' },
  { preset: 'buttons', label: 'Pulsante' },
  { preset: 'spacer', label: 'Divisore / Spazio' },
  { preset: 'symbol', label: 'Simbolo ✦' },
  { preset: 'accordion', label: 'Fisarmonica / FAQ' },
  { preset: 'tabs', label: 'Schede / Tabs' },
  { preset: 'map', label: 'Mappa' },
  { preset: 'form', label: 'Modulo Contatti' },
  { preset: 'pair', label: '2 Foto' },
  { preset: 'grid3', label: '3 Colonne' },
  { preset: 'grid4', label: '4 Colonne' },
  { preset: 'textImage', label: 'Testo + Foto' },
  { preset: 'callout', label: 'Box Link' },
];

export const PortfolioStage: React.FC<PortfolioStageProps> = ({
  data,
  view,
  projectIndex,
  customPageIndex,
  canEdit,
  selectedBlockIndex,
  onSelectBlock,
  onFocusBlockInCms,
  onOpenProject,
  onOpenPage,
  onOpenInfo,
  onNavigateHash,
  onOpenLightbox,
  onQuickUpload,
  onUpdateHomeField,
  onUpdateHomeExtraButton,
  onMoveHomeExtraButton,
  onAddHomeExtraButton,
  onUpdateBioField,
  onUpdateBioParagraph,
  onUpdateContact,
  onUpdateCvSectionTitle,
  onUpdateCvItem,
  onUpdateOwnerField,
  onUpdateBlockField,
  onUpdatePairItem,
  onMovePairItem,
  onUpdateGridItem,
  onMoveGridItem,
  onUpdateButtonItem,
  onMoveButtonInBlock,
  onAddButtonToBlock,
  onSetGridCols,
  onDuplicateBlock,
  onMoveBlock,
  onReorderBlocks,
  onRemoveBlock,
  onAddBlock,
}) => {
  // Dragging is ONLY armed when the user grabs the ⋮⋮ grip handle — never conflicts with text selection
  const [armedDragIdx, setArmedDragIdx] = useState<number | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const sectionGap = data.theme.sectionGap ?? 24;
  const defaultColumnGap = `${data.theme.columnGap ?? 16}px`;
  const pageBottomGap = data.theme.pageBottomGap ?? 40;

  // Shared modular blocks stream (used on Home, Custom Pages, and Projects)
  const renderBlocksStream = (
    kind: BlockOwnerKind,
    ownerIdx: number,
    blocks: ContentBlock[],
    ownerTitle: string
  ) => (
    <>
      <section
        className="flex flex-col"
        style={{ gap: `${sectionGap}px` }}
        aria-label="Contenuti della pagina"
      >
        {(blocks || []).map((block, bIdx) => {
          const isSelected = canEdit && selectedBlockIndex === bIdx;
          const isDragging = draggingIdx === bIdx;
          const isDragOver = dragOverIdx === bIdx && draggingIdx !== null && draggingIdx !== bIdx;

          const hasHorizontalAlign =
            block.type === 'container' ||
            block.type === 'caseStudy' ||
            block.type === 'code' ||
            block.type === 'heading' ||
            block.type === 'single' ||
            block.type === 'text' ||
            block.type === 'video' ||
            block.type === 'buttons' ||
            block.type === 'spacer' ||
            block.type === 'accordion' ||
            block.type === 'tabs' ||
            block.type === 'map' ||
            block.type === 'form' ||
            block.type === 'callout';

          const currentAlign: ExtendedAlignOption =
            hasHorizontalAlign && 'align' in block && block.align
              ? block.align
              : block.type === 'spacer'
              ? 'center'
              : 'left';

          const handleHorizontalShift = (dir: -1 | 1) => {
            if (hasHorizontalAlign) {
              const nextAlign = shiftAlignHorizontal(
                currentAlign,
                dir,
                block.type === 'spacer' ? 'center' : 'left'
              );
              onUpdateBlockField(kind, ownerIdx, bIdx, { align: nextAlign } as Partial<ContentBlock>);
            } else if (block.type === 'pair') {
              onMovePairItem(kind, ownerIdx, bIdx, 0, 1);
            } else if (block.type === 'grid' && block.items.length > 1) {
              // Rotate columns left/right
              const items = [...block.items];
              if (dir === -1) {
                const first = items.shift();
                if (first) items.push(first);
              } else {
                const last = items.pop();
                if (last) items.unshift(last);
              }
              onUpdateBlockField(kind, ownerIdx, bIdx, { items } as Partial<ContentBlock>);
            } else if (block.type === 'gallery' && block.items.length > 1) {
              const items = [...block.items];
              if (dir === -1) {
                const first = items.shift();
                if (first) items.push(first);
              } else {
                const last = items.pop();
                if (last) items.unshift(last);
              }
              onUpdateBlockField(kind, ownerIdx, bIdx, { items } as Partial<ContentBlock>);
            }
          };

          return (
            <div
              key={bIdx}
              draggable={canEdit && armedDragIdx === bIdx}
              onClick={() => {
                if (canEdit) onSelectBlock(bIdx);
              }}
              onDragStart={(e) => {
                if (!canEdit || armedDragIdx !== bIdx) {
                  e.preventDefault();
                  return;
                }
                setDraggingIdx(bIdx);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e) => {
                if (draggingIdx === null) return;
                e.preventDefault();
                setDragOverIdx(bIdx);
              }}
              onDragLeave={() => {
                if (dragOverIdx === bIdx) setDragOverIdx(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (draggingIdx !== null && draggingIdx !== bIdx) {
                  onReorderBlocks(kind, ownerIdx, draggingIdx, bIdx);
                }
                setDraggingIdx(null);
                setDragOverIdx(null);
                setArmedDragIdx(null);
              }}
              onDragEnd={() => {
                setDraggingIdx(null);
                setDragOverIdx(null);
                setArmedDragIdx(null);
              }}
              className={`group/sec relative w-full rounded-[4px] transition-all ${
                canEdit
                  ? isSelected
                    ? 'p-1 outline-2 outline-offset-[4px] outline-blue-600'
                    : 'p-1 outline-1 outline-dashed outline-offset-[4px] outline-neutral-300 hover:outline-[1.5px] hover:outline-solid hover:outline-blue-600'
                  : ''
              } ${isDragging ? 'opacity-40' : ''} ${
                isDragOver ? 'outline-2 outline-blue-600' : ''
              }`}
            >
              {/* Floating Section Handle Bar with 4-way movement (↑ ↓ ← →) & Quick Size */}
              {canEdit && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute -top-7 left-1/2 z-40 -translate-x-1/2 items-center gap-0.5 whitespace-nowrap rounded-t-[4px] bg-blue-600 px-2 py-1 text-[11px] text-white shadow-md ${
                    isSelected ? 'inline-flex' : 'hidden group-hover/sec:inline-flex'
                  }`}
                >
                  <span
                    onMouseDown={() => setArmedDragIdx(bIdx)}
                    onMouseUp={() => setArmedDragIdx(null)}
                    title="Trascina per riordinare la sezione"
                    className="inline-flex cursor-grab items-center gap-1 rounded px-1 py-0.5 font-medium select-none hover:bg-white/20 active:cursor-grabbing"
                  >
                    <GripVertical className="h-3 w-3" />
                    <span>#{bIdx + 1}</span>
                  </span>

                  {(block.type === 'container' ||
                    block.type === 'caseStudy' ||
                    block.type === 'code' ||
                    block.type === 'heading' ||
                    block.type === 'single' ||
                    block.type === 'text' ||
                    block.type === 'video' ||
                    block.type === 'accordion' ||
                    block.type === 'tabs' ||
                    block.type === 'map' ||
                    block.type === 'form' ||
                    block.type === 'callout') && (
                    <>
                      <span className="mx-0.5 text-white/40">|</span>
                      {(['33%', '50%', '75%', '100%'] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          title={`Larghezza ${w}`}
                          onClick={() =>
                            onUpdateBlockField(kind, ownerIdx, bIdx, {
                              width: w,
                            } as Partial<ContentBlock>)
                          }
                          className={`rounded px-1 py-0.5 text-[10.5px] hover:bg-white/20 ${
                            (block.width || '100%') === w ? 'bg-white/25 font-semibold' : ''
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </>
                  )}

                  {block.type === 'caseStudy' && (
                    <>
                      <span className="mx-0.5 text-white/40">|</span>
                      {(
                        [
                          ['accordion', 'Accordion'],
                          ['modal', 'Modale'],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() =>
                            onUpdateBlockField(kind, ownerIdx, bIdx, { openMode: mode })
                          }
                          className={`rounded px-1.5 py-0.5 text-[10.5px] hover:bg-white/20 ${
                            (block.openMode || 'accordion') === mode
                              ? 'bg-white/25 font-semibold'
                              : ''
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </>
                  )}

                  {block.type === 'code' && (
                    <>
                      <span className="mx-0.5 text-white/40">|</span>
                      {(
                        [
                          ['dark', 'Scuro'],
                          ['light', 'Chiaro'],
                        ] as const
                      ).map(([th, label]) => (
                        <button
                          key={th}
                          type="button"
                          onClick={() =>
                            onUpdateBlockField(kind, ownerIdx, bIdx, { theme: th })
                          }
                          className={`rounded px-1.5 py-0.5 text-[10.5px] hover:bg-white/20 ${
                            (block.theme || 'dark') === th ? 'bg-white/25 font-semibold' : ''
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </>
                  )}

                  {block.type === 'container' && (
                    <>
                      <span className="mx-0.5 text-white/40">|</span>
                      {[
                        { label: '1 Box', cols: '1fr', count: 1 },
                        { label: '2 Box', cols: '1fr 1fr', count: 2 },
                        { label: '3 Box', cols: '1fr 1fr 1fr', count: 3 },
                        { label: '4 Box', cols: '1fr 1fr 1fr 1fr', count: 4 },
                      ].map((opt) => (
                        <button
                          key={opt.cols}
                          type="button"
                          onClick={() => {
                            const nextCols = [...(block.columns || [])];
                            while (nextCols.length < opt.count) {
                              nextCols.push(createContainerColumn(nextCols.length + 1, true));
                            }
                            onUpdateBlockField(kind, ownerIdx, bIdx, {
                              cols: opt.cols,
                              columns: nextCols.slice(0, opt.count),
                            });
                          }}
                          className={`rounded px-1 py-0.5 text-[10.5px] hover:bg-white/20 ${
                            (block.columns || []).length === opt.count
                              ? 'bg-white/25 font-semibold'
                              : ''
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </>
                  )}

                  {block.type === 'buttons' && (
                    <>
                      <span className="mx-0.5 text-white/40">|</span>
                      <button
                        type="button"
                        title="Aggiungi bottone"
                        onClick={() => onAddButtonToBlock(kind, ownerIdx, bIdx)}
                        className="rounded bg-white/20 px-1.5 py-0.5 font-medium hover:bg-white/30"
                      >
                        + Bottone
                      </button>
                    </>
                  )}

                  {block.type === 'grid' && (
                    <>
                      <span className="mx-0.5 text-white/40">|</span>
                      {[
                        { label: '2 Col', val: '1fr 1fr' },
                        { label: '3 Col', val: '1fr 1fr 1fr' },
                        { label: '4 Col', val: '1fr 1fr 1fr 1fr' },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => onSetGridCols(kind, ownerIdx, bIdx, opt.val)}
                          className={`rounded px-1 py-0.5 text-[10.5px] hover:bg-white/20 ${
                            block.cols === opt.val ? 'bg-white/25 font-semibold' : ''
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </>
                  )}

                  <span className="mx-0.5 text-white/40">|</span>
                  <button
                    type="button"
                    title="Sposta a sinistra"
                    disabled={hasHorizontalAlign && currentAlign === 'left'}
                    onClick={() => handleHorizontalShift(-1)}
                    className="rounded p-0.5 hover:bg-white/20 disabled:opacity-35"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="Sposta a destra"
                    disabled={hasHorizontalAlign && currentAlign === 'right'}
                    onClick={() => handleHorizontalShift(1)}
                    className="rounded p-0.5 hover:bg-white/20 disabled:opacity-35"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="Sposta in alto"
                    disabled={bIdx === 0}
                    onClick={() => onMoveBlock(kind, ownerIdx, bIdx, -1)}
                    className="rounded p-0.5 hover:bg-white/20 disabled:opacity-35"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="Sposta in basso"
                    disabled={bIdx === blocks.length - 1}
                    onClick={() => onMoveBlock(kind, ownerIdx, bIdx, 1)}
                    className="rounded p-0.5 hover:bg-white/20 disabled:opacity-35"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>

                  <span className="mx-0.5 text-white/40">|</span>
                  <button
                    type="button"
                    title="Duplica sezione"
                    onClick={() => onDuplicateBlock(kind, ownerIdx, bIdx)}
                    className="rounded p-0.5 hover:bg-white/20"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="Proprietà nell'Inspector"
                    onClick={() => onFocusBlockInCms(kind, bIdx)}
                    className="rounded p-0.5 hover:bg-white/20"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="Elimina sezione"
                    onClick={() => onRemoveBlock(kind, ownerIdx, bIdx)}
                    className="rounded p-0.5 text-red-100 hover:bg-red-500/80 hover:text-white"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              )}

              {/* Block Renderers wrapped inside unified Surface (Style + Advanced + Motion + Responsive) */}
              <BlockSurfaceWrapper block={block} canEdit={canEdit}>
              {block.type === 'container' && (
                <ContainerWidgetRenderer
                  block={block}
                  kind={kind}
                  ownerIdx={ownerIdx}
                  blockIdx={bIdx}
                  ownerTitle={ownerTitle}
                  canEdit={canEdit}
                  onUpdateColumns={(columns) =>
                    onUpdateBlockField(kind, ownerIdx, bIdx, { columns })
                  }
                  onOpenLightbox={onOpenLightbox}
                  onNavigateHash={onNavigateHash}
                  onQuickUploadChild={({ colIdx, childIdx, subIdx }) =>
                    onQuickUpload({
                      kind: 'container',
                      targetKind: kind,
                      ownerIdx,
                      blockIdx: bIdx,
                      containerColIdx: colIdx,
                      childBlockIdx: childIdx,
                      subIdx: subIdx ?? 0,
                    })
                  }
                  onFocusInspector={() => onFocusBlockInCms(kind, bIdx)}
                />
              )}

              {block.type === 'caseStudy' && (
                <CaseStudyWidgetRenderer
                  block={block}
                  canEdit={canEdit}
                  onUpdateItems={(items) =>
                    onUpdateBlockField(kind, ownerIdx, bIdx, { items })
                  }
                  onQuickUploadItem={(itemIdx) =>
                    onQuickUpload({
                      kind: 'caseStudy',
                      targetKind: kind,
                      ownerIdx,
                      blockIdx: bIdx,
                      subIdx: itemIdx,
                    })
                  }
                  onOpenLightbox={onOpenLightbox}
                  onNavigateHash={onNavigateHash}
                />
              )}

              {block.type === 'code' && (
                <CodeWidgetRenderer
                  block={block}
                  canEdit={canEdit}
                  onUpdate={(patch) => onUpdateBlockField(kind, ownerIdx, bIdx, patch)}
                />
              )}

              {block.type === 'heading' && (
                <HeadingWidgetRenderer
                  block={block}
                  canEdit={canEdit}
                  onUpdateText={(v) => onUpdateBlockField(kind, ownerIdx, bIdx, { text: v })}
                  onNavigateHash={onNavigateHash}
                />
              )}

              {block.type === 'single' && (
                <figure
                  className={`w-full ${ALIGN_CLASS[block.align || 'left']}`}
                  style={{ maxWidth: block.width || '100%' }}
                >
                  <MediaFrameVisual
                    imageUrl={block.imageUrl}
                    fallbackSvg={block.svg}
                    alt={block.caption || ownerTitle}
                    canEdit={canEdit}
                    aspect={block.aspect || 'auto'}
                    maxHeight={block.maxHeight}
                    imgFit={block.imgFit}
                    onQuickUpload={() =>
                      onQuickUpload({
                        kind: 'single',
                        targetKind: kind,
                        ownerIdx,
                        blockIdx: bIdx,
                        subIdx: 0,
                      })
                    }
                    onOpenLightbox={onOpenLightbox}
                  />
                  {(block.caption || canEdit) && (
                    <figcaption
                      className={`mt-1.5 text-xs ${
                        block.align === 'center'
                          ? 'text-center'
                          : block.align === 'right'
                          ? 'text-right'
                          : 'text-left'
                      }`}
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <EditableText
                        as="span"
                        value={block.caption || ''}
                        placeholder={canEdit ? 'Aggiungi didascalia...' : ''}
                        editable={canEdit}
                        onCommit={(v) => onUpdateBlockField(kind, ownerIdx, bIdx, { caption: v })}
                      />
                    </figcaption>
                  )}
                </figure>
              )}

              {block.type === 'pair' && (
                <div
                  className={`responsive-split ${
                    block.layout?.direction === 'column'
                      ? 'flex flex-col'
                      : 'grid grid-cols-1 md:grid-cols-2'
                  }`}
                  style={{
                    gridTemplateColumns:
                      block.layout?.direction !== 'column' &&
                      typeof window !== 'undefined' &&
                      window.innerWidth >= 768
                        ? block.ratio || '1fr 1fr'
                        : undefined,
                    gap: block.gap ?? defaultColumnGap,
                    alignItems: block.layout?.alignItems || 'start',
                    justifyContent: block.layout?.justifyContent,
                  }}
                >
                  {(block.items || []).map((item, iIdx) => (
                    <figure
                      key={iIdx}
                      className={`w-full min-w-0 ${ALIGN_CLASS[item.align || 'left']}`}
                      style={{ maxWidth: item.width || '100%' }}
                    >
                      <MediaFrameVisual
                        imageUrl={item.imageUrl}
                        fallbackSvg={item.svg}
                        alt={item.caption || ownerTitle}
                        canEdit={canEdit}
                        aspect={item.aspect || 'auto'}
                        maxHeight={item.maxHeight}
                        imgFit={item.imgFit}
                        extraOverlay={
                          <>
                            <button
                              type="button"
                              disabled={iIdx === 0}
                              title="Sposta foto a sinistra"
                              onClick={(e) => {
                                e.stopPropagation();
                                onMovePairItem(kind, ownerIdx, bIdx, iIdx, -1);
                              }}
                              className="rounded bg-neutral-900/90 p-1 text-white hover:bg-blue-600 disabled:opacity-35"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={iIdx === block.items.length - 1}
                              title="Sposta foto a destra"
                              onClick={(e) => {
                                e.stopPropagation();
                                onMovePairItem(kind, ownerIdx, bIdx, iIdx, 1);
                              }}
                              className="rounded bg-neutral-900/90 p-1 text-white hover:bg-blue-600 disabled:opacity-35"
                            >
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </>
                        }
                        onQuickUpload={() =>
                          onQuickUpload({
                            kind: 'pair',
                            targetKind: kind,
                            ownerIdx,
                            blockIdx: bIdx,
                            subIdx: iIdx,
                          })
                        }
                        onOpenLightbox={onOpenLightbox}
                      />
                      {(item.caption || canEdit) && (
                        <figcaption
                          className="mt-1.5 text-xs"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <EditableText
                            as="span"
                            value={item.caption || ''}
                            placeholder={canEdit ? 'Aggiungi didascalia...' : ''}
                            editable={canEdit}
                            onCommit={(v) =>
                              onUpdatePairItem(kind, ownerIdx, bIdx, iIdx, { caption: v })
                            }
                          />
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              )}

              {block.type === 'grid' && (
                <div
                  className={`responsive-split w-full ${
                    block.layout?.direction === 'column' ? 'flex flex-col' : 'grid'
                  }`}
                  style={{
                    gridTemplateColumns:
                      block.layout?.direction === 'column'
                        ? undefined
                        : block.cols || '1fr 1fr 1fr',
                    gap: block.gap ?? defaultColumnGap,
                    alignItems: block.layout?.alignItems || 'start',
                    justifyContent: block.layout?.justifyContent,
                  }}
                >
                  {(block.items || []).map((col, cIdx) => (
                    <div
                      key={cIdx}
                      className={`group/col relative flex min-w-0 flex-col gap-1.5 ${
                        canEdit
                          ? 'rounded p-1 outline-1 outline-dotted outline-offset-1 outline-neutral-300'
                          : ''
                      }`}
                    >
                      {canEdit && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="pointer-events-none absolute left-1.5 top-1.5 z-20 inline-flex items-center gap-0.5 rounded bg-neutral-900/90 px-1 py-0.5 text-[10px] text-white opacity-0 shadow transition-opacity group-hover/col:pointer-events-auto group-hover/col:opacity-100"
                        >
                          <button
                            type="button"
                            disabled={cIdx === 0}
                            title="Sposta colonna a sinistra"
                            onClick={() => onMoveGridItem(kind, ownerIdx, bIdx, cIdx, -1)}
                            className="rounded p-0.5 hover:bg-blue-600 disabled:opacity-35"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={cIdx === block.items.length - 1}
                            title="Sposta colonna a destra"
                            onClick={() => onMoveGridItem(kind, ownerIdx, bIdx, cIdx, 1)}
                            className="rounded p-0.5 hover:bg-blue-600 disabled:opacity-35"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      )}

                      {col.kind === 'text' ? (
                        <div className={TEXT_ALIGN_CLASS[col.align || 'left']}>
                          <EditableText
                            as="h3"
                            value={col.heading || ''}
                            placeholder={canEdit ? 'Titolo...' : ''}
                            editable={canEdit}
                            onCommit={(v) =>
                              onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, { heading: v })
                            }
                            className="mb-1 text-[17px] font-semibold tracking-[-0.015em]"
                            style={{ fontFamily: 'var(--font-display)' }}
                          />
                          <EditableText
                            as="p"
                            value={col.text || ''}
                            placeholder={canEdit ? 'Scrivi testo...' : ''}
                            editable={canEdit}
                            multiline
                            onCommit={(v) =>
                              onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, { text: v })
                            }
                            className="whitespace-pre-line text-[14px] leading-[1.7]"
                          />
                          <InlineButtonsRow
                            buttons={col.buttons}
                            align={col.align || 'left'}
                            canEdit={canEdit}
                            onChangeButtons={(buttons) =>
                              onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, { buttons })
                            }
                            onNavigateHash={onNavigateHash}
                            addLabel="+ Bottone"
                          />
                        </div>
                      ) : (
                        <div
                          className={`w-full ${ALIGN_CLASS[col.align || 'left']}`}
                          style={{ maxWidth: col.width || '100%' }}
                        >
                          <MediaFrameVisual
                            imageUrl={col.imageUrl}
                            fallbackSvg={col.svg}
                            alt={col.caption || ownerTitle}
                            canEdit={canEdit}
                            aspect={col.aspect || 'auto'}
                            maxHeight={col.maxHeight}
                            imgFit={col.imgFit}
                            onQuickUpload={() =>
                              onQuickUpload({
                                kind: 'grid',
                                targetKind: kind,
                                ownerIdx,
                                blockIdx: bIdx,
                                subIdx: cIdx,
                              })
                            }
                            onOpenLightbox={onOpenLightbox}
                          />
                          {(col.caption || canEdit) && (
                            <div
                              className="mt-1.5 text-xs"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              <EditableText
                                as="span"
                                value={col.caption || ''}
                                placeholder={canEdit ? 'Aggiungi didascalia...' : ''}
                                editable={canEdit}
                                onCommit={(v) =>
                                  onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, { caption: v })
                                }
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {block.type === 'text' && (
                <RichTextWidgetRenderer
                  block={block}
                  canEdit={canEdit}
                  onUpdateHeading={(v) => onUpdateBlockField(kind, ownerIdx, bIdx, { heading: v })}
                  onUpdateRichText={(richHtml, text) =>
                    onUpdateBlockField(kind, ownerIdx, bIdx, { richHtml, text })
                  }
                  onUpdateButtons={(buttons) =>
                    onUpdateBlockField(kind, ownerIdx, bIdx, { buttons })
                  }
                  onNavigateHash={onNavigateHash}
                />
              )}

              {block.type === 'gallery' && (
                <GalleryWidgetRenderer
                  block={block}
                  kind={kind}
                  ownerIdx={ownerIdx}
                  blockIdx={bIdx}
                  canEdit={canEdit}
                  onOpenLightbox={onOpenLightbox}
                  onQuickUploadGallery={(itemIdx) =>
                    onQuickUpload({
                      kind: 'gallery',
                      targetKind: kind,
                      ownerIdx,
                      blockIdx: bIdx,
                      subIdx: itemIdx,
                    })
                  }
                  onUpdateGalleryItem={(itemIdx, patch) => {
                    const nextItems = (block.items || []).map((it, i) =>
                      i === itemIdx ? { ...it, ...patch } : it
                    );
                    onUpdateBlockField(kind, ownerIdx, bIdx, { items: nextItems });
                  }}
                  onMoveGalleryItem={(itemIdx, dir) => {
                    const nextItems = [...(block.items || [])];
                    const target = itemIdx + dir;
                    if (target < 0 || target >= nextItems.length) return;
                    [nextItems[itemIdx], nextItems[target]] = [nextItems[target], nextItems[itemIdx]];
                    onUpdateBlockField(kind, ownerIdx, bIdx, { items: nextItems });
                  }}
                />
              )}

              {block.type === 'accordion' && (
                <AccordionWidgetRenderer
                  block={block}
                  canEdit={canEdit}
                  onUpdateItem={(idx, patch) => {
                    const nextItems = (block.items || []).map((it, i) =>
                      i === idx ? { ...it, ...patch } : it
                    );
                    onUpdateBlockField(kind, ownerIdx, bIdx, { items: nextItems });
                  }}
                />
              )}

              {block.type === 'tabs' && (
                <TabsWidgetRenderer
                  block={block}
                  canEdit={canEdit}
                  onUpdateItem={(idx, patch) => {
                    const nextItems = (block.items || []).map((it, i) =>
                      i === idx ? { ...it, ...patch } : it
                    );
                    onUpdateBlockField(kind, ownerIdx, bIdx, { items: nextItems });
                  }}
                />
              )}

              {block.type === 'map' && (
                <MapWidgetRenderer
                  block={block}
                  canEdit={canEdit}
                  onUpdateCaption={(caption) =>
                    onUpdateBlockField(kind, ownerIdx, bIdx, { caption })
                  }
                />
              )}

              {block.type === 'form' && (
                <FormWidgetRenderer
                  block={block}
                  canEdit={canEdit}
                  onUpdateField={(patch) => onUpdateBlockField(kind, ownerIdx, bIdx, patch)}
                />
              )}

              {block.type === 'buttons' && (
                <div
                  className={`flex flex-wrap gap-2.5 py-0.5 ${
                    block.layout?.direction === 'column' ? 'flex-col' : 'flex-row'
                  } ${!block.layout?.justifyContent ? FLEX_JUSTIFY_CLASS[block.align || 'left'] : ''}`}
                  style={{
                    justifyContent: block.layout?.justifyContent,
                    alignItems: block.layout?.alignItems || 'center',
                  }}
                >
                  {(block.items || []).map((btn, btnIdx) => (
                    <ActionButtonRenderer
                      key={btn.id || btnIdx}
                      btn={btn}
                      canEdit={canEdit}
                      fullWidth={block.align === 'justify'}
                      canMoveLeft={btnIdx > 0}
                      canMoveRight={btnIdx < (block.items || []).length - 1}
                      onMoveLeft={() => onMoveButtonInBlock(kind, ownerIdx, bIdx, btnIdx, -1)}
                      onMoveRight={() => onMoveButtonInBlock(kind, ownerIdx, bIdx, btnIdx, 1)}
                      onCommitLabel={(val) =>
                        onUpdateButtonItem(kind, ownerIdx, bIdx, btnIdx, { label: val })
                      }
                      onNavigateHash={onNavigateHash}
                    />
                  ))}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddButtonToBlock(kind, ownerIdx, bIdx);
                      }}
                      className="inline-flex items-center gap-1 rounded-[4px] border border-dashed border-blue-400 px-3 py-1.5 text-[11.5px] font-medium text-blue-600 transition-colors hover:bg-blue-50 whitespace-nowrap"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Aggiungi</span>
                    </button>
                  )}
                </div>
              )}

              {block.type === 'video' && (
                <figure
                  className={`w-full ${ALIGN_CLASS[block.align || 'left']}`}
                  style={{ maxWidth: block.width || '100%' }}
                >
                  {(() => {
                    const embed = parseVideoEmbed(block.videoUrl);
                    if (!embed) {
                      return (
                        <div
                          className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-[4px] border bg-neutral-950 p-6 text-center text-neutral-400"
                          style={{ borderColor: 'var(--border-color)' }}
                        >
                          <Play className="h-6 w-6 opacity-70" />
                          <span className="text-xs font-medium text-neutral-300">Blocco Video</span>
                          <span className="text-[11.5px]">
                            Incolla un link YouTube, Vimeo o MP4 nell&apos;Inspector
                          </span>
                        </div>
                      );
                    }
                    if (embed.kind === 'video') {
                      return (
                        <div
                          className="relative aspect-video w-full overflow-hidden rounded-[4px] border bg-black"
                          style={{ borderColor: 'var(--border-color)' }}
                        >
                          <video
                            src={embed.src}
                            controls
                            autoPlay={Boolean(block.autoplay)}
                            muted={Boolean(block.muted || block.autoplay)}
                            loop={Boolean(block.loop)}
                            playsInline
                            className="absolute inset-0 h-full w-full"
                          />
                        </div>
                      );
                    }
                    return (
                      <div
                        className="relative aspect-video w-full overflow-hidden rounded-[4px] border bg-black"
                        style={{ borderColor: 'var(--border-color)' }}
                      >
                        <iframe
                          src={embed.src}
                          title={block.caption || 'Video'}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          loading="lazy"
                          className="absolute inset-0 h-full w-full border-0"
                        />
                      </div>
                    );
                  })()}
                  {(block.caption || canEdit) && (
                    <figcaption
                      className="mt-1.5 text-xs"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <EditableText
                        as="span"
                        value={block.caption || ''}
                        placeholder={canEdit ? 'Aggiungi didascalia...' : ''}
                        editable={canEdit}
                        onCommit={(v) => onUpdateBlockField(kind, ownerIdx, bIdx, { caption: v })}
                      />
                    </figcaption>
                  )}
                </figure>
              )}

              {block.type === 'spacer' && (() => {
                const styleKind: DividerStyle =
                  block.lineStyle || (block.showLine ? 'solid' : 'none');
                const lineColor = block.useAccentColor
                  ? 'var(--accent-color)'
                  : 'var(--border-color)';
                const symbolColor = block.useAccentColor
                  ? 'var(--accent-color)'
                  : 'var(--text-secondary)';
                const align = block.align || 'center';

                return (
                  <div
                    className={`flex w-full items-center ${FLEX_JUSTIFY_CLASS[align]}`}
                    style={{ minHeight: `${Number(block.height) || 32}px` }}
                  >
                    {styleKind === 'solid' && (
                      <div className="h-px w-full" style={{ backgroundColor: lineColor }} />
                    )}
                    {styleKind === 'dashed' && (
                      <div
                        className="w-full border-t border-dashed"
                        style={{ borderColor: lineColor }}
                      />
                    )}
                    {styleKind === 'dotted' && (
                      <div
                        className="w-full border-t border-dotted"
                        style={{ borderColor: lineColor }}
                      />
                    )}
                    {styleKind === 'double' && (
                      <div
                        className="h-[4px] w-full border-y"
                        style={{ borderColor: lineColor }}
                      />
                    )}
                    {styleKind === 'short' && (
                      <div className="h-[1.5px] w-20" style={{ backgroundColor: lineColor }} />
                    )}
                    {styleKind === 'symbol' && (
                      <div className="flex w-full items-center gap-4">
                        {block.showLine !== false && align !== 'left' && (
                          <div
                            className="h-px flex-1"
                            style={{ backgroundColor: 'var(--border-color)' }}
                          />
                        )}
                        <div
                          className="inline-flex items-center gap-2 text-sm tracking-[0.22em]"
                          style={{ color: symbolColor }}
                        >
                          <EditableText
                            as="span"
                            value={block.symbol || '✦'}
                            editable={canEdit}
                            onCommit={(v) =>
                              onUpdateBlockField(kind, ownerIdx, bIdx, { symbol: v })
                            }
                          />
                          {(block.label || canEdit) && (
                            <EditableText
                              as="span"
                              value={block.label || ''}
                              editable={canEdit}
                              placeholder={canEdit ? 'etichetta opzionale' : ''}
                              onCommit={(v) =>
                                onUpdateBlockField(kind, ownerIdx, bIdx, { label: v })
                              }
                              className="text-[11.5px] tracking-normal"
                              style={{ color: 'var(--text-secondary)' }}
                            />
                          )}
                        </div>
                        {block.showLine !== false && align !== 'right' && (
                          <div
                            className="h-px flex-1"
                            style={{ backgroundColor: 'var(--border-color)' }}
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {block.type === 'callout' && (
                <aside
                  className={`flex w-full flex-wrap items-center justify-between gap-4 rounded-[4px] border px-6 py-5 ${
                    ALIGN_CLASS[block.align || 'left']
                  }`}
                  style={{
                    maxWidth: block.width || '100%',
                    backgroundColor: 'var(--surface-color)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  <div>
                    <EditableText
                      as="div"
                      value={block.title || ''}
                      editable={canEdit}
                      onCommit={(v) => onUpdateBlockField(kind, ownerIdx, bIdx, { title: v })}
                      className="mb-1 text-sm font-semibold"
                    />
                    <EditableText
                      as="div"
                      value={block.subtitle || ''}
                      editable={canEdit}
                      onCommit={(v) => onUpdateBlockField(kind, ownerIdx, bIdx, { subtitle: v })}
                      className="text-xs"
                      style={{ color: 'var(--text-secondary)' }}
                    />
                  </div>
                  {canEdit ? (
                    <span
                      className="inline-flex items-center rounded-[4px] border px-4 py-2 text-xs font-medium whitespace-nowrap"
                      style={{
                        borderColor: 'var(--accent-color)',
                        color: 'var(--accent-color)',
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <EditableText
                        as="span"
                        value={block.linkText || 'Apri link ↗'}
                        editable={true}
                        onCommit={(v) =>
                          onUpdateBlockField(kind, ownerIdx, bIdx, { linkText: v })
                        }
                      />
                    </span>
                  ) : String(block.linkUrl || '').trim().startsWith('#') ? (
                    <button
                      type="button"
                      onClick={() => onNavigateHash(String(block.linkUrl).trim().slice(1))}
                      className="inline-flex items-center rounded-[4px] border px-4 py-2 text-xs font-medium transition-opacity hover:opacity-70 whitespace-nowrap"
                      style={{
                        borderColor: 'var(--accent-color)',
                        color: 'var(--accent-color)',
                      }}
                    >
                      {block.linkText || 'Apri link ↗'}
                    </button>
                  ) : (
                    <a
                      href={safeUrl(block.linkUrl) || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-[4px] border px-4 py-2 text-xs font-medium transition-opacity hover:opacity-70 whitespace-nowrap"
                      style={{
                        borderColor: 'var(--accent-color)',
                        color: 'var(--accent-color)',
                      }}
                    >
                      {block.linkText || 'Apri link ↗'}
                    </a>
                  )}
                </aside>
              )}
              </BlockSurfaceWrapper>
            </div>
          );
        })}
      </section>

      {/* Bottom Canvas Add-Section Bar (strictly visible in Editor Mode) */}
      {canEdit && (
        <div
          className="mt-7 flex flex-col items-center gap-3 rounded-md border border-dashed p-5 text-center"
          style={{
            borderColor: '#93c5fd',
            backgroundColor: 'var(--surface-color)',
          }}
        >
          <span className="text-xs font-semibold text-blue-600">+ Aggiungi Nuova Sezione</span>
          <div className="flex flex-wrap justify-center gap-1.5">
            {PRESET_BUTTONS.map((btn) => (
              <button
                key={btn.preset}
                type="button"
                onClick={() => onAddBlock(kind, ownerIdx, btn.preset)}
                className="rounded border bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-800 transition-colors hover:border-blue-600 hover:text-blue-600"
                style={{ borderColor: '#d4d4d8' }}
              >
                + {btn.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );

  // ==========================
  // VIEW 1: HOME PAGE (Editable Hero + Full Modular Sections)
  // ==========================
  if (view === 'home') {
    const { home, theme } = data;
    const hl = theme.homeLayout || 'wireframe';
    const heroSide = home.heroSide || 'left';
    const heroGap = home.heroGap ?? 32;
    const homeBlocks = home.blocks || [];

    const handlePrimaryCtaClick = () => {
      const target = (home.ctaUrl || '').trim();
      if (target.startsWith('#')) {
        onNavigateHash(target.slice(1));
      } else if (target) {
        window.location.href = safeUrl(target);
      } else if (data.customPages.length > 0) {
        onOpenPage(0);
      } else if (data.projects.length > 0) {
        onOpenProject(0);
      } else {
        onOpenInfo();
      }
    };

    const handleSecondaryCtaClick = () => {
      const target = (home.secondaryCtaUrl || '#info').trim();
      if (target.startsWith('#')) {
        onNavigateHash(target.slice(1));
      } else if (target) {
        window.location.href = safeUrl(target);
      } else {
        onOpenInfo();
      }
    };

    const hasPrimaryCta = Boolean((home.ctaText || '').trim());
    const hasSecondaryCta = Boolean((home.secondaryCtaText ?? 'Chi sono & CV').trim());

    const actions = (
      <div
        className={`flex flex-wrap items-center gap-2.5 ${
          hl === 'center' ? 'justify-center' : 'justify-start'
        }`}
      >
        {hasPrimaryCta &&
          (canEdit ? (
            <span
              className="inline-flex items-center rounded-[4px] px-4 py-2 text-[12.5px] font-medium whitespace-nowrap"
              style={{
                backgroundColor: 'var(--accent-color)',
                color: 'var(--accent-contrast)',
              }}
            >
              <EditableText
                as="span"
                value={home.ctaText}
                editable={true}
                onCommit={(v) => onUpdateHomeField({ ctaText: v })}
              />
            </span>
          ) : (
            <button
              type="button"
              onClick={handlePrimaryCtaClick}
              className="inline-flex items-center rounded-[4px] px-4 py-2 text-[12.5px] font-medium transition-opacity hover:opacity-80 whitespace-nowrap"
              style={{
                backgroundColor: 'var(--accent-color)',
                color: 'var(--accent-contrast)',
              }}
            >
              {home.ctaText}
            </button>
          ))}

        {hasSecondaryCta &&
          (canEdit ? (
            <span
              className="inline-flex items-center rounded-[4px] border px-4 py-2 text-[12.5px] font-medium whitespace-nowrap"
              style={{
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              <EditableText
                as="span"
                value={home.secondaryCtaText ?? 'Chi sono & CV'}
                editable={true}
                onCommit={(v) => onUpdateHomeField({ secondaryCtaText: v })}
              />
            </span>
          ) : (
            <button
              type="button"
              onClick={handleSecondaryCtaClick}
              className="inline-flex items-center rounded-[4px] border px-4 py-2 text-[12.5px] font-medium transition-opacity hover:opacity-70 whitespace-nowrap"
              style={{
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              {home.secondaryCtaText || 'Chi sono & CV'}
            </button>
          ))}

        {(home.extraButtons || []).map((btn, bIdx) => (
          <ActionButtonRenderer
            key={btn.id || bIdx}
            btn={btn}
            canEdit={canEdit}
            canMoveLeft={bIdx > 0}
            canMoveRight={bIdx < (home.extraButtons || []).length - 1}
            onMoveLeft={() => onMoveHomeExtraButton(bIdx, -1)}
            onMoveRight={() => onMoveHomeExtraButton(bIdx, 1)}
            onCommitLabel={(val) => onUpdateHomeExtraButton(bIdx, { label: val })}
            onNavigateHash={onNavigateHash}
          />
        ))}

        {canEdit && (
          <button
            type="button"
            onClick={onAddHomeExtraButton}
            title="Aggiungi un nuovo bottone nella Home"
            className="inline-flex items-center gap-1 rounded-[4px] border border-dashed border-blue-400 px-3 py-1.5 text-[11.5px] font-medium text-blue-600 transition-colors hover:bg-blue-50 whitespace-nowrap"
          >
            <Plus className="h-3 w-3" />
            <span>Bottone</span>
          </button>
        )}
      </div>
    );

    const heroMediaBlock = (
      <figure
        className="mx-auto w-full"
        style={{ maxWidth: home.heroWidth || '100%' }}
      >
        <MediaFrameVisual
          imageUrl={home.heroImageUrl}
          alt={home.heroCaption || home.headline || 'Copertina Portfolio'}
          canEdit={canEdit}
          aspect={home.heroAspect || 'auto'}
          maxHeight={home.heroMaxHeight}
          imgFit={home.heroFit || 'cover'}
          extraOverlay={
            <button
              type="button"
              title="Sposta foto a sinistra o destra"
              onClick={(e) => {
                e.stopPropagation();
                onUpdateHomeField({ heroSide: heroSide === 'left' ? 'right' : 'left' });
              }}
              className="inline-flex items-center gap-1 rounded bg-neutral-900/90 px-2 py-1 text-[10.5px] font-medium text-white hover:bg-blue-600"
            >
              <ArrowLeftRight className="h-3 w-3" />
              <span>{heroSide === 'left' ? '→ Destra' : '← Sinistra'}</span>
            </button>
          }
          onQuickUpload={() => onQuickUpload({ kind: 'homeHero' })}
          onOpenLightbox={onOpenLightbox}
        />
        {(home.heroCaption || canEdit) && (
          <figcaption
            className="mt-1.5 text-xs"
            style={{ color: 'var(--text-secondary)' }}
          >
            <EditableText
              as="span"
              value={home.heroCaption || ''}
              placeholder={canEdit ? 'Aggiungi didascalia copertina...' : ''}
              editable={canEdit}
              onCommit={(v) => onUpdateHomeField({ heroCaption: v })}
            />
          </figcaption>
        )}
      </figure>
    );

    const heroTextBlock = (
      <div className="flex flex-col justify-center">
        {(home.eyebrow || canEdit) && (
          <EditableText
            as="p"
            value={home.eyebrow}
            placeholder={canEdit ? 'Occhiello...' : ''}
            editable={canEdit}
            onCommit={(v) => onUpdateHomeField({ eyebrow: v })}
            className="mb-2.5 text-[12.5px]"
            style={{ color: 'var(--text-secondary)' }}
          />
        )}
        {(home.headline || canEdit) && (
          <EditableText
            as="h1"
            value={home.headline}
            placeholder={canEdit ? 'Titolo Home...' : ''}
            editable={canEdit}
            onCommit={(v) => onUpdateHomeField({ headline: v })}
            className="mb-3.5 text-[clamp(26px,3.3vw,38px)] font-semibold leading-[1.18] tracking-[-0.025em] [text-wrap:balance]"
            style={{ fontFamily: 'var(--font-display)' }}
          />
        )}
        {(home.intro || canEdit) && (
          <EditableText
            as="p"
            value={home.intro}
            placeholder={canEdit ? 'Testo introduttivo...' : ''}
            editable={canEdit}
            onCommit={(v) => onUpdateHomeField({ intro: v })}
            className="mb-6 whitespace-pre-line text-[15px] leading-[1.68]"
            style={{ color: 'var(--text-secondary)' }}
          />
        )}
        {actions}
      </div>
    );

    return (
      <main
        className="stage-fade mx-auto w-full"
        style={{ maxWidth: 'var(--max-width)', marginBottom: `${pageBottomGap}px` }}
      >
        {hl === 'wireframe' && (
          <section
            className="responsive-split grid grid-cols-1 items-center md:grid-cols-[1fr_1.15fr]"
            style={{
              gap: `${heroGap}px`,
              marginBottom: homeBlocks.length > 0 || canEdit ? `${sectionGap}px` : undefined,
            }}
          >
            {heroSide === 'right' ? (
              <>
                {heroTextBlock}
                {heroMediaBlock}
              </>
            ) : (
              <>
                {heroMediaBlock}
                {heroTextBlock}
              </>
            )}
          </section>
        )}

        {hl === 'split' && (
          <section
            className="responsive-split grid grid-cols-1 items-end md:grid-cols-[1.15fr_1fr]"
            style={{
              gap: `${heroGap}px`,
              marginBottom: homeBlocks.length > 0 || canEdit ? `${sectionGap}px` : undefined,
            }}
          >
            <div>
              {(home.eyebrow || canEdit) && (
                <EditableText
                  as="p"
                  value={home.eyebrow}
                  placeholder={canEdit ? 'Occhiello...' : ''}
                  editable={canEdit}
                  onCommit={(v) => onUpdateHomeField({ eyebrow: v })}
                  className="mb-2.5 text-[12.5px]"
                  style={{ color: 'var(--text-secondary)' }}
                />
              )}
              <EditableText
                as="h1"
                value={home.headline}
                placeholder={canEdit ? 'Titolo Home...' : ''}
                editable={canEdit}
                onCommit={(v) => onUpdateHomeField({ headline: v })}
                className="text-[clamp(26px,3.3vw,38px)] font-semibold leading-[1.18] tracking-[-0.025em] [text-wrap:balance]"
                style={{ fontFamily: 'var(--font-display)' }}
              />
            </div>
            <div>
              <EditableText
                as="p"
                value={home.intro}
                placeholder={canEdit ? 'Testo introduttivo...' : ''}
                editable={canEdit}
                onCommit={(v) => onUpdateHomeField({ intro: v })}
                className="mb-6 whitespace-pre-line text-[15px] leading-[1.68]"
                style={{ color: 'var(--text-secondary)' }}
              />
              {actions}
            </div>
          </section>
        )}

        {(hl === 'left' || hl === 'center') && (
          <section
            className={hl === 'center' ? 'mx-auto max-w-[68ch] text-center' : 'max-w-[72ch]'}
            style={{
              marginBottom: homeBlocks.length > 0 || canEdit ? `${sectionGap}px` : undefined,
            }}
          >
            {(home.eyebrow || canEdit) && (
              <EditableText
                as="p"
                value={home.eyebrow}
                placeholder={canEdit ? 'Occhiello...' : ''}
                editable={canEdit}
                onCommit={(v) => onUpdateHomeField({ eyebrow: v })}
                className="mb-2.5 text-[12.5px]"
                style={{ color: 'var(--text-secondary)' }}
              />
            )}
            <EditableText
              as="h1"
              value={home.headline}
              placeholder={canEdit ? 'Titolo Home...' : ''}
              editable={canEdit}
              onCommit={(v) => onUpdateHomeField({ headline: v })}
              className="mb-3.5 text-[clamp(26px,3.3vw,38px)] font-semibold leading-[1.18] tracking-[-0.025em] [text-wrap:balance]"
              style={{ fontFamily: 'var(--font-display)' }}
            />
            <EditableText
              as="p"
              value={home.intro}
              placeholder={canEdit ? 'Testo introduttivo...' : ''}
              editable={canEdit}
              onCommit={(v) => onUpdateHomeField({ intro: v })}
              className="mb-6 whitespace-pre-line text-[15px] leading-[1.68]"
              style={{ color: 'var(--text-secondary)' }}
            />
            {actions}
          </section>
        )}

        {/* Modular Sections directly on Home */}
        {renderBlocksStream('home', 0, homeBlocks, data.siteTitle || 'Home')}
      </main>
    );
  }

  // ==========================
  // VIEW 2: BIO & CV
  // ==========================
  if (view === 'info') {
    const { bio } = data;
    const showPortrait = bio.showPortrait !== false;
    const portraitSide = bio.portraitSide || 'right';
    const portraitWidth = bio.portraitWidth || '240px';

    const portraitEl = showPortrait ? (
      <figure className="w-full" style={{ maxWidth: portraitWidth }}>
        <MediaFrameVisual
          imageUrl={bio.portraitUrl}
          alt={bio.portraitCaption || bio.title}
          canEdit={canEdit}
          aspect={bio.portraitAspect || 'auto'}
          maxHeight={bio.portraitMaxHeight}
          extraOverlay={
            <button
              type="button"
              title="Sposta ritratto a sinistra o destra"
              onClick={(e) => {
                e.stopPropagation();
                onUpdateBioField({ portraitSide: portraitSide === 'right' ? 'left' : 'right' });
              }}
              className="inline-flex items-center gap-1 rounded bg-neutral-900/90 px-2 py-1 text-[10.5px] font-medium text-white hover:bg-blue-600"
            >
              <ArrowLeftRight className="h-3 w-3" />
              <span>{portraitSide === 'right' ? '← Sinistra' : '→ Destra'}</span>
            </button>
          }
          onQuickUpload={() => onQuickUpload({ kind: 'bioPortrait' })}
          onOpenLightbox={onOpenLightbox}
        />
        {(bio.portraitCaption || canEdit) && (
          <figcaption className="mt-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <EditableText
              as="span"
              value={bio.portraitCaption || ''}
              placeholder={canEdit ? 'Aggiungi didascalia...' : ''}
              editable={canEdit}
              onCommit={(v) => onUpdateBioField({ portraitCaption: v })}
            />
          </figcaption>
        )}
      </figure>
    ) : null;

    const headerEl = (
      <header className="max-w-[68ch]">
        <EditableText
          as="h1"
          value={bio.title}
          editable={canEdit}
          onCommit={(v) => onUpdateBioField({ title: v })}
          className="mb-1.5 text-[24px] font-semibold tracking-[-0.02em]"
          style={{ fontFamily: 'var(--font-display)' }}
        />
        <EditableText
          as="p"
          value={bio.subtitle || data.siteSubtitle}
          editable={canEdit}
          onCommit={(v) => onUpdateBioField({ subtitle: v })}
          className="mb-4 text-[12.5px]"
          style={{ color: 'var(--text-secondary)' }}
        />
        <EditableText
          as="p"
          value={bio.intro}
          editable={canEdit}
          onCommit={(v) => onUpdateBioField({ intro: v })}
          className="whitespace-pre-line text-[14.5px] leading-[1.68]"
        />
      </header>
    );

    return (
      <main
        className="stage-fade mx-auto w-full"
        style={{ maxWidth: 'var(--max-width)', marginBottom: `${pageBottomGap}px` }}
      >
        <article>
          <div
            className="responsive-split grid grid-cols-1 items-start"
            style={{
              gap: `${Math.max(16, sectionGap)}px`,
              marginBottom: `${Math.max(16, sectionGap)}px`,
              gridTemplateColumns:
                showPortrait && typeof window !== 'undefined' && window.innerWidth >= 768
                  ? portraitSide === 'left'
                    ? `${portraitWidth} 1fr`
                    : `1fr ${portraitWidth}`
                  : undefined,
            }}
          >
            {portraitSide === 'left' ? (
              <>
                {portraitEl}
                {headerEl}
              </>
            ) : (
              <>
                {headerEl}
                {portraitEl}
              </>
            )}
          </div>

          <div
            className="responsive-split grid grid-cols-1 md:grid-cols-[1.2fr_1fr]"
            style={{ gap: `${Math.max(20, sectionGap)}px`, marginTop: `${sectionGap}px` }}
          >
            <div>
              <EditableText
                as="h2"
                value={bio.methodTitle || 'Metodo & Pratica'}
                editable={canEdit}
                onCommit={(v) => onUpdateBioField({ methodTitle: v })}
                className="mb-4 text-xs font-semibold tracking-wide"
                style={{ color: 'var(--text-secondary)' }}
              />
              <div className="space-y-4">
                {(bio.paragraphs || []).map((p, idx) => (
                  <EditableText
                    key={idx}
                    as="p"
                    value={p}
                    editable={canEdit}
                    onCommit={(v) => onUpdateBioParagraph(idx, v)}
                    className="whitespace-pre-line text-[14px] leading-[1.72]"
                  />
                ))}
              </div>
            </div>

            <div>
              <EditableText
                as="h2"
                value={bio.contactsTitle || 'Contatti & Riferimenti'}
                editable={canEdit}
                onCommit={(v) => onUpdateBioField({ contactsTitle: v })}
                className="mb-4 text-xs font-semibold tracking-wide"
                style={{ color: 'var(--text-secondary)' }}
              />
              <ul className="flex flex-col gap-2.5">
                {(bio.contacts || []).map((c, idx) => {
                  const href = safeUrl(c.href);
                  return (
                    <li
                      key={idx}
                      className="flex justify-between gap-4 border-b pb-2"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      <EditableText
                        as="span"
                        value={c.label}
                        editable={canEdit}
                        onCommit={(v) => onUpdateContact(idx, 'label', v)}
                        style={{ color: 'var(--text-secondary)' }}
                      />
                      {canEdit ? (
                        <EditableText
                          as="span"
                          value={c.value}
                          editable={true}
                          onCommit={(v) => onUpdateContact(idx, 'value', v)}
                        />
                      ) : href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="transition-opacity hover:opacity-60"
                          style={{ color: 'var(--accent-color)' }}
                        >
                          {c.value}
                        </a>
                      ) : (
                        <span>{c.value}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {(bio.cvSections || []).map((sec, sIdx) => (
            <section
              key={sIdx}
              aria-label={sec.title}
              className="border-t pt-7"
              style={{ borderColor: 'var(--border-color)', marginTop: `${Math.max(24, sectionGap)}px` }}
            >
              <EditableText
                as="h2"
                value={sec.title || 'Curriculum Vitae'}
                editable={canEdit}
                onCommit={(v) => onUpdateCvSectionTitle(sIdx, v)}
                className="mb-4 text-xs font-semibold tracking-wide"
                style={{ color: 'var(--text-secondary)' }}
              />
              <ul className="flex flex-col gap-3">
                {(sec.items || []).map((item, iIdx) => (
                  <li
                    key={iIdx}
                    className="grid grid-cols-1 items-baseline gap-1 border-b pb-3 md:grid-cols-[140px_1fr] md:gap-5"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    <EditableText
                      as="span"
                      value={item.period}
                      editable={canEdit}
                      onCommit={(v) => onUpdateCvItem(sIdx, iIdx, 'period', v)}
                      className="text-xs tabular-nums"
                      style={{ color: 'var(--text-secondary)' }}
                    />
                    <div>
                      <EditableText
                        as="div"
                        value={item.role}
                        editable={canEdit}
                        onCommit={(v) => onUpdateCvItem(sIdx, iIdx, 'role', v)}
                        className="text-[13.5px] font-semibold"
                      />
                      <EditableText
                        as="div"
                        value={item.org}
                        editable={canEdit}
                        onCommit={(v) => onUpdateCvItem(sIdx, iIdx, 'org', v)}
                        className="text-[12.5px]"
                        style={{ color: 'var(--text-secondary)' }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </article>
      </main>
    );
  }

  // ==========================
  // VIEW 3: CUSTOM PAGE OR LEGACY PROJECT
  // ==========================
  const kind: 'project' | 'page' = view === 'page' ? 'page' : 'project';
  const ownerIdx = kind === 'page' ? customPageIndex : projectIndex;
  const owner = kind === 'page' ? data.customPages[ownerIdx] : data.projects[ownerIdx];

  if (!owner) return null;

  const hasHeaderContent = Boolean(
    (owner.title || '').trim() || (owner.meta || '').trim() || (owner.description || '').trim()
  );

  return (
    <main
      className="stage-fade mx-auto w-full"
      style={{ maxWidth: 'var(--max-width)', marginBottom: `${pageBottomGap}px` }}
    >
      <article>
        {(hasHeaderContent || canEdit) && (
          <header
            className="max-w-[68ch]"
            style={{ marginBottom: `${Math.max(12, sectionGap)}px` }}
          >
            {(owner.title || canEdit) && (
              <div className="mb-1 flex flex-wrap items-baseline gap-2.5">
                <EditableText
                  as="h1"
                  value={owner.title}
                  placeholder={canEdit ? 'Titolo pagina...' : ''}
                  editable={canEdit}
                  onCommit={(v) => onUpdateOwnerField(kind, ownerIdx, 'title', v)}
                  className="text-[24px] font-semibold tracking-[-0.02em]"
                  style={{ fontFamily: 'var(--font-display)' }}
                />
                {owner.status === 'draft' && (
                  <span className="text-xs font-medium text-amber-700">· Bozza</span>
                )}
              </div>
            )}
            {(owner.meta || canEdit) && (
              <EditableText
                as="p"
                value={owner.meta || ''}
                placeholder={canEdit ? 'Sottotitolo (opzionale)...' : ''}
                editable={canEdit}
                onCommit={(v) => onUpdateOwnerField(kind, ownerIdx, 'meta', v)}
                className="mb-2.5 text-[12.5px]"
                style={{ color: 'var(--text-secondary)' }}
              />
            )}
            {(owner.description || canEdit) && (
              <EditableText
                as="p"
                value={owner.description || ''}
                placeholder={canEdit ? 'Testo introduttivo (opzionale)...' : ''}
                editable={canEdit}
                onCommit={(v) => onUpdateOwnerField(kind, ownerIdx, 'description', v)}
                className="whitespace-pre-line text-[14.5px] leading-[1.68]"
              />
            )}
          </header>
        )}

        {renderBlocksStream(kind, ownerIdx, owner.blocks || [], owner.title)}
      </article>
    </main>
  );
};
