import React from 'react';
import { Image as ImageIcon, X } from 'lucide-react';
import { MediaLibraryEntry } from '../utils/helpers';

interface MediaLibraryModalProps {
  open: boolean;
  items: MediaLibraryEntry[];
  onSelect: (url: string) => void;
  onClose: () => void;
}

export const MediaLibraryModal: React.FC<MediaLibraryModalProps> = ({
  open,
  items,
  onSelect,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Libreria Media del Portfolio"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[2100] flex items-center justify-center bg-black/60 p-6 backdrop-blur-[2px]"
    >
      <div className="flex max-h-[82vh] w-full max-w-[680px] flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white text-neutral-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ImageIcon className="h-4 w-4 text-neutral-500" />
            <span>Libreria Media del Portfolio</span>
            <span className="text-xs font-normal text-neutral-500 tabular-nums">
              · {items.length} {items.length === 1 ? 'immagine' : 'immagini'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi libreria media"
            className="inline-flex h-8 w-8 items-center justify-center rounded text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="cms-scroll grid flex-1 grid-cols-2 gap-3 overflow-y-auto p-5 sm:grid-cols-3">
          {items.length === 0 ? (
            <div className="col-span-full py-12 text-center text-sm text-neutral-500">
              Nessuna immagine ancora caricata nel portfolio. Carica una foto da un blocco o dalla
              Home per riutilizzarla qui.
            </div>
          ) : (
            items.map((item) => (
              <button
                key={item.url}
                type="button"
                onClick={() => onSelect(item.url)}
                className="group flex flex-col overflow-hidden rounded border border-neutral-200 bg-neutral-50 text-left transition-colors hover:border-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                  <img
                    src={item.url}
                    alt={item.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </div>
                <span className="truncate px-2.5 py-2 text-[11.5px] text-neutral-600">
                  {item.label}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
