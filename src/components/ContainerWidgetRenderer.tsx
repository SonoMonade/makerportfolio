import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Copy,
  Layers,
  Play,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import {
  ActionButtonItem,
  AlignOption,
  BlockOwnerKind,
  ContainerBlock,
  ContainerColumn,
  ContentBlock,
  DividerStyle,
  ExtendedAlignOption,
  NewBlockPreset,
} from '../types/portfolio';
import {
  createNewBlock,
  parseVideoEmbed,
  safeUrl,
} from '../utils/helpers';
import { ActionButtonRenderer, InlineButtonsRow } from './ActionButton';
import { CaseStudyWidgetRenderer } from './CaseStudyWidgetRenderer';
import { CodeWidgetRenderer } from './CodeWidgetRenderer';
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

const BOX_ALIGN_CLS: Record<AlignOption, string> = {
  left: 'mr-auto ml-0',
  center: 'mx-auto',
  right: 'ml-auto mr-0',
};

const FLEX_JUSTIFY_CLS: Record<ExtendedAlignOption, string> = {
  left: 'justify-start',
  center: 'justify-center',
  right: 'justify-end',
  justify: 'justify-between',
};

export const CONTAINER_CHILD_PRESETS: Array<{ preset: NewBlockPreset; label: string }> = [
  { preset: 'heading', label: 'Titolo' },
  { preset: 'text', label: 'Paragrafo' },
  { preset: 'single', label: 'Immagine' },
  { preset: 'buttons', label: 'Pulsante' },
  { preset: 'caseStudy', label: 'Caso Studio' },
  { preset: 'code', label: 'Box Codice' },
  { preset: 'spacer', label: 'Divisore' },
  { preset: 'symbol', label: 'Simbolo ✦' },
  { preset: 'video', label: 'Video' },
  { preset: 'gallery', label: 'Galleria' },
  { preset: 'accordion', label: 'FAQ / Fisarmonica' },
  { preset: 'tabs', label: 'Schede' },
  { preset: 'map', label: 'Mappa' },
  { preset: 'form', label: 'Modulo' },
  { preset: 'callout', label: 'Box Link' },
];

export interface ContainerUploadTarget {
  colIdx: number;
  childIdx: number;
  subIdx?: number;
}

interface ContainerWidgetRendererProps {
  block: ContainerBlock;
  kind: BlockOwnerKind;
  ownerIdx: number;
  blockIdx: number;
  ownerTitle: string;
  canEdit: boolean;
  onUpdateColumns: (columns: ContainerColumn[]) => void;
  onOpenLightbox: (src: string) => void;
  onNavigateHash: (hash: string) => void;
  onQuickUploadChild: (target: ContainerUploadTarget) => void;
  onFocusInspector: () => void;
}

export const ContainerWidgetRenderer: React.FC<ContainerWidgetRendererProps> = ({
  block,
  kind,
  ownerIdx,
  blockIdx,
  ownerTitle,
  canEdit,
  onUpdateColumns,
  onOpenLightbox,
  onNavigateHash,
  onQuickUploadChild,
  onFocusInspector,
}) => {
  const [openAddColIdx, setOpenAddColIdx] = useState<number | null>(null);
  const columns = block.columns || [];

  const updateColumn = (colIdx: number, updater: (col: ContainerColumn) => ContainerColumn) => {
    onUpdateColumns(columns.map((c, i) => (i === colIdx ? updater(c) : c)));
  };

  const moveColumn = (colIdx: number, dir: -1 | 1) => {
    const target = colIdx + dir;
    if (target < 0 || target >= columns.length) return;
    const copy = [...columns];
    [copy[colIdx], copy[target]] = [copy[target], copy[colIdx]];
    onUpdateColumns(copy);
  };

  const updateChild = (colIdx: number, childIdx: number, patch: Partial<ContentBlock>) => {
    updateColumn(colIdx, (col) => ({
      ...col,
      blocks: (col.blocks || []).map((b, i) =>
        i === childIdx ? ({ ...b, ...patch } as ContentBlock) : b
      ),
    }));
  };

  const addChild = (colIdx: number, preset: NewBlockPreset) => {
    const fresh = createNewBlock(preset);
    // Keep nested widgets full-width inside boxes so they align cleanly
    if ('width' in fresh && (fresh.type === 'text' || fresh.type === 'form')) {
      fresh.width = '100%';
    }
    updateColumn(colIdx, (col) => ({
      ...col,
      blocks: [...(col.blocks || []), fresh],
    }));
    setOpenAddColIdx(null);
  };

  const removeChild = (colIdx: number, childIdx: number) => {
    updateColumn(colIdx, (col) => ({
      ...col,
      blocks: (col.blocks || []).filter((_, i) => i !== childIdx),
    }));
  };

  const duplicateChild = (colIdx: number, childIdx: number) => {
    updateColumn(colIdx, (col) => {
      const copy = [...(col.blocks || [])];
      if (!copy[childIdx]) return col;
      copy.splice(childIdx + 1, 0, JSON.parse(JSON.stringify(copy[childIdx])));
      return { ...col, blocks: copy };
    });
  };

  const moveChildVertical = (colIdx: number, childIdx: number, dir: -1 | 1) => {
    updateColumn(colIdx, (col) => {
      const copy = [...(col.blocks || [])];
      const target = childIdx + dir;
      if (target < 0 || target >= copy.length) return col;
      [copy[childIdx], copy[target]] = [copy[target], copy[childIdx]];
      return { ...col, blocks: copy };
    });
  };

  const moveChildToSiblingBox = (colIdx: number, childIdx: number, dir: -1 | 1) => {
    const targetCol = colIdx + dir;
    if (targetCol < 0 || targetCol >= columns.length) return;
    const item = columns[colIdx]?.blocks?.[childIdx];
    if (!item) return;
    const nextCols = columns.map((col, idx) => {
      if (idx === colIdx) {
        return { ...col, blocks: col.blocks.filter((_, i) => i !== childIdx) };
      }
      if (idx === targetCol) {
        return { ...col, blocks: [...(col.blocks || []), item] };
      }
      return col;
    });
    onUpdateColumns(nextCols);
  };

  const renderChildContent = (
    child: ContentBlock,
    colIdx: number,
    childIdx: number
  ): React.ReactNode => {
    if (child.type === 'heading') {
      return (
        <HeadingWidgetRenderer
          block={child}
          canEdit={canEdit}
          onUpdateText={(text) => updateChild(colIdx, childIdx, { text })}
          onNavigateHash={onNavigateHash}
        />
      );
    }

    if (child.type === 'text') {
      return (
        <RichTextWidgetRenderer
          block={child}
          canEdit={canEdit}
          onUpdateHeading={(heading) => updateChild(colIdx, childIdx, { heading })}
          onUpdateRichText={(richHtml, text) =>
            updateChild(colIdx, childIdx, { richHtml, text })
          }
          onUpdateButtons={(buttons: ActionButtonItem[]) =>
            updateChild(colIdx, childIdx, { buttons })
          }
          onNavigateHash={onNavigateHash}
        />
      );
    }

    if (child.type === 'single') {
      const cleanUrl = safeUrl(child.imageUrl);
      const hasFixedAspect = Boolean(child.aspect && child.aspect !== 'auto');
      const hasMaxH = Boolean(child.maxHeight && Number(child.maxHeight) > 0);
      const isAdaptive = !hasFixedAspect && !hasMaxH;
      return (
        <figure
          className={`w-full ${BOX_ALIGN_CLS[child.align || 'left']}`}
          style={{ maxWidth: child.width || '100%' }}
        >
          <div
            className="group/frame relative w-full overflow-hidden rounded-[4px] border"
            style={{
              backgroundColor: 'var(--surface-color)',
              borderColor: 'var(--border-color)',
              aspectRatio: hasFixedAspect ? child.aspect : undefined,
            }}
          >
            {canEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickUploadChild({ colIdx, childIdx, subIdx: 0 });
                }}
                className="absolute right-2 top-2 z-20 inline-flex items-center gap-1 rounded bg-neutral-900/90 px-2 py-1 text-[10.5px] font-medium text-white opacity-0 transition-opacity hover:bg-blue-600 group-hover/frame:opacity-100"
              >
                <Camera className="h-3 w-3" />
                <span>Foto</span>
              </button>
            )}
            {cleanUrl ? (
              <img
                src={cleanUrl}
                alt={child.caption || ownerTitle}
                loading="lazy"
                referrerPolicy="no-referrer"
                onClick={() => !canEdit && onOpenLightbox(cleanUrl)}
                style={
                  isAdaptive
                    ? { width: '100%', height: 'auto', display: 'block' }
                    : {
                        width: '100%',
                        height: hasMaxH ? `${Number(child.maxHeight)}px` : '100%',
                        objectFit: child.imgFit || 'cover',
                        display: 'block',
                      }
                }
                className={!canEdit ? 'cursor-zoom-in' : ''}
              />
            ) : child.svg ? (
              <div
                className="w-full [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
                dangerouslySetInnerHTML={{ __html: child.svg }}
              />
            ) : (
              <div className="flex aspect-[16/10] items-center justify-center p-4 text-xs text-neutral-400">
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => onQuickUploadChild({ colIdx, childIdx, subIdx: 0 })}
                    className="rounded border px-3 py-1.5 text-xs hover:border-blue-600 hover:text-blue-600"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    Carica immagine
                  </button>
                ) : null}
              </div>
            )}
          </div>
          {(child.caption || canEdit) && (
            <figcaption
              className="mt-1.5 text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              <EditableText
                as="span"
                value={child.caption || ''}
                placeholder={canEdit ? 'Aggiungi didascalia...' : ''}
                editable={canEdit}
                onCommit={(caption) => updateChild(colIdx, childIdx, { caption })}
              />
            </figcaption>
          )}
        </figure>
      );
    }

    if (child.type === 'buttons') {
      return (
        <div
          className={`flex flex-wrap gap-2 ${
            child.layout?.direction === 'column' ? 'flex-col' : 'flex-row'
          } ${!child.layout?.justifyContent ? FLEX_JUSTIFY_CLS[child.align || 'left'] : ''}`}
          style={{
            justifyContent: child.layout?.justifyContent,
            alignItems: child.layout?.alignItems || 'center',
          }}
        >
          {(child.items || []).map((btn, btnIdx) => (
            <ActionButtonRenderer
              key={btn.id || btnIdx}
              btn={btn}
              canEdit={canEdit}
              fullWidth={child.align === 'justify'}
              canMoveLeft={btnIdx > 0}
              canMoveRight={btnIdx < (child.items || []).length - 1}
              onMoveLeft={() => {
                const copy = [...(child.items || [])];
                if (btnIdx <= 0) return;
                [copy[btnIdx], copy[btnIdx - 1]] = [copy[btnIdx - 1], copy[btnIdx]];
                updateChild(colIdx, childIdx, { items: copy });
              }}
              onMoveRight={() => {
                const copy = [...(child.items || [])];
                if (btnIdx >= copy.length - 1) return;
                [copy[btnIdx], copy[btnIdx + 1]] = [copy[btnIdx + 1], copy[btnIdx]];
                updateChild(colIdx, childIdx, { items: copy });
              }}
              onCommitLabel={(label) =>
                updateChild(colIdx, childIdx, {
                  items: (child.items || []).map((x, i) =>
                    i === btnIdx ? { ...x, label } : x
                  ),
                })
              }
              onNavigateHash={onNavigateHash}
            />
          ))}
          {canEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                updateChild(colIdx, childIdx, {
                  items: [
                    ...(child.items || []),
                    {
                      id: `btn-${Date.now().toString(36)}`,
                      label: 'Nuovo link',
                      url: 'https://',
                      variant: 'outline',
                      size: 'sm',
                      symbol: '↗',
                      newTab: true,
                    },
                  ],
                });
              }}
              className="inline-flex items-center gap-1 rounded-[4px] border border-dashed border-blue-400 px-2.5 py-1 text-[11px] font-medium text-blue-600 hover:bg-blue-50 whitespace-nowrap"
            >
              <Plus className="h-3 w-3" />
              <span>Bottone</span>
            </button>
          )}
        </div>
      );
    }

    if (child.type === 'video') {
      const embed = parseVideoEmbed(child.videoUrl);
      return (
        <figure
          className={`w-full ${BOX_ALIGN_CLS[child.align || 'left']}`}
          style={{ maxWidth: child.width || '100%' }}
        >
          {!embed ? (
            <div
              className="flex aspect-video w-full flex-col items-center justify-center gap-1.5 rounded-[4px] border bg-neutral-950 p-4 text-center text-neutral-400"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <Play className="h-5 w-5 opacity-70" />
              <span className="text-[11px]">Incolla URL video nell&apos;Inspector</span>
            </div>
          ) : embed.kind === 'video' ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-[4px] border bg-black">
              <video
                src={embed.src}
                controls
                autoPlay={Boolean(child.autoplay)}
                muted={Boolean(child.muted || child.autoplay)}
                loop={Boolean(child.loop)}
                playsInline
                className="absolute inset-0 h-full w-full"
              />
            </div>
          ) : (
            <div className="relative aspect-video w-full overflow-hidden rounded-[4px] border bg-black">
              <iframe
                src={embed.src}
                title={child.caption || 'Video'}
                allowFullScreen
                loading="lazy"
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
          )}
        </figure>
      );
    }

    if (child.type === 'spacer') {
      const styleKind: DividerStyle = child.lineStyle || (child.showLine ? 'solid' : 'none');
      const lineColor = child.useAccentColor ? 'var(--accent-color)' : 'var(--border-color)';
      const symbolColor = child.useAccentColor ? 'var(--accent-color)' : 'var(--text-secondary)';
      const align = child.align || 'center';
      return (
        <div
          className={`flex w-full items-center ${FLEX_JUSTIFY_CLS[align]}`}
          style={{ minHeight: `${Number(child.height) || 20}px` }}
        >
          {styleKind === 'solid' && <div className="h-px w-full" style={{ backgroundColor: lineColor }} />}
          {styleKind === 'dashed' && <div className="w-full border-t border-dashed" style={{ borderColor: lineColor }} />}
          {styleKind === 'dotted' && <div className="w-full border-t border-dotted" style={{ borderColor: lineColor }} />}
          {styleKind === 'double' && <div className="h-[4px] w-full border-y" style={{ borderColor: lineColor }} />}
          {styleKind === 'short' && <div className="h-[1.5px] w-16" style={{ backgroundColor: lineColor }} />}
          {styleKind === 'symbol' && (
            <div className="flex w-full items-center gap-3">
              {child.showLine !== false && align !== 'left' && (
                <div className="h-px flex-1" style={{ backgroundColor: 'var(--border-color)' }} />
              )}
              <span className="text-sm tracking-[0.2em]" style={{ color: symbolColor }}>
                {child.symbol || '✦'}
              </span>
              {child.showLine !== false && align !== 'right' && (
                <div className="h-px flex-1" style={{ backgroundColor: 'var(--border-color)' }} />
              )}
            </div>
          )}
        </div>
      );
    }

    if (child.type === 'gallery') {
      return (
        <GalleryWidgetRenderer
          block={child}
          kind={kind}
          ownerIdx={ownerIdx}
          blockIdx={blockIdx}
          canEdit={canEdit}
          onOpenLightbox={onOpenLightbox}
          onQuickUploadGallery={(subIdx) =>
            onQuickUploadChild({ colIdx, childIdx, subIdx })
          }
          onUpdateGalleryItem={(itemIdx, patch) =>
            updateChild(colIdx, childIdx, {
              items: (child.items || []).map((it, i) =>
                i === itemIdx ? { ...it, ...patch } : it
              ),
            })
          }
          onMoveGalleryItem={(itemIdx, dir) => {
            const copy = [...(child.items || [])];
            const t = itemIdx + dir;
            if (t < 0 || t >= copy.length) return;
            [copy[itemIdx], copy[t]] = [copy[t], copy[itemIdx]];
            updateChild(colIdx, childIdx, { items: copy });
          }}
        />
      );
    }

    if (child.type === 'caseStudy') {
      return (
        <CaseStudyWidgetRenderer
          block={child}
          canEdit={canEdit}
          onUpdateItems={(items) => updateChild(colIdx, childIdx, { items })}
          onQuickUploadItem={(subIdx) => onQuickUploadChild({ colIdx, childIdx, subIdx })}
          onOpenLightbox={onOpenLightbox}
          onNavigateHash={onNavigateHash}
        />
      );
    }

    if (child.type === 'code') {
      return (
        <CodeWidgetRenderer
          block={child}
          canEdit={canEdit}
          onUpdate={(patch) => updateChild(colIdx, childIdx, patch)}
        />
      );
    }

    if (child.type === 'accordion') {
      return (
        <AccordionWidgetRenderer
          block={child}
          canEdit={canEdit}
          onUpdateItem={(idx, patch) =>
            updateChild(colIdx, childIdx, {
              items: (child.items || []).map((it, i) => (i === idx ? { ...it, ...patch } : it)),
            })
          }
        />
      );
    }

    if (child.type === 'tabs') {
      return (
        <TabsWidgetRenderer
          block={child}
          canEdit={canEdit}
          onUpdateItem={(idx, patch) =>
            updateChild(colIdx, childIdx, {
              items: (child.items || []).map((it, i) => (i === idx ? { ...it, ...patch } : it)),
            })
          }
        />
      );
    }

    if (child.type === 'map') {
      return (
        <MapWidgetRenderer
          block={child}
          canEdit={canEdit}
          onUpdateCaption={(caption) => updateChild(colIdx, childIdx, { caption })}
        />
      );
    }

    if (child.type === 'form') {
      return (
        <FormWidgetRenderer
          block={child}
          canEdit={canEdit}
          onUpdateField={(patch) => updateChild(colIdx, childIdx, patch)}
        />
      );
    }

    if (child.type === 'callout') {
      return (
        <aside
          className="flex w-full flex-col gap-3 rounded-[4px] border p-4"
          style={{
            backgroundColor: 'var(--bg-color)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div>
            <EditableText
              as="div"
              value={child.title || ''}
              editable={canEdit}
              onCommit={(title) => updateChild(colIdx, childIdx, { title })}
              className="mb-1 text-sm font-semibold"
            />
            <EditableText
              as="div"
              value={child.subtitle || ''}
              editable={canEdit}
              onCommit={(subtitle) => updateChild(colIdx, childIdx, { subtitle })}
              className="text-xs"
              style={{ color: 'var(--text-secondary)' }}
            />
          </div>
          {canEdit ? (
            <span
              className="inline-flex w-fit items-center rounded-[4px] border px-3 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--accent-color)', color: 'var(--accent-color)' }}
            >
              <EditableText
                as="span"
                value={child.linkText || 'Apri link ↗'}
                editable={true}
                onCommit={(linkText) => updateChild(colIdx, childIdx, { linkText })}
              />
            </span>
          ) : (
            <a
              href={safeUrl(child.linkUrl) || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center rounded-[4px] border px-3 py-1.5 text-xs font-medium hover:opacity-75"
              style={{ borderColor: 'var(--accent-color)', color: 'var(--accent-color)' }}
            >
              {child.linkText || 'Apri link ↗'}
            </a>
          )}
        </aside>
      );
    }

    // Fallback for grid/pair inside container
    if (child.type === 'grid') {
      return (
        <div
          className="responsive-split grid w-full gap-3"
          style={{ gridTemplateColumns: child.cols || '1fr 1fr' }}
        >
          {(child.items || []).map((it, i) => (
            <div key={i} className="min-w-0">
              {it.kind === 'text' ? (
                <div>
                  {it.heading && <div className="font-semibold">{it.heading}</div>}
                  <p className="text-sm">{it.text}</p>
                  {it.buttons && it.buttons.length > 0 && (
                    <InlineButtonsRow
                      buttons={it.buttons}
                      canEdit={false}
                      onChangeButtons={() => undefined}
                      onNavigateHash={onNavigateHash}
                    />
                  )}
                </div>
              ) : it.imageUrl ? (
                <img src={safeUrl(it.imageUrl)} alt={it.caption || ''} className="w-full rounded-[4px]" />
              ) : null}
            </div>
          ))}
        </div>
      );
    }

    return null;
  };

  const alignCls = BOX_ALIGN_CLS[block.align || 'left'];
  const isStacked = block.layout?.direction === 'column';

  return (
    <div
      className={`w-full ${alignCls} ${
        isStacked ? 'flex flex-col' : 'responsive-split grid'
      }`}
      style={{
        maxWidth: block.width || '100%',
        gridTemplateColumns: isStacked ? undefined : block.cols || '1fr',
        gap: `${block.gap ?? 16}px`,
        alignItems:
          block.layout?.alignItems || (block.equalHeight !== false ? 'stretch' : 'start'),
        justifyContent: block.layout?.justifyContent,
      }}
    >
      {columns.map((col, colIdx) => {
        const bg =
          col.bgColor ||
          (col.useSurfaceBg ? 'var(--surface-color)' : 'transparent');
        const hasBorder = col.bordered !== false;
        const pad = col.padding ?? 20;
        const innerGap = col.gap ?? 12;

        return (
          <div
            key={col.id || colIdx}
            className={`group/box relative flex min-w-0 flex-col transition-colors ${
              canEdit ? 'hover:ring-1 hover:ring-blue-400/70' : ''
            }`}
            style={{
              backgroundColor: bg,
              border: hasBorder
                ? `1px solid ${col.borderColor || 'var(--border-color)'}`
                : canEdit
                ? '1px dashed rgba(148,163,184,0.45)'
                : 'none',
              borderRadius: `${col.borderRadius ?? 6}px`,
              padding: `${pad}px`,
              gap: `${innerGap}px`,
              justifyContent: col.verticalAlign || 'flex-start',
            }}
          >
            {/* Compact Box Header Bar (Editor Only) */}
            {canEdit && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex flex-wrap items-center justify-between gap-1 border-b border-dashed border-neutral-300/80 pb-1.5 text-[10.5px] text-neutral-500"
              >
                <span className="inline-flex items-center gap-1 font-semibold text-neutral-600">
                  <Layers className="h-3 w-3 text-blue-600" />
                  <span>Box {colIdx + 1}</span>
                </span>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    title={col.useSurfaceBg ? 'Rimuovi sfondo box' : 'Attiva sfondo box'}
                    onClick={() =>
                      updateColumn(colIdx, (c) => ({
                        ...c,
                        useSurfaceBg: !c.useSurfaceBg,
                        bgColor: !c.useSurfaceBg ? c.bgColor : '',
                      }))
                    }
                    className={`rounded px-1.5 py-0.5 text-[10px] transition-colors ${
                      col.useSurfaceBg || col.bgColor
                        ? 'bg-blue-50 font-medium text-blue-700'
                        : 'hover:bg-neutral-200/70'
                    }`}
                  >
                    Sfondo
                  </button>
                  <button
                    type="button"
                    title={col.bordered !== false ? 'Nascondi bordo box' : 'Mostra bordo box'}
                    onClick={() =>
                      updateColumn(colIdx, (c) => ({
                        ...c,
                        bordered: c.bordered === false,
                      }))
                    }
                    className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] transition-colors ${
                      col.bordered !== false
                        ? 'bg-blue-50 font-medium text-blue-700'
                        : 'hover:bg-neutral-200/70'
                    }`}
                  >
                    <Square className="h-2.5 w-2.5" />
                    <span>Bordo</span>
                  </button>
                  {columns.length > 1 && (
                    <>
                      <button
                        type="button"
                        disabled={colIdx === 0}
                        title="Sposta box a sinistra"
                        onClick={() => moveColumn(colIdx, -1)}
                        className="rounded p-0.5 hover:bg-neutral-200/80 disabled:opacity-30"
                      >
                        <ArrowLeft className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={colIdx === columns.length - 1}
                        title="Sposta box a destra"
                        onClick={() => moveColumn(colIdx, 1)}
                        className="rounded p-0.5 hover:bg-neutral-200/80 disabled:opacity-30"
                      >
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Nested Child Blocks inside this Box */}
            {(col.blocks || []).length === 0 && canEdit && (
              <div className="rounded border border-dashed border-neutral-300 px-3 py-5 text-center text-[11.5px] text-neutral-400">
                Box vuoto — aggiungi elementi qui sotto
              </div>
            )}

            {(col.blocks || []).map((child, childIdx) => (
              <div
                key={childIdx}
                className={`group/child relative w-full ${
                  canEdit
                    ? 'rounded-[3px] p-0.5 hover:outline hover:outline-1 hover:outline-blue-400/80'
                    : ''
                }`}
              >
                {canEdit && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="pointer-events-none absolute -top-5 right-0 z-30 inline-flex items-center gap-0.5 rounded bg-neutral-900/90 px-1 py-0.5 text-[9.5px] text-white opacity-0 shadow transition-opacity group-hover/child:pointer-events-auto group-hover/child:opacity-100"
                  >
                    <button
                      type="button"
                      disabled={childIdx === 0}
                      title="Sposta su nel box"
                      onClick={() => moveChildVertical(colIdx, childIdx, -1)}
                      className="rounded p-0.5 hover:bg-white/20 disabled:opacity-30"
                    >
                      <ArrowUp className="h-2.5 w-2.5" />
                    </button>
                    <button
                      type="button"
                      disabled={childIdx === col.blocks.length - 1}
                      title="Sposta giù nel box"
                      onClick={() => moveChildVertical(colIdx, childIdx, 1)}
                      className="rounded p-0.5 hover:bg-white/20 disabled:opacity-30"
                    >
                      <ArrowDown className="h-2.5 w-2.5" />
                    </button>
                    {columns.length > 1 && (
                      <>
                        <button
                          type="button"
                          disabled={colIdx === 0}
                          title="Sposta nel box a sinistra"
                          onClick={() => moveChildToSiblingBox(colIdx, childIdx, -1)}
                          className="rounded p-0.5 hover:bg-white/20 disabled:opacity-30"
                        >
                          <ArrowLeft className="h-2.5 w-2.5" />
                        </button>
                        <button
                          type="button"
                          disabled={colIdx === columns.length - 1}
                          title="Sposta nel box a destra"
                          onClick={() => moveChildToSiblingBox(colIdx, childIdx, 1)}
                          className="rounded p-0.5 hover:bg-white/20 disabled:opacity-30"
                        >
                          <ArrowRight className="h-2.5 w-2.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      title="Duplica elemento"
                      onClick={() => duplicateChild(colIdx, childIdx)}
                      className="rounded p-0.5 hover:bg-white/20"
                    >
                      <Copy className="h-2.5 w-2.5" />
                    </button>
                    <button
                      type="button"
                      title="Modifica stile/dettagli nell'Inspector"
                      onClick={onFocusInspector}
                      className="rounded px-1 py-0.5 text-[9px] font-medium hover:bg-blue-600"
                    >
                      Opzioni
                    </button>
                    <button
                      type="button"
                      title="Rimuovi elemento dal box"
                      onClick={() => removeChild(colIdx, childIdx)}
                      className="rounded p-0.5 text-red-200 hover:bg-red-500 hover:text-white"
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                  </div>
                )}

                <BlockSurfaceWrapper block={child} canEdit={canEdit}>
                  {renderChildContent(child, colIdx, childIdx)}
                </BlockSurfaceWrapper>
              </div>
            ))}

            {/* Inline "+ Aggiungi elemento nel Box" Picker (Editor Only) */}
            {canEdit && (
              <div onClick={(e) => e.stopPropagation()} className="mt-auto pt-1">
                {openAddColIdx === colIdx ? (
                  <div className="rounded border border-blue-200 bg-white/95 p-2 shadow-sm">
                    <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-semibold text-blue-700">
                      <span>Aggiungi in Box {colIdx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setOpenAddColIdx(null)}
                        className="text-neutral-400 hover:text-neutral-700"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {CONTAINER_CHILD_PRESETS.map((p) => (
                        <button
                          key={p.preset}
                          type="button"
                          onClick={() => addChild(colIdx, p.preset)}
                          className="rounded border border-neutral-200 bg-neutral-50 px-2 py-1 text-[10.5px] font-medium text-neutral-800 transition-colors hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700"
                        >
                          + {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOpenAddColIdx(colIdx)}
                    className="inline-flex w-full items-center justify-center gap-1 rounded-[4px] border border-dashed border-blue-300/90 bg-blue-50/35 px-2.5 py-1.5 text-[11px] font-medium text-blue-600 transition-colors hover:border-blue-500 hover:bg-blue-50"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Aggiungi elemento nel box</span>
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
