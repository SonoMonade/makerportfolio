import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface LightboxItem {
  src: string;
  caption: string;
}

interface LightboxModalProps {
  items: LightboxItem[];
  index: number;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({
  items,
  index,
  onClose,
  onChangeIndex,
}) => {
  const isOpen = items.length > 0 && index >= 0 && index < items.length;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && items.length > 1) {
        onChangeIndex((index - 1 + items.length) % items.length);
      } else if (e.key === 'ArrowRight' && items.length > 1) {
        onChangeIndex((index + 1) % items.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, index, items.length, onClose, onChangeIndex]);

  if (!isOpen) return null;
  const current = items[index];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Visualizzatore immagine"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[2000] flex flex-col justify-between bg-[#0c0c0d]/95 p-6 text-white backdrop-blur-sm"
    >
      <div className="flex items-center justify-between text-xs text-white/75 tabular-nums">
        <span>
          {index + 1} / {items.length}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Chiudi visualizzatore"
          className="inline-flex h-10 w-10 items-center justify-center rounded text-white/90 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="relative flex min-h-0 flex-1 items-center justify-center px-12 py-4"
      >
        {items.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((index - 1 + items.length) % items.length);
            }}
            aria-label="Immagine precedente"
            className="absolute left-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <img
          src={current.src}
          alt={current.caption || 'Anteprima immagine'}
          referrerPolicy="no-referrer"
          className="max-h-[78vh] max-w-full rounded object-contain shadow-2xl"
        />

        {items.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((index + 1) % items.length);
            }}
            aria-label="Immagine successiva"
            className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      <p className="mx-auto max-w-[72ch] text-center text-[13px] text-white/80">
        {current.caption}
      </p>
    </div>
  );
};
