import React, { useState } from 'react';
import { Check, Code2, Copy, Pencil, Trash2 } from 'lucide-react';
import {
  AlignOption,
  CODE_LANGUAGE_OPTIONS,
  CodeBlock,
  CodeLanguageOption,
} from '../types/portfolio';
import { getCodeLanguageLabel, highlightCodeToHtml } from '../utils/codeHighlight';
import { EditableText } from './EditableText';

const BOX_ALIGN_CLS: Record<AlignOption, string> = {
  left: 'mr-auto ml-0',
  center: 'mx-auto',
  right: 'ml-auto mr-0',
};

interface CodeSnippetBoxProps {
  title?: string;
  language?: CodeLanguageOption;
  code: string;
  theme?: 'dark' | 'light';
  showLineNumbers?: boolean;
  showCopyButton?: boolean;
  maxHeight?: number;
  caption?: string;
  canEdit: boolean;
  onChange: (patch: {
    title?: string;
    language?: CodeLanguageOption;
    code?: string;
    caption?: string;
  }) => void;
  onRemove?: () => void;
}

export const CodeSnippetBox: React.FC<CodeSnippetBoxProps> = ({
  title = '',
  language = 'apps-script',
  code = '',
  theme = 'dark',
  showLineNumbers = true,
  showCopyButton = true,
  maxHeight = 460,
  caption,
  canEdit,
  onChange,
  onRemove,
}) => {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);

  const isDark = theme !== 'light';
  const lines = (code || '').split('\n');
  const highlightedHtml = highlightCodeToHtml(code || '', language);
  const langLabel = getCodeLanguageLabel(language);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(code || '');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback copy via temporary textarea
      const ta = document.createElement('textarea');
      ta.value = code || '';
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      } catch {
        // Ignore clipboard errors in restricted iframes
      }
      ta.remove();
    }
  };

  return (
    <figure className="w-full min-w-0">
      <div
        className={`w-full overflow-hidden rounded-[6px] border ${
          isDark ? 'code-box-dark' : 'code-box-light'
        }`}
      >
        {/* Header Bar */}
        <div className="code-box-head flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2 text-[11.5px]">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Code2 className="h-3.5 w-3.5 shrink-0 opacity-70" />
            {canEdit ? (
              <EditableText
                as="span"
                value={title}
                editable={true}
                placeholder="Titolo file o script (es. Code.gs)..."
                onCommit={(nextTitle) => onChange({ title: nextTitle })}
                className="min-w-[80px] truncate font-medium"
                style={{ fontFamily: '"IBM Plex Mono", ui-monospace, monospace' }}
              />
            ) : (
              <span
                className="truncate font-medium"
                style={{ fontFamily: '"IBM Plex Mono", ui-monospace, monospace' }}
              >
                {title || langLabel}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {canEdit ? (
              <select
                value={language}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => onChange({ language: e.target.value as CodeLanguageOption })}
                className={`rounded border px-1.5 py-0.5 text-[10.5px] font-medium outline-none ${
                  isDark
                    ? 'border-neutral-700 bg-[#141518] text-neutral-300'
                    : 'border-neutral-300 bg-white text-neutral-700'
                }`}
              >
                {CODE_LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : (
              title && (
                <span className="text-[10.5px] uppercase tracking-[0.06em] opacity-75">
                  {langLabel}
                </span>
              )
            )}

            {canEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditing((v) => !v);
                }}
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                  editing
                    ? 'border-blue-500 bg-blue-600 text-white'
                    : isDark
                    ? 'border-neutral-700 text-neutral-200 hover:border-blue-400 hover:text-white'
                    : 'border-neutral-300 text-neutral-700 hover:border-blue-500 hover:text-blue-600'
                }`}
              >
                <Pencil className="h-2.5 w-2.5" />
                <span>{editing ? 'Anteprima' : 'Incolla / Modifica'}</span>
              </button>
            )}

            {showCopyButton !== false && !editing && (
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10.5px] font-medium transition-opacity hover:opacity-80 ${
                  isDark
                    ? 'border-neutral-700 text-neutral-200'
                    : 'border-neutral-300 text-neutral-700'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span>Copiato</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copia</span>
                  </>
                )}
              </button>
            )}

            {canEdit && onRemove && (
              <button
                type="button"
                title="Rimuovi box codice"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove();
                }}
                className={`rounded p-1 transition-colors ${
                  isDark
                    ? 'text-neutral-400 hover:bg-red-950/60 hover:text-red-400'
                    : 'text-neutral-400 hover:bg-red-50 hover:text-red-600'
                }`}
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Code Content or Direct Paste Textarea */}
        {canEdit && editing ? (
          <div className="p-3" onClick={(e) => e.stopPropagation()}>
            <textarea
              autoFocus
              spellCheck={false}
              value={code}
              onChange={(e) => onChange({ code: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Tab') {
                  e.preventDefault();
                  const el = e.currentTarget;
                  const start = el.selectionStart;
                  const end = el.selectionEnd;
                  const nextVal = `${code.slice(0, start)}  ${code.slice(end)}`;
                  onChange({ code: nextVal });
                  requestAnimationFrame(() => {
                    el.selectionStart = el.selectionEnd = start + 2;
                  });
                }
              }}
              placeholder="Incolla qui il tuo codice..."
              rows={Math.max(8, Math.min(22, lines.length + 2))}
              className={`w-full resize-y rounded border p-2.5 text-[12.5px] leading-[1.6] outline-none ${
                isDark
                  ? 'border-neutral-700 bg-[#0d0e11] text-neutral-100 focus:border-blue-500'
                  : 'border-neutral-300 bg-white text-neutral-900 focus:border-blue-500'
              }`}
              style={{
                fontFamily: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
                tabSize: 2,
              }}
            />
            <div className="mt-2 flex items-center justify-between text-[10.5px] opacity-70">
              <span>Incolla direttamente qualsiasi snippet: indentazione e caratteri vengono preservati.</span>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded bg-blue-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-700"
              >
                Fatto
              </button>
            </div>
          </div>
        ) : (
          <div
            onClick={(e) => {
              if (canEdit) {
                e.stopPropagation();
                setEditing(true);
              }
            }}
            title={canEdit ? 'Clicca per incollare o modificare il codice' : undefined}
            className={`overflow-auto ${canEdit ? 'cursor-text' : ''}`}
            style={{
              maxHeight: maxHeight && maxHeight > 0 ? `${maxHeight}px` : undefined,
            }}
          >
            <div
              className="flex min-w-full text-[12.5px] leading-[1.65]"
              style={{
                fontFamily: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
              }}
            >
              {showLineNumbers !== false && (
                <div
                  aria-hidden="true"
                  className="code-line-nums select-none border-r px-3 py-3.5 text-right tabular-nums"
                >
                  {lines.map((_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
              )}
              <pre className="m-0 flex-1 overflow-x-visible px-4 py-3.5" style={{ tabSize: 2 }}>
                <code
                  className="block whitespace-pre font-inherit"
                  dangerouslySetInnerHTML={{
                    __html:
                      highlightedHtml ||
                      (canEdit
                        ? '<span class="tok-comment">// Clicca qui per incollare il codice...</span>'
                        : ''),
                  }}
                />
              </pre>
            </div>
          </div>
        )}
      </div>

      {(caption || (caption !== undefined && canEdit)) && (
        <figcaption className="mt-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
          <EditableText
            as="span"
            value={caption || ''}
            editable={canEdit}
            placeholder="Didascalia o nota sul codice..."
            onCommit={(nextCap) => onChange({ caption: nextCap })}
          />
        </figcaption>
      )}
    </figure>
  );
};

interface CodeWidgetRendererProps {
  block: CodeBlock;
  canEdit: boolean;
  onUpdate: (patch: Partial<CodeBlock>) => void;
}

export const CodeWidgetRenderer: React.FC<CodeWidgetRendererProps> = ({
  block,
  canEdit,
  onUpdate,
}) => {
  const alignCls = BOX_ALIGN_CLS[block.align || 'left'];
  return (
    <div className={`w-full ${alignCls}`} style={{ maxWidth: block.width || '100%' }}>
      <CodeSnippetBox
        title={block.title || ''}
        language={block.language || 'apps-script'}
        code={block.code || ''}
        theme={block.theme || 'dark'}
        showLineNumbers={block.showLineNumbers !== false}
        showCopyButton={block.showCopyButton !== false}
        maxHeight={block.maxHeight ?? 460}
        caption={block.caption ?? ''}
        canEdit={canEdit}
        onChange={(patch) => onUpdate(patch)}
      />
    </div>
  );
};
