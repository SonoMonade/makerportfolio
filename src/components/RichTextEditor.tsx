import React, { useEffect, useRef, useState } from 'react';
import { Bold, Italic, Link2, List, ListOrdered, Quote, RemoveFormatting, Underline } from 'lucide-react';
import { plainTextToHtml, sanitizeRichHtml } from '../utils/richText';

interface RichTextEditorProps {
  html: string;
  fallbackText?: string;
  onChange: (cleanHtml: string, plainText: string) => void;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  html,
  fallbackText = '',
  onChange,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [linkPromptOpen, setLinkPromptOpen] = useState(false);
  const [linkHref, setLinkHref] = useState('https://');
  const savedRangeRef = useRef<Range | null>(null);

  const initialHtml = sanitizeRichHtml(html || plainTextToHtml(fallbackText));

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (document.activeElement !== el) {
      const next = sanitizeRichHtml(html || plainTextToHtml(fallbackText));
      if (el.innerHTML !== next) {
        el.innerHTML = next;
      }
    }
  }, [html, fallbackText]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const clean = sanitizeRichHtml(el.innerHTML);
    const plain = (el.innerText || '').trim();
    onChange(clean, plain);
  };

  const execCmd = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    try {
      document.execCommand(cmd, false, value);
    } catch {
      // ignore unsupported command
    }
    emitChange();
  };

  const openLinkInput = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
    setLinkHref('https://');
    setLinkPromptOpen(true);
  };

  const applyLink = () => {
    editorRef.current?.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
    const clean = linkHref.trim();
    if (clean) {
      execCmd('createLink', clean);
    }
    setLinkPromptOpen(false);
  };

  const btnCls =
    'inline-flex h-6 w-6 items-center justify-center rounded border border-transparent text-neutral-700 hover:border-neutral-300 hover:bg-neutral-100';

  return (
    <div className="rounded border border-neutral-200 bg-white">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-neutral-200 bg-neutral-50 px-1.5 py-1">
        <button
          type="button"
          title="Grassetto"
          onMouseDown={(e) => {
            e.preventDefault();
            execCmd('bold');
          }}
          className={btnCls}
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Corsivo"
          onMouseDown={(e) => {
            e.preventDefault();
            execCmd('italic');
          }}
          className={btnCls}
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Sottolineato"
          onMouseDown={(e) => {
            e.preventDefault();
            execCmd('underline');
          }}
          className={btnCls}
        >
          <Underline className="h-3.5 w-3.5" />
        </button>
        <span className="mx-1 h-4 w-px bg-neutral-300" />
        <button
          type="button"
          title="Elenco puntato"
          onMouseDown={(e) => {
            e.preventDefault();
            execCmd('insertUnorderedList');
          }}
          className={btnCls}
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Elenco numerato"
          onMouseDown={(e) => {
            e.preventDefault();
            execCmd('insertOrderedList');
          }}
          className={btnCls}
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Citazione"
          onMouseDown={(e) => {
            e.preventDefault();
            execCmd('formatBlock', 'blockquote');
          }}
          className={btnCls}
        >
          <Quote className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Inserisci Link"
          onMouseDown={(e) => {
            e.preventDefault();
            openLinkInput();
          }}
          className={btnCls}
        >
          <Link2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Rimuovi formattazione"
          onMouseDown={(e) => {
            e.preventDefault();
            execCmd('removeFormat');
          }}
          className={btnCls}
        >
          <RemoveFormatting className="h-3.5 w-3.5" />
        </button>
      </div>

      {linkPromptOpen && (
        <div className="flex items-center gap-1.5 border-b border-neutral-200 bg-blue-50/70 px-2 py-1.5">
          <input
            type="text"
            value={linkHref}
            onChange={(e) => setLinkHref(e.target.value)}
            placeholder="https://... oppure #pagina"
            className="flex-1 rounded border border-neutral-300 bg-white px-2 py-1 text-[11px] outline-none focus:border-blue-600"
          />
          <button
            type="button"
            onClick={applyLink}
            className="rounded bg-blue-600 px-2 py-1 text-[10.5px] font-semibold text-white"
          >
            Applica
          </button>
          <button
            type="button"
            onClick={() => setLinkPromptOpen(false)}
            className="rounded border border-neutral-300 bg-white px-2 py-1 text-[10.5px]"
          >
            Annulla
          </button>
        </div>
      )}

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onBlur={emitChange}
        dangerouslySetInnerHTML={{ __html: initialHtml }}
        className="rich-text-content min-h-[84px] max-h-[220px] overflow-y-auto px-2.5 py-2 text-xs leading-relaxed text-neutral-900 outline-none"
      />
    </div>
  );
};
