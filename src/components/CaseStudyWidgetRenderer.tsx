import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  ChevronDown,
  Code2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  ActionButtonItem,
  AlignOption,
  CaseStudyBlock,
  CaseStudyItem,
  CaseStudyMetaRow,
} from '../types/portfolio';
import { safeUrl } from '../utils/helpers';
import { plainTextToHtml, sanitizeRichHtml } from '../utils/richText';
import { InlineButtonsRow } from './ActionButton';
import { CodeSnippetBox } from './CodeWidgetRenderer';
import { EditableText } from './EditableText';

const BOX_ALIGN_CLS: Record<AlignOption, string> = {
  left: 'mr-auto ml-0',
  center: 'mx-auto',
  right: 'ml-auto mr-0',
};

interface CaseStudyDetailBodyProps {
  item: CaseStudyItem;
  metaWidth: number;
  canEdit: boolean;
  stickyMeta?: boolean;
  onUpdateItem: (patch: Partial<CaseStudyItem>) => void;
  onQuickUploadImage: () => void;
  onOpenLightbox: (src: string) => void;
  onNavigateHash: (hash: string) => void;
}

const CaseStudyDetailBody: React.FC<CaseStudyDetailBodyProps> = ({
  item,
  metaWidth,
  canEdit,
  stickyMeta = false,
  onUpdateItem,
  onQuickUploadImage,
  onOpenLightbox,
  onNavigateHash,
}) => {
  const richRef = useRef<HTMLDivElement | null>(null);
  const safeHtml = sanitizeRichHtml(item.richHtml || plainTextToHtml(item.body || ''));
  const cleanImg = safeUrl(item.imageUrl);
  const metadata = item.metadata || [];

  useEffect(() => {
    const el = richRef.current;
    if (!el || document.activeElement === el) return;
    if (el.innerHTML !== safeHtml) {
      el.innerHTML = safeHtml;
    }
  }, [safeHtml]);

  const updateMeta = (mIdx: number, patch: Partial<CaseStudyMetaRow>) => {
    onUpdateItem({
      metadata: metadata.map((m, i) => (i === mIdx ? { ...m, ...patch } : m)),
    });
  };

  const addMeta = () => {
    onUpdateItem({
      metadata: [
        ...metadata,
        {
          id: `meta-${Date.now().toString(36)}`,
          label: 'Voce',
          value: 'Dettaglio',
        },
      ],
    });
  };

  const removeMeta = (mIdx: number) => {
    onUpdateItem({
      metadata: metadata.filter((_, i) => i !== mIdx),
    });
  };

  return (
    <div
      className="cs-detail-grid"
      style={
        {
          '--cs-meta-w': `${Math.max(160, Math.min(360, metaWidth))}px`,
        } as React.CSSProperties
      }
    >
      {/* LEFT COLUMN: STRUCTURED METADATA */}
      <aside className={`cs-meta-aside min-w-0 ${stickyMeta ? 'is-sticky' : ''}`}>
        <dl className="divide-y border-t" style={{ borderColor: 'var(--border-color)' }}>
          {metadata.map((row, mIdx) => (
            <div
              key={row.id || mIdx}
              className="group/meta relative flex flex-col gap-0.5 py-2.5"
              style={{ borderColor: 'var(--border-color)' }}
            >
              {canEdit && (
                <button
                  type="button"
                  title="Rimuovi metadato"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeMeta(mIdx);
                  }}
                  className="absolute right-0 top-2 rounded p-0.5 text-neutral-400 opacity-0 transition-opacity hover:bg-red-50 hover:text-red-600 group-hover/meta:opacity-100"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
              <dt
                className="text-[11px] font-medium uppercase tracking-[0.06em]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <EditableText
                  as="span"
                  value={row.label}
                  editable={canEdit}
                  placeholder="Etichetta..."
                  onCommit={(label) => updateMeta(mIdx, { label })}
                />
              </dt>
              <dd className="text-[13.5px] font-medium leading-snug">
                <EditableText
                  as="span"
                  value={row.value}
                  editable={canEdit}
                  multiline
                  placeholder="Valore..."
                  onCommit={(value) => updateMeta(mIdx, { value })}
                />
              </dd>
            </div>
          ))}
        </dl>

        {canEdit && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              addMeta();
            }}
            className="mt-2.5 inline-flex items-center gap-1 rounded-[4px] border border-dashed border-blue-400/80 px-2.5 py-1 text-[11px] font-medium text-blue-600 hover:bg-blue-50"
          >
            <Plus className="h-3 w-3" />
            <span>Metadato</span>
          </button>
        )}
      </aside>

      {/* RIGHT COLUMN: OPTIONAL VISUAL + RICH TEXT + LINK BUTTONS */}
      <div className="min-w-0 space-y-4">
        {(cleanImg || canEdit) && (
          <figure className="w-full">
            {cleanImg ? (
              <div
                className="group/frame relative overflow-hidden rounded-[4px] border"
                style={{
                  borderColor: 'var(--border-color)',
                  backgroundColor: 'var(--surface-color)',
                }}
              >
                {canEdit && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickUploadImage();
                    }}
                    className="absolute right-2 top-2 z-20 inline-flex items-center gap-1 rounded bg-neutral-900/90 px-2 py-1 text-[10.5px] font-medium text-white opacity-0 transition-opacity hover:bg-blue-600 group-hover/frame:opacity-100"
                  >
                    <Camera className="h-3 w-3" />
                    <span>Cambia foto</span>
                  </button>
                )}
                <img
                  src={cleanImg}
                  alt={item.imageCaption || item.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onClick={() => !canEdit && onOpenLightbox(cleanImg)}
                  className={`block h-auto w-full ${!canEdit ? 'cursor-zoom-in' : ''}`}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickUploadImage();
                }}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-dashed px-3 py-1.5 text-[11.5px] font-medium transition-colors hover:border-blue-600 hover:text-blue-600"
                style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Aggiungi immagine caso studio (opzionale)</span>
              </button>
            )}
            {cleanImg && (item.imageCaption || canEdit) && (
              <figcaption
                className="mt-1.5 text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                <EditableText
                  as="span"
                  value={item.imageCaption || ''}
                  editable={canEdit}
                  placeholder="Didascalia immagine..."
                  onCommit={(imageCaption) => onUpdateItem({ imageCaption })}
                />
              </figcaption>
            )}
          </figure>
        )}

        {canEdit ? (
          <div
            ref={richRef}
            contentEditable
            suppressContentEditableWarning
            onClick={(e) => e.stopPropagation()}
            onBlur={(e) => {
              const clean = sanitizeRichHtml(e.currentTarget.innerHTML);
              const plain = (e.currentTarget.innerText || '').trim();
              onUpdateItem({ richHtml: clean, body: plain });
            }}
            dangerouslySetInnerHTML={{ __html: safeHtml }}
            className="editor-editable rich-text-content text-[14.5px] leading-[1.72]"
          />
        ) : (
          <div
            className="rich-text-content text-[14.5px] leading-[1.72]"
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />
        )}

        {/* Optional Code Box inside the Case Study */}
        {item.code && item.code.trim().length > 0 ? (
          <CodeSnippetBox
            title={item.codeTitle || ''}
            language={item.codeLanguage || 'apps-script'}
            code={item.code}
            theme="dark"
            showLineNumbers={true}
            showCopyButton={true}
            maxHeight={380}
            canEdit={canEdit}
            onChange={(patch) =>
              onUpdateItem({
                ...(patch.title !== undefined ? { codeTitle: patch.title } : {}),
                ...(patch.language !== undefined ? { codeLanguage: patch.language } : {}),
                ...(patch.code !== undefined ? { code: patch.code } : {}),
              })
            }
            onRemove={() => onUpdateItem({ code: '', codeTitle: '' })}
          />
        ) : (
          canEdit && (
            <div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateItem({
                    codeTitle: 'Code.gs',
                    codeLanguage: 'apps-script',
                    code: '// Incolla qui il tuo codice...\n',
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-dashed px-3 py-1.5 text-[11.5px] font-medium transition-colors hover:border-blue-600 hover:text-blue-600"
                style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>+ Aggiungi box codice</span>
              </button>
            </div>
          )
        )}

        <InlineButtonsRow
          buttons={item.buttons}
          align="left"
          canEdit={canEdit}
          onChangeButtons={(buttons: ActionButtonItem[]) => onUpdateItem({ buttons })}
          onNavigateHash={onNavigateHash}
          addLabel="+ Bottone link"
        />
      </div>
    </div>
  );
};

interface CaseStudyWidgetRendererProps {
  block: CaseStudyBlock;
  canEdit: boolean;
  onUpdateItems: (items: CaseStudyItem[]) => void;
  onQuickUploadItem: (itemIdx: number) => void;
  onOpenLightbox: (src: string) => void;
  onNavigateHash: (hash: string) => void;
}

export const CaseStudyWidgetRenderer: React.FC<CaseStudyWidgetRendererProps> = ({
  block,
  canEdit,
  onUpdateItems,
  onQuickUploadItem,
  onOpenLightbox,
  onNavigateHash,
}) => {
  const items = block.items || [];
  const openMode = block.openMode || 'accordion';
  const listLayout = block.listLayout || 'list';
  const metaWidth = block.metaWidth ?? 240;

  const [openIds, setOpenIds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    if (openMode === 'accordion' && block.firstOpen && items[0]) {
      initial.add(items[0].id);
    }
    return initial;
  });

  const [modalIdx, setModalIdx] = useState<number | null>(null);

  useEffect(() => {
    if (modalIdx === null) return;
    if (modalIdx >= items.length) {
      setModalIdx(null);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalIdx(null);
      } else if (e.key === 'ArrowRight' && items.length > 1) {
        setModalIdx((prev) => (prev === null ? null : (prev + 1) % items.length));
      } else if (e.key === 'ArrowLeft' && items.length > 1) {
        setModalIdx((prev) => (prev === null ? null : (prev - 1 + items.length) % items.length));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modalIdx, items.length]);

  const updateItem = (idx: number, patch: Partial<CaseStudyItem>) => {
    onUpdateItems(items.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const toggleAccordion = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(block.allowMultiple ? prev : []);
      if (prev.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleOpenTrigger = (item: CaseStudyItem, idx: number) => {
    if (openMode === 'modal') {
      setModalIdx(idx);
    } else {
      toggleAccordion(item.id);
    }
  };

  const alignCls = BOX_ALIGN_CLS[block.align || 'left'];
  const activeModalItem = modalIdx !== null ? items[modalIdx] : null;

  // Determine active expanded card for grid+accordion mode (shown as a clean full-width drawer right below the grid)
  const gridOpenIndices =
    openMode === 'accordion' && listLayout !== 'list'
      ? items
          .map((it, idx) => (openIds.has(it.id) ? idx : -1))
          .filter((idx) => idx >= 0)
      : [];

  return (
    <div
      className={`cs-container w-full ${alignCls}`}
      style={{ maxWidth: block.width || '100%' }}
    >
      {/* LIST LAYOUT (Minimalist Editorial Rows) */}
      {listLayout === 'list' ? (
        <div
          className="divide-y border-y"
          style={{ borderColor: 'var(--border-color)' }}
        >
          {items.map((item, idx) => {
            const isOpen = openMode === 'accordion' && openIds.has(item.id);
            const cleanThumb = safeUrl(item.imageUrl);
            const ctaText =
              item.ctaLabel?.trim() ||
              (openMode === 'modal' ? 'Apri caso studio' : isOpen ? 'Chiudi' : 'Approfondisci');

            return (
              <article
                key={item.id || idx}
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div className="cs-row-head py-4">
                  <div className="flex w-full min-w-0 flex-1 items-start gap-4">
                    {cleanThumb && (
                      <div
                        className="cs-row-thumb h-14 w-20 shrink-0 overflow-hidden rounded-[3px] border"
                        style={{
                          borderColor: 'var(--border-color)',
                          backgroundColor: 'var(--surface-color)',
                        }}
                      >
                        <img
                          src={cleanThumb}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      {(item.eyebrow || canEdit) && (
                        <div
                          className="mb-1 text-[11px] font-medium uppercase tracking-[0.06em]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <EditableText
                            as="span"
                            value={item.eyebrow || ''}
                            editable={canEdit}
                            placeholder="Anno · Categoria..."
                            onCommit={(eyebrow) => updateItem(idx, { eyebrow })}
                          />
                        </div>
                      )}
                      {canEdit ? (
                        <EditableText
                          as="h3"
                          value={item.title}
                          editable={true}
                          placeholder="Titolo caso studio..."
                          onCommit={(title) => updateItem(idx, { title })}
                          className="text-[17px] font-semibold leading-snug tracking-[-0.015em]"
                          style={{ fontFamily: 'var(--font-display)' }}
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenTrigger(item, idx)}
                          className="text-left text-[17px] font-semibold leading-snug tracking-[-0.015em] transition-opacity hover:opacity-70"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          {item.title}
                        </button>
                      )}
                      {(item.summary || canEdit) && (
                        <div
                          className="mt-1 text-[13.5px] leading-relaxed"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <EditableText
                            as="p"
                            value={item.summary || ''}
                            editable={canEdit}
                            placeholder="Breve sintesi visibile nella pagina principale..."
                            onCommit={(summary) => updateItem(idx, { summary })}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-expanded={openMode === 'accordion' ? isOpen : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenTrigger(item, idx);
                    }}
                    className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-[4px] border px-3.5 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-75 whitespace-nowrap"
                    style={{
                      borderColor: isOpen ? 'var(--accent-color)' : 'var(--border-color)',
                      color: isOpen ? 'var(--accent-color)' : 'var(--text-primary)',
                      backgroundColor: isOpen ? 'var(--surface-color)' : 'transparent',
                    }}
                  >
                    <span>
                      {openMode === 'accordion' && isOpen ? 'Chiudi' : ctaText}
                    </span>
                    {openMode === 'modal' ? (
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    )}
                  </button>
                </div>

                {/* Inline Expandable Accordion Detail (Metadata Left + Text Right) */}
                {isOpen && (
                  <div
                    className="mb-5 rounded-[6px] border p-5 sm:p-6"
                    style={{
                      backgroundColor: 'var(--surface-color)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    <CaseStudyDetailBody
                      item={item}
                      metaWidth={metaWidth}
                      canEdit={canEdit}
                      onUpdateItem={(patch) => updateItem(idx, patch)}
                      onQuickUploadImage={() => onQuickUploadItem(idx)}
                      onOpenLightbox={onOpenLightbox}
                      onNavigateHash={onNavigateHash}
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        /* CARD GRID LAYOUT (2 or 3 clean cards + expandable panel or modal) */
        <div className="space-y-4">
          <div
            className={`cs-card-grid ${listLayout === 'grid-3' ? 'cs-cols-3' : 'cs-cols-2'}`}
          >
            {items.map((item, idx) => {
              const isOpen = openMode === 'accordion' && openIds.has(item.id);
              const cleanThumb = safeUrl(item.imageUrl);
              const ctaText =
                item.ctaLabel?.trim() ||
                (openMode === 'modal' ? 'Apri caso studio' : isOpen ? 'Chiudi' : 'Approfondisci');

              return (
                <article
                  key={item.id || idx}
                  className="flex min-w-0 flex-col justify-between gap-4 rounded-[6px] border p-5 transition-colors"
                  style={{
                    backgroundColor: 'var(--surface-color)',
                    borderColor: isOpen ? 'var(--accent-color)' : 'var(--border-color)',
                  }}
                >
                  <div className="space-y-2.5">
                    {cleanThumb && (
                      <div
                        className="aspect-[16/10] w-full overflow-hidden rounded-[4px] border"
                        style={{
                          borderColor: 'var(--border-color)',
                          backgroundColor: 'var(--bg-color)',
                        }}
                      >
                        <img
                          src={cleanThumb}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    {(item.eyebrow || canEdit) && (
                      <div
                        className="text-[11px] font-medium uppercase tracking-[0.06em]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <EditableText
                          as="span"
                          value={item.eyebrow || ''}
                          editable={canEdit}
                          placeholder="Anno · Categoria..."
                          onCommit={(eyebrow) => updateItem(idx, { eyebrow })}
                        />
                      </div>
                    )}
                    <EditableText
                      as="h3"
                      value={item.title}
                      editable={canEdit}
                      placeholder="Titolo caso studio..."
                      onCommit={(title) => updateItem(idx, { title })}
                      className="text-[16.5px] font-semibold leading-snug tracking-[-0.015em]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    />
                    {(item.summary || canEdit) && (
                      <EditableText
                        as="p"
                        value={item.summary || ''}
                        editable={canEdit}
                        placeholder="Breve descrizione..."
                        onCommit={(summary) => updateItem(idx, { summary })}
                        className="text-[13.5px] leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      />
                    )}
                  </div>

                  <div>
                    <button
                      type="button"
                      aria-expanded={openMode === 'accordion' ? isOpen : undefined}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenTrigger(item, idx);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-[4px] border px-3.5 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-75 whitespace-nowrap"
                      style={{
                        borderColor: 'var(--accent-color)',
                        color: 'var(--accent-color)',
                        backgroundColor: 'transparent',
                      }}
                    >
                      <span>{openMode === 'accordion' && isOpen ? 'Chiudi' : ctaText}</span>
                      {openMode === 'modal' ? (
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Full-width expanded drawer below the card grid when in grid+accordion mode */}
          {gridOpenIndices.map((openIdx) => {
            const openItem = items[openIdx];
            if (!openItem) return null;
            return (
              <div
                key={openItem.id || openIdx}
                className="rounded-[6px] border p-5 sm:p-7"
                style={{
                  backgroundColor: 'var(--surface-color)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div
                  className="mb-5 flex items-start justify-between gap-4 border-b pb-3.5"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <div>
                    {openItem.eyebrow && (
                      <div
                        className="mb-1 text-[11px] font-medium uppercase tracking-[0.06em]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {openItem.eyebrow}
                      </div>
                    )}
                    <h4
                      className="text-[19px] font-semibold tracking-[-0.02em]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {openItem.title}
                    </h4>
                  </div>
                  <button
                    type="button"
                    aria-label="Chiudi approfondimento"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleAccordion(openItem.id);
                    }}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border transition-opacity hover:opacity-70"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <CaseStudyDetailBody
                  item={openItem}
                  metaWidth={metaWidth}
                  canEdit={canEdit}
                  onUpdateItem={(patch) => updateItem(openIdx, patch)}
                  onQuickUploadImage={() => onQuickUploadItem(openIdx)}
                  onOpenLightbox={onOpenLightbox}
                  onNavigateHash={onNavigateHash}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* CASE STUDY MODAL OVERLAY (Portaled to body so container-type / overflow-hidden never clips it) */}
      {openMode === 'modal' &&
        activeModalItem &&
        modalIdx !== null &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeModalItem.title}
            onClick={() => setModalIdx(null)}
            className="fixed inset-0 z-[950] flex items-center justify-center bg-black/70 p-3 backdrop-blur-[2px] sm:p-6"
          >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-[960px] flex-col overflow-hidden rounded-[8px] border shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-color)',
              color: 'var(--text-primary)',
              borderColor: 'var(--border-color)',
            }}
          >
            {/* Modal Header */}
            <header
              className="flex items-start justify-between gap-4 border-b px-5 py-4 sm:px-7 sm:py-5"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="min-w-0 flex-1">
                {activeModalItem.eyebrow && (
                  <p
                    className="mb-1 text-[11px] font-medium uppercase tracking-[0.06em]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {activeModalItem.eyebrow}
                  </p>
                )}
                <h3
                  className="text-[20px] font-semibold leading-tight tracking-[-0.02em] sm:text-[24px]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {activeModalItem.title}
                </h3>
                {activeModalItem.summary && (
                  <p
                    className="mt-1.5 text-[13.5px] leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {activeModalItem.summary}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {items.length > 1 && (
                  <>
                    <span
                      className="mr-1 hidden text-[11px] tabular-nums sm:inline"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {modalIdx + 1} / {items.length}
                    </span>
                    <button
                      type="button"
                      aria-label="Caso studio precedente"
                      onClick={() =>
                        setModalIdx((modalIdx - 1 + items.length) % items.length)
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded border transition-opacity hover:opacity-70"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Caso studio successivo"
                      onClick={() => setModalIdx((modalIdx + 1) % items.length)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded border transition-opacity hover:opacity-70"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  aria-label="Chiudi caso studio"
                  onClick={() => setModalIdx(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded border transition-opacity hover:opacity-70"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Modal Scrollable Body: Metadata Left + Rich Text & Visual Right */}
            <div className="cs-container overflow-y-auto px-5 py-6 sm:px-7 sm:py-7">
              <CaseStudyDetailBody
                item={activeModalItem}
                metaWidth={metaWidth}
                canEdit={canEdit}
                stickyMeta={true}
                onUpdateItem={(patch) => updateItem(modalIdx, patch)}
                onQuickUploadImage={() => onQuickUploadItem(modalIdx)}
                onOpenLightbox={onOpenLightbox}
                onNavigateHash={(hash) => {
                  setModalIdx(null);
                  onNavigateHash(hash);
                }}
              />
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
