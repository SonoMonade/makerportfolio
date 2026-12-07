import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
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
  AlignOption,
  AppView,
  ContentBlock,
  NewBlockPreset,
  PortfolioData,
} from '../types/portfolio';
import { parseVideoEmbed, safeUrl } from '../utils/helpers';
import { EditableText } from './EditableText';

export interface QuickUploadRequest {
  kind: 'single' | 'pair' | 'grid' | 'bioPortrait' | 'homeHero' | 'footerImage';
  targetKind?: 'project' | 'page';
  ownerIdx?: number;
  blockIdx?: number;
  subIdx?: number;
}

interface PortfolioStageProps {
  data: PortfolioData;
  view: AppView;
  projectIndex: number;
  customPageIndex: number;
  canEdit: boolean;
  isEditorOpen: boolean;
  selectedBlockIndex: number | null;
  onSelectBlock: (blockIdx: number) => void;
  onFocusBlockInCms: (blockIdx: number) => void;
  onOpenProject: (idx: number) => void;
  onOpenInfo: () => void;
  onAddNewProject: () => void;
  onOpenLightbox: (src: string) => void;
  onQuickUpload: (req: QuickUploadRequest) => void;
  onUpdateHomeField: (field: 'eyebrow' | 'headline' | 'intro', value: string) => void;
  onUpdateBioField: (field: 'title' | 'subtitle' | 'intro', value: string) => void;
  onUpdateBioParagraph: (idx: number, value: string) => void;
  onUpdateCvSectionTitle: (sIdx: number, value: string) => void;
  onUpdateCvItem: (sIdx: number, iIdx: number, field: 'period' | 'role' | 'org', value: string) => void;
  onUpdateOwnerField: (
    kind: 'project' | 'page',
    idx: number,
    field: 'title' | 'meta' | 'description',
    value: string
  ) => void;
  onUpdateBlockField: (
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
    caption: string
  ) => void;
  onUpdateGridItem: (
    kind: 'project' | 'page',
    ownerIdx: number,
    blockIdx: number,
    colIdx: number,
    field: 'heading' | 'text' | 'caption',
    value: string
  ) => void;
  onSetGridCols: (kind: 'project' | 'page', ownerIdx: number, blockIdx: number, cols: string) => void;
  onDuplicateBlock: (kind: 'project' | 'page', ownerIdx: number, blockIdx: number) => void;
  onMoveBlock: (kind: 'project' | 'page', ownerIdx: number, blockIdx: number, dir: -1 | 1) => void;
  onReorderBlocks: (
    kind: 'project' | 'page',
    ownerIdx: number,
    fromIdx: number,
    toIdx: number
  ) => void;
  onRemoveBlock: (kind: 'project' | 'page', ownerIdx: number, blockIdx: number) => void;
  onAddBlock: (kind: 'project' | 'page', ownerIdx: number, preset: NewBlockPreset) => void;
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

const MediaFrameVisual: React.FC<{
  imageUrl?: string;
  fallbackSvg?: string;
  alt: string;
  canEdit: boolean;
  maxHeight?: string;
  imgFit?: 'cover' | 'contain';
  onQuickUpload: () => void;
  onOpenLightbox: (src: string) => void;
  className?: string;
}> = ({
  imageUrl,
  fallbackSvg,
  alt,
  canEdit,
  maxHeight,
  imgFit = 'cover',
  onQuickUpload,
  onOpenLightbox,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const cleanUrl = safeUrl(imageUrl);
  const showImage = Boolean(cleanUrl && !imgError);

  return (
    <div
      className={`group/frame relative w-full overflow-hidden rounded-[4px] border ${className}`}
      style={{
        backgroundColor: 'var(--surface-color)',
        borderColor: 'var(--border-color)',
      }}
    >
      {canEdit && (
        <div className="pointer-events-none absolute right-2.5 top-2.5 z-20 flex gap-1.5 opacity-0 transition-opacity duration-150 group-hover/frame:pointer-events-auto group-hover/frame:opacity-100">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickUpload();
            }}
            className="inline-flex items-center gap-1.5 rounded bg-neutral-900/90 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-blue-600"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Cambia Foto</span>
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
          style={{
            height: maxHeight ? `${Number(maxHeight)}px` : undefined,
            objectFit: imgFit,
          }}
          className={`block w-full transition-transform duration-300 ${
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

export const PortfolioStage: React.FC<PortfolioStageProps> = ({
  data,
  view,
  projectIndex,
  customPageIndex,
  canEdit,
  isEditorOpen,
  selectedBlockIndex,
  onSelectBlock,
  onFocusBlockInCms,
  onOpenProject,
  onOpenInfo,
  onAddNewProject,
  onOpenLightbox,
  onQuickUpload,
  onUpdateHomeField,
  onUpdateBioField,
  onUpdateBioParagraph,
  onUpdateCvSectionTitle,
  onUpdateCvItem,
  onUpdateOwnerField,
  onUpdateBlockField,
  onUpdatePairItem,
  onUpdateGridItem,
  onSetGridCols,
  onDuplicateBlock,
  onMoveBlock,
  onReorderBlocks,
  onRemoveBlock,
  onAddBlock,
}) => {
  // Dragging is ONLY armed when the user grabs the ⋮⋮ grip handle — never conflicts with text selection!
  const [armedDragIdx, setArmedDragIdx] = useState<number | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  if (view === 'home') {
    const { home, theme } = data;
    const hl = theme.homeLayout || 'wireframe';
    const availableProjects = isEditorOpen
      ? data.projects
      : data.projects.filter((p) => p.status !== 'draft');
    const firstProjIdx =
      availableProjects.length > 0 ? data.projects.indexOf(availableProjects[0]) : -1;

    const actions = (
      <div
        className={`flex flex-wrap items-center gap-3 ${
          hl === 'center' ? 'justify-center' : 'justify-start'
        }`}
      >
        {firstProjIdx >= 0 ? (
          <button
            type="button"
            onClick={() => onOpenProject(firstProjIdx)}
            className="inline-flex items-center rounded-[4px] px-4 py-2 text-[12.5px] font-medium transition-opacity hover:opacity-80 whitespace-nowrap"
            style={{
              backgroundColor: 'var(--text-primary)',
              color: 'var(--bg-color)',
            }}
          >
            {home.ctaText || 'Esplora i progetti →'}
          </button>
        ) : isEditorOpen ? (
          <button
            type="button"
            onClick={onAddNewProject}
            className="inline-flex items-center gap-1.5 rounded-[4px] px-4 py-2 text-[12.5px] font-medium transition-opacity hover:opacity-85 whitespace-nowrap"
            style={{
              backgroundColor: 'var(--text-primary)',
              color: 'var(--bg-color)',
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Crea il primo progetto</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={onOpenInfo}
          className="inline-flex items-center rounded-[4px] border px-4 py-2 text-[12.5px] font-medium transition-opacity hover:opacity-70 whitespace-nowrap"
          style={{
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        >
          Chi sono &amp; CV
        </button>
      </div>
    );

    return (
      <main className="stage-fade mx-auto mb-16 w-full" style={{ maxWidth: 'var(--max-width)' }}>
        {hl === 'wireframe' && (
          <section className="responsive-split grid grid-cols-1 items-stretch gap-10 py-2 md:grid-cols-[1fr_1.15fr]">
            <div className="aspect-[4/3] min-h-[280px] w-full">
              <MediaFrameVisual
                imageUrl={home.heroImageUrl}
                alt={home.headline || 'Copertina Portfolio'}
                canEdit={canEdit}
                onQuickUpload={() => onQuickUpload({ kind: 'homeHero' })}
                onOpenLightbox={onOpenLightbox}
                className="h-full [&_img]:h-full"
              />
            </div>

            <div className="flex flex-col justify-center">
              <EditableText
                as="p"
                value={home.eyebrow}
                editable={canEdit}
                onCommit={(v) => onUpdateHomeField('eyebrow', v)}
                className="mb-3 text-[12.5px]"
                style={{ color: 'var(--text-secondary)' }}
              />
              <EditableText
                as="h1"
                value={home.headline}
                editable={canEdit}
                onCommit={(v) => onUpdateHomeField('headline', v)}
                className="mb-4 text-[clamp(26px,3.3vw,38px)] font-semibold leading-[1.18] tracking-[-0.025em] [text-wrap:balance]"
                style={{ fontFamily: 'var(--font-display)' }}
              />
              <EditableText
                as="p"
                value={home.intro}
                editable={canEdit}
                onCommit={(v) => onUpdateHomeField('intro', v)}
                className="mb-7 whitespace-pre-line text-[15px] leading-[1.68]"
                style={{ color: 'var(--text-secondary)' }}
              />
              {actions}
            </div>
          </section>
        )}

        {hl === 'split' && (
          <section className="responsive-split grid grid-cols-1 items-end gap-10 py-3 md:grid-cols-[1.15fr_1fr]">
            <div>
              <EditableText
                as="p"
                value={home.eyebrow}
                editable={canEdit}
                onCommit={(v) => onUpdateHomeField('eyebrow', v)}
                className="mb-3 text-[12.5px]"
                style={{ color: 'var(--text-secondary)' }}
              />
              <EditableText
                as="h1"
                value={home.headline}
                editable={canEdit}
                onCommit={(v) => onUpdateHomeField('headline', v)}
                className="text-[clamp(26px,3.3vw,38px)] font-semibold leading-[1.18] tracking-[-0.025em] [text-wrap:balance]"
                style={{ fontFamily: 'var(--font-display)' }}
              />
            </div>
            <div>
              <EditableText
                as="p"
                value={home.intro}
                editable={canEdit}
                onCommit={(v) => onUpdateHomeField('intro', v)}
                className="mb-7 whitespace-pre-line text-[15px] leading-[1.68]"
                style={{ color: 'var(--text-secondary)' }}
              />
              {actions}
            </div>
          </section>
        )}

        {(hl === 'left' || hl === 'center') && (
          <section
            className={`py-3 ${hl === 'center' ? 'mx-auto max-w-[68ch] text-center' : 'max-w-[72ch]'}`}
          >
            <EditableText
              as="p"
              value={home.eyebrow}
              editable={canEdit}
              onCommit={(v) => onUpdateHomeField('eyebrow', v)}
              className="mb-3 text-[12.5px]"
              style={{ color: 'var(--text-secondary)' }}
            />
            <EditableText
              as="h1"
              value={home.headline}
              editable={canEdit}
              onCommit={(v) => onUpdateHomeField('headline', v)}
              className="mb-4 text-[clamp(26px,3.3vw,38px)] font-semibold leading-[1.18] tracking-[-0.025em] [text-wrap:balance]"
              style={{ fontFamily: 'var(--font-display)' }}
            />
            <EditableText
              as="p"
              value={home.intro}
              editable={canEdit}
              onCommit={(v) => onUpdateHomeField('intro', v)}
              className="mb-7 whitespace-pre-line text-[15px] leading-[1.68]"
              style={{ color: 'var(--text-secondary)' }}
            />
            {actions}
          </section>
        )}
      </main>
    );
  }

  if (view === 'info') {
    const { bio } = data;
    const showPortrait = bio.showPortrait !== false;

    return (
      <main className="stage-fade mx-auto mb-16 w-full" style={{ maxWidth: 'var(--max-width)' }}>
        <article>
          <div
            className={`responsive-split mb-9 grid grid-cols-1 items-start gap-10 ${
              showPortrait ? 'md:grid-cols-[1fr_220px]' : ''
            }`}
          >
            <header className="max-w-[68ch]">
              <EditableText
                as="h1"
                value={bio.title}
                editable={canEdit}
                onCommit={(v) => onUpdateBioField('title', v)}
                className="mb-1.5 text-[24px] font-semibold tracking-[-0.02em]"
                style={{ fontFamily: 'var(--font-display)' }}
              />
              <EditableText
                as="p"
                value={bio.subtitle || data.siteSubtitle}
                editable={canEdit}
                onCommit={(v) => onUpdateBioField('subtitle', v)}
                className="mb-4 text-[12.5px]"
                style={{ color: 'var(--text-secondary)' }}
              />
              <EditableText
                as="p"
                value={bio.intro}
                editable={canEdit}
                onCommit={(v) => onUpdateBioField('intro', v)}
                className="whitespace-pre-line text-[14.5px] leading-[1.68]"
              />
            </header>

            {showPortrait && (
              <div className="aspect-[3/4] w-full max-w-[240px]">
                <MediaFrameVisual
                  imageUrl={bio.portraitUrl}
                  alt={bio.title}
                  canEdit={canEdit}
                  onQuickUpload={() => onQuickUpload({ kind: 'bioPortrait' })}
                  onOpenLightbox={onOpenLightbox}
                  className="h-full [&_img]:h-full"
                />
              </div>
            )}
          </div>

          <div className="responsive-split mt-8 grid grid-cols-1 gap-12 md:grid-cols-[1.2fr_1fr]">
            <div>
              <h2
                className="mb-4 text-xs font-semibold tracking-wide"
                style={{ color: 'var(--text-secondary)' }}
              >
                Metodo &amp; Pratica
              </h2>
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
              <h2
                className="mb-4 text-xs font-semibold tracking-wide"
                style={{ color: 'var(--text-secondary)' }}
              >
                Contatti &amp; Riferimenti
              </h2>
              <ul className="flex flex-col gap-2.5">
                {(bio.contacts || []).map((c, idx) => {
                  const href = safeUrl(c.href);
                  return (
                    <li
                      key={idx}
                      className="flex justify-between gap-4 border-b pb-2"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      <span style={{ color: 'var(--text-secondary)' }}>{c.label}</span>
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="transition-opacity hover:opacity-60"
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
              className="mt-11 border-t pt-8"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <EditableText
                as="h2"
                value={sec.title || 'Curriculum Vitae'}
                editable={canEdit}
                onCommit={(v) => onUpdateCvSectionTitle(sIdx, v)}
                className="mb-5 text-xs font-semibold tracking-wide"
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

  // Project or Custom Page view
  const kind: 'project' | 'page' = view === 'page' ? 'page' : 'project';
  const ownerIdx = kind === 'page' ? customPageIndex : projectIndex;
  const owner = kind === 'page' ? data.customPages[ownerIdx] : data.projects[ownerIdx];

  if (!owner) return null;

  const presetButtons: Array<{ preset: NewBlockPreset; label: string }> = [
    { preset: 'single', label: '1 Colonna (Foto)' },
    { preset: 'pair', label: '2 Colonne (50/50)' },
    { preset: 'grid3', label: '3 Colonne' },
    { preset: 'grid4', label: '4 Colonne' },
    { preset: 'textImage', label: 'Testo + Foto' },
    { preset: 'text', label: 'Paragrafo Testo' },
    { preset: 'video', label: 'Video (YT / Vimeo)' },
    { preset: 'spacer', label: 'Divisore / Spazio' },
    { preset: 'callout', label: 'Box Link' },
  ];

  return (
    <main className="stage-fade mx-auto mb-16 w-full" style={{ maxWidth: 'var(--max-width)' }}>
      <article>
        <header className="mb-10 max-w-[68ch]">
          <div className="mb-1.5 flex flex-wrap items-baseline gap-2.5">
            <EditableText
              as="h1"
              value={owner.title}
              editable={canEdit}
              onCommit={(v) => onUpdateOwnerField(kind, ownerIdx, 'title', v)}
              className="text-[24px] font-semibold tracking-[-0.02em]"
              style={{ fontFamily: 'var(--font-display)' }}
            />
            {owner.status === 'draft' && (
              <span className="text-xs font-medium text-amber-700">· Bozza</span>
            )}
          </div>
          <EditableText
            as="p"
            value={owner.meta || ''}
            editable={canEdit}
            onCommit={(v) => onUpdateOwnerField(kind, ownerIdx, 'meta', v)}
            className="mb-3.5 text-[12.5px]"
            style={{ color: 'var(--text-secondary)' }}
          />
          <EditableText
            as="p"
            value={owner.description || ''}
            editable={canEdit}
            onCommit={(v) => onUpdateOwnerField(kind, ownerIdx, 'description', v)}
            className="whitespace-pre-line text-[14.5px] leading-[1.68]"
          />
        </header>

        <section className="flex flex-col gap-9" aria-label="Contenuti della pagina">
          {(owner.blocks || []).map((block, bIdx) => {
            const isSelected = canEdit && selectedBlockIndex === bIdx;
            const isDragging = draggingIdx === bIdx;
            const isDragOver = dragOverIdx === bIdx && draggingIdx !== null && draggingIdx !== bIdx;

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
                      ? 'p-1 outline-2 outline-offset-[6px] outline-blue-600'
                      : 'p-1 outline-1 outline-dashed outline-offset-[6px] outline-neutral-300 hover:outline-[1.5px] hover:outline-solid hover:outline-blue-600'
                    : ''
                } ${isDragging ? 'opacity-40' : ''} ${
                  isDragOver ? 'outline-2 outline-blue-600' : ''
                }`}
              >
                {/* Floating Elementor Section Handle Bar */}
                {canEdit && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`absolute -top-7 left-1/2 z-40 -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-t-[4px] bg-blue-600 px-2 py-1 text-[11px] text-white shadow-md ${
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
                      <span>Sezione {bIdx + 1}</span>
                    </span>

                    {(block.type === 'single' ||
                      block.type === 'text' ||
                      block.type === 'video') && (
                      <>
                        <span className="mx-0.5 text-white/40">|</span>
                        {(['100%', '75%', '50%'] as const).map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => onUpdateBlockField(kind, ownerIdx, bIdx, { width: w })}
                            className={`rounded px-1 py-0.5 hover:bg-white/20 ${
                              (block.width || '100%') === w ? 'bg-white/25 font-semibold' : ''
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                        <span className="mx-0.5 text-white/40">|</span>
                        <button
                          type="button"
                          title="Sinistra"
                          onClick={() => onUpdateBlockField(kind, ownerIdx, bIdx, { align: 'left' })}
                          className={`rounded p-0.5 hover:bg-white/20 ${
                            (block.align || 'left') === 'left' ? 'bg-white/25' : ''
                          }`}
                        >
                          <AlignLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          title="Centro"
                          onClick={() =>
                            onUpdateBlockField(kind, ownerIdx, bIdx, { align: 'center' })
                          }
                          className={`rounded p-0.5 hover:bg-white/20 ${
                            block.align === 'center' ? 'bg-white/25' : ''
                          }`}
                        >
                          <AlignCenter className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          title="Destra"
                          onClick={() =>
                            onUpdateBlockField(kind, ownerIdx, bIdx, { align: 'right' })
                          }
                          className={`rounded p-0.5 hover:bg-white/20 ${
                            block.align === 'right' ? 'bg-white/25' : ''
                          }`}
                        >
                          <AlignRight className="h-3 w-3" />
                        </button>
                      </>
                    )}

                    {block.type === 'grid' && (
                      <>
                        <span className="mx-0.5 text-white/40">|</span>
                        {[
                          { label: '2 Col', val: '1fr 1fr' },
                          { label: '3 Col', val: '1fr 1fr 1fr' },
                          { label: '66/33', val: '2fr 1fr' },
                          { label: '33/66', val: '1fr 2fr' },
                        ].map((opt) => (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => onSetGridCols(kind, ownerIdx, bIdx, opt.val)}
                            className={`rounded px-1 py-0.5 hover:bg-white/20 ${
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
                      title="Duplica sezione"
                      onClick={() => onDuplicateBlock(kind, ownerIdx, bIdx)}
                      className="rounded p-0.5 hover:bg-white/20"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Sposta su"
                      onClick={() => onMoveBlock(kind, ownerIdx, bIdx, -1)}
                      className="rounded p-0.5 hover:bg-white/20"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Sposta giù"
                      onClick={() => onMoveBlock(kind, ownerIdx, bIdx, 1)}
                      className="rounded p-0.5 hover:bg-white/20"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Modifica proprietà nell'Inspector"
                      onClick={() => onFocusBlockInCms(bIdx)}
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

                {/* Block Renderers */}
                {block.type === 'single' && (
                  <figure
                    className={`w-full ${ALIGN_CLASS[block.align || 'left']}`}
                    style={{ maxWidth: block.width || '100%' }}
                  >
                    <MediaFrameVisual
                      imageUrl={block.imageUrl}
                      fallbackSvg={block.svg}
                      alt={block.caption || owner.title}
                      canEdit={canEdit}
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
                        className="mt-2 text-xs"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <EditableText
                          as="span"
                          value={block.caption || ''}
                          editable={canEdit}
                          onCommit={(v) => onUpdateBlockField(kind, ownerIdx, bIdx, { caption: v })}
                        />
                      </figcaption>
                    )}
                  </figure>
                )}

                {block.type === 'pair' && (
                  <div
                    className="responsive-split grid grid-cols-1 gap-6 md:grid-cols-2"
                    style={{
                      gridTemplateColumns: undefined,
                    }}
                  >
                    <div
                      className="responsive-split col-span-full grid grid-cols-1 gap-6"
                      style={{
                        gridTemplateColumns:
                          typeof window !== 'undefined' && window.innerWidth >= 768
                            ? block.ratio || '1fr 1fr'
                            : undefined,
                      }}
                    >
                      {(block.items || []).map((item, iIdx) => (
                        <figure key={iIdx} className="w-full min-w-0">
                          <MediaFrameVisual
                            imageUrl={item.imageUrl}
                            fallbackSvg={item.svg}
                            alt={item.caption || owner.title}
                            canEdit={canEdit}
                            maxHeight={item.maxHeight}
                            imgFit={item.imgFit}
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
                              className="mt-2 text-xs"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              <EditableText
                                as="span"
                                value={item.caption || ''}
                                editable={canEdit}
                                onCommit={(v) => onUpdatePairItem(kind, ownerIdx, bIdx, iIdx, v)}
                              />
                            </figcaption>
                          )}
                        </figure>
                      ))}
                    </div>
                  </div>
                )}

                {block.type === 'grid' && (
                  <div
                    className="responsive-split grid w-full items-start"
                    style={{
                      gridTemplateColumns: block.cols || '1fr 1fr 1fr',
                      gap: block.gap || '1.5rem',
                    }}
                  >
                    {(block.items || []).map((col, cIdx) => (
                      <div
                        key={cIdx}
                        className={`flex min-w-0 flex-col gap-2 ${
                          canEdit
                            ? 'rounded p-1 outline-1 outline-dotted outline-offset-2 outline-neutral-300'
                            : ''
                        }`}
                      >
                        {col.kind === 'text' ? (
                          <>
                            <EditableText
                              as="h3"
                              value={col.heading || ''}
                              editable={canEdit}
                              onCommit={(v) =>
                                onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, 'heading', v)
                              }
                              className="text-[17px] font-semibold tracking-[-0.015em]"
                              style={{ fontFamily: 'var(--font-display)' }}
                            />
                            <EditableText
                              as="p"
                              value={col.text || ''}
                              editable={canEdit}
                              onCommit={(v) =>
                                onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, 'text', v)
                              }
                              className="whitespace-pre-line text-[14px] leading-[1.7]"
                            />
                          </>
                        ) : (
                          <>
                            <MediaFrameVisual
                              imageUrl={col.imageUrl}
                              fallbackSvg={col.svg}
                              alt={col.caption || owner.title}
                              canEdit={canEdit}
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
                              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                <EditableText
                                  as="span"
                                  value={col.caption || ''}
                                  editable={canEdit}
                                  onCommit={(v) =>
                                    onUpdateGridItem(kind, ownerIdx, bIdx, cIdx, 'caption', v)
                                  }
                                />
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {block.type === 'text' && (
                  <div
                    className={`py-1 ${TEXT_ALIGN_CLASS[block.align || 'left']}`}
                    style={{ maxWidth: block.width || '68ch' }}
                  >
                    <EditableText
                      as="h3"
                      value={block.heading || ''}
                      editable={canEdit}
                      onCommit={(v) => onUpdateBlockField(kind, ownerIdx, bIdx, { heading: v })}
                      className="mb-2 text-[18px] font-semibold tracking-[-0.015em]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    />
                    <EditableText
                      as="p"
                      value={block.text || ''}
                      editable={canEdit}
                      onCommit={(v) => onUpdateBlockField(kind, ownerIdx, bIdx, { text: v })}
                      className="whitespace-pre-line text-[14.5px] leading-[1.72]"
                    />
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
                            <span className="text-xs font-medium text-neutral-300">
                              Blocco Video
                            </span>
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
                        className="mt-2 text-xs"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <EditableText
                          as="span"
                          value={block.caption || ''}
                          editable={canEdit}
                          onCommit={(v) => onUpdateBlockField(kind, ownerIdx, bIdx, { caption: v })}
                        />
                      </figcaption>
                    )}
                  </figure>
                )}

                {block.type === 'spacer' && (
                  <div
                    className="flex w-full items-center justify-center"
                    style={{ height: `${Number(block.height) || 40}px` }}
                  >
                    {block.showLine && (
                      <div
                        className="h-px w-full"
                        style={{ backgroundColor: 'var(--border-color)' }}
                      />
                    )}
                  </div>
                )}

                {block.type === 'callout' && (
                  <aside
                    className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] border px-6 py-5"
                    style={{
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
                    <a
                      href={safeUrl(block.linkUrl) || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-[4px] border px-4 py-2 text-xs font-medium transition-opacity hover:opacity-70 whitespace-nowrap"
                      style={{
                        borderColor: 'var(--text-primary)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {block.linkText || 'Apri link ↗'}
                    </a>
                  </aside>
                )}
              </div>
            );
          })}
        </section>

        {/* Bottom Canvas Add-Section Bar (strictly visible in Editor Mode) */}
        {canEdit && (
          <div
            className="mt-10 flex flex-col items-center gap-3.5 rounded-md border border-dashed p-6 text-center"
            style={{
              borderColor: '#93c5fd',
              backgroundColor: 'var(--surface-color)',
            }}
          >
            <span className="text-xs font-semibold text-blue-600">+ Aggiungi Nuova Sezione</span>
            <div className="flex flex-wrap justify-center gap-2">
              {presetButtons.map((btn) => (
                <button
                  key={btn.preset}
                  type="button"
                  onClick={() => onAddBlock(kind, ownerIdx, btn.preset)}
                  className="rounded border px-3 py-1.5 text-xs font-medium transition-colors hover:border-blue-600 hover:bg-blue-600 hover:text-white whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--bg-color)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </article>
    </main>
  );
};
