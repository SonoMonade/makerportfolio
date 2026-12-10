import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  EyeOff,
  MapPin,
  Send,
} from 'lucide-react';
import {
  AccordionBlock,
  ActionButtonItem,
  AlignOption,
  BlockOwnerKind,
  ContentBlock,
  ExtendedAlignOption,
  FormBlock,
  GalleryBlock,
  HeadingBlock,
  MapBlock,
  TabsBlock,
  TextBlock,
} from '../types/portfolio';
import { safeUrl } from '../utils/helpers';
import {
  buildOpenStreetMapEmbedUrl,
  computeBlockBoxStyle,
  plainTextToHtml,
  sanitizeRichHtml,
} from '../utils/richText';
import { InlineButtonsRow } from './ActionButton';
import { EditableText } from './EditableText';

const BOX_ALIGN_CLS: Record<AlignOption, string> = {
  left: 'mr-auto ml-0',
  center: 'mx-auto',
  right: 'ml-auto mr-0',
};

const EXT_TEXT_ALIGN_CLS: Record<ExtendedAlignOption, string> = {
  left: 'mr-auto ml-0 text-left',
  center: 'mx-auto text-center',
  right: 'ml-auto mr-0 text-right',
  justify: 'mr-auto ml-0 text-justify',
};

const HEADING_BASE_SIZES: Record<HeadingBlock['tag'], string> = {
  h1: 'calc(2.15rem * var(--heading-scale, 1))',
  h2: 'calc(1.6rem * var(--heading-scale, 1))',
  h3: 'calc(1.25rem * var(--heading-scale, 1))',
  h4: 'calc(1.05rem * var(--heading-scale, 1))',
  h5: 'calc(0.95rem * var(--heading-scale, 1))',
  h6: 'calc(0.85rem * var(--heading-scale, 1))',
};

interface BlockSurfaceWrapperProps {
  block: ContentBlock;
  canEdit: boolean;
  children: React.ReactNode;
}

export const BlockSurfaceWrapper: React.FC<BlockSurfaceWrapperProps> = ({
  block,
  canEdit,
  children,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const motion = block.advanced?.motion || 'none';
  const [revealed, setRevealed] = useState(motion === 'none');

  useEffect(() => {
    if (motion === 'none') {
      setRevealed(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }
    setRevealed(false);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setRevealed(true);
            io.disconnect();
          }
        });
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [motion]);

  const { outerMargin, surfaceStyle, textStyle, bgVideoUrl, bgOverlayOpacity } =
    computeBlockBoxStyle(block);

  const adv = block.advanced;
  const hiddenLabels: string[] = [];
  if (adv?.hideDesktop) hiddenLabels.push('Desktop');
  if (adv?.hideTablet) hiddenLabels.push('Tablet');
  if (adv?.hideMobile) hiddenLabels.push('Mobile');

  const visibilityClasses = [
    adv?.hideDesktop ? 'hide-on-desktop' : '',
    adv?.hideTablet ? 'hide-on-tablet' : '',
    adv?.hideMobile ? 'hide-on-mobile' : '',
    canEdit && hiddenLabels.length > 0 ? 'editor-preview-ghost' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const motionClasses =
    motion !== 'none'
      ? `el-motion motion-${motion} ${revealed ? 'motion-visible' : 'motion-hidden'}`
      : '';

  const hasVideoOrImageBg =
    Boolean(bgVideoUrl) ||
    (block.style?.background?.type === 'image' && Boolean(block.style?.background?.imageUrl));

  return (
    <div
      ref={ref}
      className={`relative w-full ${visibilityClasses} ${motionClasses}`}
      style={{
        ...outerMargin,
        opacity: canEdit && hiddenLabels.length > 0 ? 0.55 : undefined,
      }}
    >
      {canEdit && hiddenLabels.length > 0 && (
        <div className="mb-1 inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
          <EyeOff className="h-3 w-3" />
          <span>Nascosto su: {hiddenLabels.join(', ')}</span>
        </div>
      )}

      <div
        className="relative w-full"
        style={{
          ...surfaceStyle,
          ...textStyle,
        }}
      >
        {bgVideoUrl && (
          <video
            src={bgVideoUrl}
            autoPlay
            muted
            loop
            playsInline
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        )}
        {hasVideoOrImageBg && bgOverlayOpacity > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundColor: `rgba(0, 0, 0, ${bgOverlayOpacity})` }}
          />
        )}
        <div className={hasVideoOrImageBg ? 'relative z-10' : ''}>{children}</div>
      </div>
    </div>
  );
};

/* ---------------- 1. HEADING WIDGET ---------------- */
export const HeadingWidgetRenderer: React.FC<{
  block: HeadingBlock;
  canEdit: boolean;
  onUpdateText: (text: string) => void;
  onNavigateHash: (hash: string) => void;
}> = ({ block, canEdit, onUpdateText, onNavigateHash }) => {
  const Tag = block.tag || 'h2';
  const typo = block.style?.typography;
  const alignCls = EXT_TEXT_ALIGN_CLS[block.align || 'left'];
  const color =
    block.style?.headingColor ||
    block.style?.textColor ||
    (block.useAccentColor ? 'var(--accent-color)' : 'var(--text-primary)');

  const headingStyle: React.CSSProperties = {
    fontFamily: typo?.fontFamily ? undefined : 'var(--font-display)',
    fontSize: typo?.fontSize ? undefined : HEADING_BASE_SIZES[Tag],
    fontWeight: typo?.fontWeight ? undefined : ('var(--heading-weight, 600)' as unknown as number),
    textTransform: typo?.textTransform
      ? undefined
      : ('var(--heading-transform, none)' as React.CSSProperties['textTransform']),
    letterSpacing:
      typo?.letterSpacing !== undefined ? undefined : 'var(--heading-letter-spacing, -0.02em)',
    lineHeight: typo?.lineHeight ? undefined : 1.2,
    color,
    textWrap: 'balance',
  };

  const inner = canEdit ? (
    <EditableText
      as={Tag}
      value={block.text}
      editable={true}
      placeholder="Scrivi un titolo..."
      onCommit={onUpdateText}
      className="w-full"
      style={headingStyle}
    />
  ) : block.linkUrl?.trim() ? (
    block.linkUrl.trim().startsWith('#') ? (
      <button
        type="button"
        onClick={() => onNavigateHash(block.linkUrl!.trim())}
        className="w-full text-inherit transition-opacity hover:opacity-70"
        style={{ textAlign: block.align || 'left' }}
      >
        <Tag style={headingStyle}>{block.text}</Tag>
      </button>
    ) : (
      <a
        href={safeUrl(block.linkUrl) || '#'}
        target="_blank"
        rel="noopener noreferrer"
        className="block transition-opacity hover:opacity-70"
      >
        <Tag style={headingStyle}>{block.text}</Tag>
      </a>
    )
  ) : (
    <Tag style={headingStyle}>{block.text}</Tag>
  );

  return (
    <div className={`w-full ${alignCls}`} style={{ maxWidth: block.width || '100%' }}>
      {inner}
    </div>
  );
};

/* ---------------- 2. RICH TEXT WIDGET ---------------- */
export const RichTextWidgetRenderer: React.FC<{
  block: TextBlock;
  canEdit: boolean;
  onUpdateHeading: (val: string) => void;
  onUpdateRichText: (cleanHtml: string, plainText: string) => void;
  onUpdateButtons?: (buttons: ActionButtonItem[]) => void;
  onNavigateHash?: (hash: string) => void;
}> = ({
  block,
  canEdit,
  onUpdateHeading,
  onUpdateRichText,
  onUpdateButtons,
  onNavigateHash,
}) => {
  const alignCls = EXT_TEXT_ALIGN_CLS[block.align || 'left'];
  const editableRef = useRef<HTMLDivElement | null>(null);
  const safeHtml = sanitizeRichHtml(block.richHtml || plainTextToHtml(block.text));

  useEffect(() => {
    const el = editableRef.current;
    if (!el || document.activeElement === el) return;
    if (el.innerHTML !== safeHtml) {
      el.innerHTML = safeHtml;
    }
  }, [safeHtml]);

  const headingColor =
    block.style?.headingColor || (block.accentHeading ? 'var(--accent-color)' : undefined);

  return (
    <div className={`w-full ${alignCls}`} style={{ maxWidth: block.width || '68ch' }}>
      {(block.heading || canEdit) && (
        <EditableText
          as="h3"
          value={block.heading || ''}
          editable={canEdit}
          placeholder="Titolo paragrafo (opzionale)..."
          onCommit={onUpdateHeading}
          className="mb-2 text-[18px] font-semibold leading-snug"
          style={{
            fontFamily: block.style?.typography?.fontFamily ? undefined : 'var(--font-display)',
            color: headingColor,
          }}
        />
      )}

      {canEdit ? (
        <div
          ref={editableRef}
          contentEditable
          suppressContentEditableWarning
          onBlur={(e) => {
            const clean = sanitizeRichHtml(e.currentTarget.innerHTML);
            const plain = (e.currentTarget.innerText || '').trim();
            onUpdateRichText(clean, plain);
          }}
          dangerouslySetInnerHTML={{ __html: safeHtml }}
          className="editor-editable rich-text-content leading-relaxed"
        />
      ) : (
        <div
          className="rich-text-content leading-relaxed"
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />
      )}

      {onUpdateButtons && (
        <InlineButtonsRow
          buttons={block.buttons}
          align={block.align || 'left'}
          canEdit={canEdit}
          onChangeButtons={onUpdateButtons}
          onNavigateHash={onNavigateHash || (() => undefined)}
          addLabel="+ Bottone link"
        />
      )}
    </div>
  );
};

/* ---------------- 3. GALLERY / CAROUSEL WIDGET ---------------- */
export const GalleryWidgetRenderer: React.FC<{
  block: GalleryBlock;
  kind: BlockOwnerKind;
  ownerIdx: number;
  blockIdx: number;
  canEdit: boolean;
  onOpenLightbox: (src: string) => void;
  onQuickUploadGallery: (itemIdx: number) => void;
  onUpdateGalleryItem: (itemIdx: number, patch: { caption?: string }) => void;
  onMoveGalleryItem: (itemIdx: number, dir: -1 | 1) => void;
}> = ({
  block,
  canEdit,
  onOpenLightbox,
  onQuickUploadGallery,
  onUpdateGalleryItem,
  onMoveGalleryItem,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const items = block.items || [];
  const total = items.length;
  const perView = Math.max(1, Math.min(3, block.slidesPerView || 1));
  const maxIndex = Math.max(0, total - perView);
  const current = Math.min(slideIdx, maxIndex);

  useEffect(() => {
    if (slideIdx > maxIndex) setSlideIdx(maxIndex);
  }, [slideIdx, maxIndex]);

  const aspectStyle: React.CSSProperties =
    block.aspect && block.aspect !== 'auto' ? { aspectRatio: block.aspect } : {};

  const renderCard = (item: GalleryBlock['items'][number], idx: number) => {
    const cleanUrl = safeUrl(item.imageUrl);
    return (
      <figure key={item.id || idx} className="group/gal relative flex min-w-0 flex-col">
        <div
          className="relative w-full overflow-hidden rounded-[4px] border"
          style={{
            backgroundColor: 'var(--surface-color)',
            borderColor: 'var(--border-color)',
            ...aspectStyle,
          }}
        >
          {canEdit && (
            <div className="absolute right-2 top-2 z-10 flex items-center gap-1 opacity-0 transition-opacity group-hover/gal:opacity-100">
              {idx > 0 && (
                <button
                  type="button"
                  title="Sposta a sinistra"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveGalleryItem(idx, -1);
                  }}
                  className="inline-flex h-6 w-6 items-center justify-center rounded bg-neutral-900/90 text-white hover:bg-blue-600"
                >
                  <ArrowLeft className="h-3 w-3" />
                </button>
              )}
              {idx < total - 1 && (
                <button
                  type="button"
                  title="Sposta a destra"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveGalleryItem(idx, 1);
                  }}
                  className="inline-flex h-6 w-6 items-center justify-center rounded bg-neutral-900/90 text-white hover:bg-blue-600"
                >
                  <ArrowRight className="h-3 w-3" />
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickUploadGallery(idx);
                }}
                className="inline-flex items-center gap-1 rounded bg-neutral-900/90 px-2 py-1 text-[10.5px] font-medium text-white hover:bg-blue-600"
              >
                <Camera className="h-3 w-3" />
                <span>Foto</span>
              </button>
            </div>
          )}

          {cleanUrl ? (
            <img
              src={cleanUrl}
              alt={item.caption || `Foto ${idx + 1}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onClick={() => !canEdit && onOpenLightbox(cleanUrl)}
              className={`block w-full ${!canEdit ? 'cursor-zoom-in' : ''} ${
                block.aspect && block.aspect !== 'auto' ? 'h-full' : 'h-auto'
              }`}
              style={{ objectFit: block.imgFit || 'cover' }}
            />
          ) : item.svg ? (
            <div
              className="w-full [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
              dangerouslySetInnerHTML={{ __html: item.svg }}
            />
          ) : null}
        </div>
        {(item.caption || canEdit) && (
          <EditableText
            as="figcaption"
            value={item.caption || ''}
            editable={canEdit}
            placeholder="Didascalia..."
            onCommit={(val) => onUpdateGalleryItem(idx, { caption: val })}
            className="mt-1.5 text-xs"
            style={{ color: 'var(--text-secondary)' }}
          />
        )}
      </figure>
    );
  };

  if (block.displayMode === 'carousel') {
    return (
      <div className="relative w-full">
        <div className="overflow-hidden">
          <div
            className="grid transition-transform duration-300 ease-out"
            style={{
              gridAutoFlow: 'column',
              gridAutoColumns:
                perView === 1
                  ? '100%'
                  : `calc((100% - ${(perView - 1) * (block.gap ?? 16)}px) / ${perView})`,
              gap: `${block.gap ?? 16}px`,
              transform: `translateX(calc(-${current} * (${100 / perView}% + ${
                ((block.gap ?? 16) * (perView - 1)) / perView
              }px)))`,
            }}
          >
            {items.map(renderCard)}
          </div>
        </div>

        {total > perView && (
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {Array.from({ length: maxIndex + 1 }).map((_, dotIdx) => (
                <button
                  key={dotIdx}
                  type="button"
                  aria-label={`Slide ${dotIdx + 1}`}
                  onClick={() => setSlideIdx(dotIdx)}
                  className="h-2 rounded-full transition-all"
                  style={{
                    width: current === dotIdx ? '22px' : '8px',
                    backgroundColor:
                      current === dotIdx ? 'var(--accent-color)' : 'var(--border-color)',
                  }}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Slide precedente"
                onClick={() => setSlideIdx((c) => (c <= 0 ? maxIndex : c - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded border transition-opacity hover:opacity-70"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Slide successiva"
                onClick={() => setSlideIdx((c) => (c >= maxIndex ? 0 : c + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded border transition-opacity hover:opacity-70"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const cols = Math.max(1, Math.min(5, block.columns || 3));
  return (
    <div
      className="responsive-split grid items-start"
      style={{
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        gap: `${block.gap ?? 16}px`,
      }}
    >
      {items.map(renderCard)}
    </div>
  );
};

/* ---------------- 4. ACCORDION (FAQ) WIDGET ---------------- */
export const AccordionWidgetRenderer: React.FC<{
  block: AccordionBlock;
  canEdit: boolean;
  onUpdateItem: (idx: number, patch: { title?: string; content?: string }) => void;
}> = ({ block, canEdit, onUpdateItem }) => {
  const [openIds, setOpenIds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    if (block.firstOpen !== false && block.items?.[0]) {
      initial.add(block.items[0].id);
    }
    return initial;
  });

  const toggle = (id: string) => {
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

  const alignCls = BOX_ALIGN_CLS[block.align || 'left'];

  return (
    <div
      className={`w-full divide-y border-y ${alignCls}`}
      style={{
        maxWidth: block.width || '100%',
        borderColor: 'var(--border-color)',
      }}
    >
      {(block.items || []).map((item, idx) => {
        const isOpen = openIds.has(item.id);
        return (
          <div key={item.id || idx} style={{ borderColor: 'var(--border-color)' }}>
            <div className="flex items-center justify-between gap-4 py-3.5">
              {canEdit ? (
                <EditableText
                  as="div"
                  value={item.title}
                  editable={true}
                  placeholder="Domanda / Titolo voce..."
                  onCommit={(val) => onUpdateItem(idx, { title: val })}
                  className="flex-1 text-[14.5px] font-semibold"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => toggle(item.id)}
                  aria-expanded={isOpen}
                  className="flex flex-1 items-center justify-between text-left text-[14.5px] font-semibold transition-opacity hover:opacity-75"
                >
                  <span>{item.title}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => toggle(item.id)}
                aria-label={isOpen ? 'Chiudi' : 'Apri'}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded transition-transform"
                style={{ color: 'var(--text-secondary)' }}
              >
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
            {isOpen && (
              <div className="pb-4 pr-8 text-[13.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <EditableText
                  as="p"
                  value={item.content}
                  editable={canEdit}
                  multiline
                  placeholder="Scrivi la risposta..."
                  onCommit={(val) => onUpdateItem(idx, { content: val })}
                  className="whitespace-pre-line"
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

/* ---------------- 5. TABS WIDGET ---------------- */
export const TabsWidgetRenderer: React.FC<{
  block: TabsBlock;
  canEdit: boolean;
  onUpdateItem: (idx: number, patch: { label?: string; title?: string; content?: string }) => void;
}> = ({ block, canEdit, onUpdateItem }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const items = block.items || [];
  const safeIdx = Math.min(activeIdx, Math.max(0, items.length - 1));
  const activeTab = items[safeIdx];
  const isVertical = block.orientation === 'vertical';
  const alignCls = BOX_ALIGN_CLS[block.align || 'left'];

  return (
    <div
      className={`w-full ${alignCls} ${
        isVertical ? 'responsive-split grid grid-cols-1 gap-6 md:grid-cols-[200px_1fr]' : 'flex flex-col gap-4'
      }`}
      style={{ maxWidth: block.width || '100%' }}
    >
      <div
        role="tablist"
        className={`flex ${
          isVertical
            ? 'flex-row flex-wrap gap-1 border-b pb-2 md:flex-col md:border-b-0 md:border-r md:pb-0 md:pr-3'
            : 'flex-wrap items-center gap-5 border-b'
        }`}
        style={{ borderColor: 'var(--border-color)' }}
      >
        {items.map((tab, idx) => {
          const active = idx === safeIdx;
          return (
            <button
              key={tab.id || idx}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveIdx(idx)}
              className={`whitespace-nowrap shrink-0 text-left text-[13px] transition-colors ${
                isVertical
                  ? `rounded px-2.5 py-2 ${active ? 'font-semibold' : 'opacity-70 hover:opacity-100'}`
                  : `border-b-2 pb-2.5 ${active ? 'font-semibold' : 'border-transparent opacity-70 hover:opacity-100'}`
              }`}
              style={{
                borderColor: !isVertical && active ? 'var(--accent-color)' : 'transparent',
                backgroundColor: isVertical && active ? 'var(--surface-color)' : 'transparent',
                color: active ? 'var(--accent-color)' : 'var(--text-secondary)',
              }}
            >
              {canEdit ? (
                <EditableText
                  as="span"
                  value={tab.label}
                  editable={true}
                  onCommit={(val) => onUpdateItem(idx, { label: val })}
                />
              ) : (
                tab.label
              )}
            </button>
          );
        })}
      </div>

      {activeTab && (
        <div role="tabpanel" className="min-w-0 py-1">
          {(activeTab.title || canEdit) && (
            <EditableText
              as="h4"
              value={activeTab.title || ''}
              editable={canEdit}
              placeholder="Titolo scheda (opzionale)..."
              onCommit={(val) => onUpdateItem(safeIdx, { title: val })}
              className="mb-2 text-[16px] font-semibold"
              style={{ fontFamily: 'var(--font-display)' }}
            />
          )}
          <EditableText
            as="p"
            value={activeTab.content}
            editable={canEdit}
            multiline
            placeholder="Contenuto della scheda..."
            onCommit={(val) => onUpdateItem(safeIdx, { content: val })}
            className="whitespace-pre-line text-[14px] leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          />
        </div>
      )}
    </div>
  );
};

/* ---------------- 6. INTERACTIVE MAP WIDGET (KEYLESS OSM EMBED) ---------------- */
export const MapWidgetRenderer: React.FC<{
  block: MapBlock;
  canEdit: boolean;
  onUpdateCaption: (val: string) => void;
}> = ({ block, canEdit, onUpdateCaption }) => {
  const alignCls = BOX_ALIGN_CLS[block.align || 'left'];
  const custom = block.customEmbedUrl?.trim();
  const iframeSrc =
    custom && /^https?:\/\//i.test(custom)
      ? custom
      : buildOpenStreetMapEmbedUrl(block.lat, block.lng, block.zoom);

  const openExternalHref = `https://www.openstreetmap.org/?mlat=${block.lat}&mlon=${block.lng}#map=${
    block.zoom || 13
  }/${block.lat}/${block.lng}`;

  return (
    <figure className={`w-full ${alignCls}`} style={{ maxWidth: block.width || '100%' }}>
      <div
        className="relative w-full overflow-hidden rounded-[4px] border"
        style={{
          height: `${Math.max(180, block.height || 360)}px`,
          borderColor: 'var(--border-color)',
          backgroundColor: 'var(--surface-color)',
        }}
      >
        <iframe
          title={block.address || 'Mappa interattiva'}
          src={iframeSrc}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-full w-full border-0"
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 shrink-0 opacity-70" />
          <EditableText
            as="figcaption"
            value={block.caption || block.address || ''}
            editable={canEdit}
            placeholder="Didascalia indirizzo..."
            onCommit={onUpdateCaption}
          />
        </div>
        <a
          href={openExternalHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 underline underline-offset-4 transition-opacity hover:opacity-70"
          style={{ color: 'var(--accent-color)' }}
        >
          <span>Apri mappa</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </figure>
  );
};

/* ---------------- 7. CONTACT / NEWSLETTER FORM WIDGET ---------------- */
export const FormWidgetRenderer: React.FC<{
  block: FormBlock;
  canEdit: boolean;
  onUpdateField: (patch: Partial<FormBlock>) => void;
}> = ({ block, canEdit, onUpdateField }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [privacy, setPrivacy] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorText, setErrorText] = useState('');

  const alignCls = BOX_ALIGN_CLS[block.align || 'left'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (canEdit) return;
    if (!email.trim() || !email.includes('@')) {
      setErrorText('Inserisci un indirizzo email valido.');
      setStatus('error');
      return;
    }
    if (block.showPrivacy && !privacy) {
      setErrorText('Accetta la privacy per inviare il modulo.');
      setStatus('error');
      return;
    }
    setErrorText('');
    setStatus('sending');

    const endpoint = (block.endpointUrl || '').trim();
    if (endpoint && /^https?:\/\//i.test(endpoint)) {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            subject: subject.trim() || block.title,
            message: message.trim(),
          }),
        });
        if (!res.ok) throw new Error('Errore invio');
        setStatus('sent');
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
        return;
      } catch {
        setErrorText('Invio diretto non riuscito. Controlla l’URL endpoint o usa l’email.');
        setStatus('error');
        return;
      }
    }

    // Standard static-site mailto fallback so exported GitHub Pages forms work with zero backend
    const to = (block.recipientEmail || '').trim();
    if (to) {
      const mailSubject = encodeURIComponent(
        subject.trim() || (block.preset === 'newsletter' ? 'Iscrizione Newsletter' : `Contatto dal portfolio: ${name || email}`)
      );
      const bodyLines = [
        name ? `Nome: ${name}` : '',
        `Email: ${email}`,
        message ? `\n${message}` : block.preset === 'newsletter' ? '\nRichiesta iscrizione alla newsletter.' : '',
      ]
        .filter(Boolean)
        .join('\n');
      window.location.href = `mailto:${encodeURIComponent(to)}?subject=${mailSubject}&body=${encodeURIComponent(
        bodyLines
      )}`;
    }
    setStatus('sent');
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  const fieldCls =
    'w-full rounded-[4px] border px-3 py-2 text-[13.5px] outline-none transition-colors focus:border-[var(--accent-color)]';

  return (
    <div
      className={`w-full rounded-[4px] border p-6 ${alignCls}`}
      style={{
        maxWidth: block.width || '680px',
        backgroundColor: 'var(--surface-color)',
        borderColor: 'var(--border-color)',
      }}
    >
      {(block.title || canEdit) && (
        <EditableText
          as="h3"
          value={block.title}
          editable={canEdit}
          placeholder="Titolo modulo..."
          onCommit={(val) => onUpdateField({ title: val })}
          className="mb-1 text-[18px] font-semibold"
          style={{ fontFamily: 'var(--font-display)' }}
        />
      )}
      {(block.subtitle || canEdit) && (
        <EditableText
          as="p"
          value={block.subtitle || ''}
          editable={canEdit}
          placeholder="Sottotitolo o descrizione breve..."
          onCommit={(val) => onUpdateField({ subtitle: val })}
          className="mb-4 text-[13px]"
          style={{ color: 'var(--text-secondary)' }}
        />
      )}

      {status === 'sent' ? (
        <div
          className="flex items-start gap-2.5 rounded-[4px] border p-4 text-[13.5px]"
          style={{
            backgroundColor: 'var(--bg-color)',
            borderColor: 'var(--accent-color)',
          }}
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent-color)' }} />
          <div>
            <p className="font-medium">{block.successMessage || 'Grazie! Messaggio inviato.'}</p>
            <button
              type="button"
              onClick={() => setStatus('idle')}
              className="mt-2 text-xs underline underline-offset-4 opacity-75 hover:opacity-100"
            >
              Invia un altro messaggio
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          {block.preset === 'newsletter' && !block.showName && !block.showMessage ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="La tua email..."
                className={fieldCls}
                style={{
                  backgroundColor: 'var(--bg-color)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="submit"
                disabled={status === 'sending'}
                className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[4px] px-5 py-2 text-[13px] font-medium transition-opacity hover:opacity-85"
                style={{
                  backgroundColor: 'var(--accent-color)',
                  color: 'var(--accent-contrast)',
                }}
              >
                <Send className="h-3.5 w-3.5" />
                <span>{block.submitLabel || 'Iscriviti'}</span>
              </button>
            </div>
          ) : (
            <>
              <div className={`grid gap-3 ${block.showName ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                {block.showName && (
                  <div>
                    <label className="mb-1 block text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Nome
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Il tuo nome"
                      className={fieldCls}
                      style={{
                        backgroundColor: 'var(--bg-color)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nome@esempio.it"
                    className={fieldCls}
                    style={{
                      backgroundColor: 'var(--bg-color)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              {block.showSubject && (
                <div>
                  <label className="mb-1 block text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Oggetto
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Richiesta informazioni / Collaborazione"
                    className={fieldCls}
                    style={{
                      backgroundColor: 'var(--bg-color)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}

              {block.showMessage && (
                <div>
                  <label className="mb-1 block text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Messaggio
                  </label>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Raccontami del tuo progetto..."
                    className={fieldCls}
                    style={{
                      backgroundColor: 'var(--bg-color)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}

              {block.showPrivacy && (
                <label className="flex items-start gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  <input
                    type="checkbox"
                    checked={privacy}
                    onChange={(e) => setPrivacy(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>Acconsento al trattamento dei dati per rispondere alla mia richiesta.</span>
                </label>
              )}

              {status === 'error' && errorText && (
                <p className="text-xs font-medium text-red-600">{errorText}</p>
              )}

              <button
                type="submit"
                disabled={status === 'sending'}
                className="inline-flex items-center gap-2 rounded-[4px] px-5 py-2.5 text-[13px] font-medium transition-opacity hover:opacity-85"
                style={{
                  backgroundColor: 'var(--accent-color)',
                  color: 'var(--accent-contrast)',
                }}
              >
                <Send className="h-3.5 w-3.5" />
                <span>{status === 'sending' ? 'Invio...' : block.submitLabel || 'Invia messaggio'}</span>
              </button>
            </>
          )}
        </form>
      )}
    </div>
  );
};
