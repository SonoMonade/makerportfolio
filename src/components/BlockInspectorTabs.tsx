import React, { useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  ArrowRight,
  Image as ImageIcon,
  Link2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  Unlink2,
  Upload,
} from 'lucide-react';
import {
  AccordionBlock,
  AlignItemsOption,
  AspectPreset,
  BackgroundType,
  BlockAdvancedSettings,
  BlockStyleSettings,
  BorderStyleOption,
  ContainerLayoutSettings,
  ContentBlock,
  ExtendedAlignOption,
  FlexDirectionOption,
  FONT_FAMILIES,
  FontWeightOption,
  FormBlock,
  FourSideSpacing,
  GalleryBlock,
  HeadingBlock,
  HeadingTag,
  ImageFitOption,
  JustifyContentOption,
  MapBlock,
  MotionPreset,
  PortfolioData,
  ShadowPreset,
  TabsBlock,
  TextBlock,
  TextTransformOption,
  THEME_PRESETS,
} from '../types/portfolio';
import { compressImageFile, createGraphicPlaceholderSvg, resolveThemeColors } from '../utils/helpers';
import { geocodeAddressOsm } from '../utils/richText';
import { RichTextEditor } from './RichTextEditor';

const inputCls =
  'w-full rounded border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-900 outline-none focus:border-blue-600 transition-colors';
const lblCls = 'mb-1 block text-[11px] font-medium text-neutral-600';
const btnSmCls =
  'inline-flex items-center justify-center gap-1 rounded border border-neutral-200 bg-white px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 transition-colors';

interface ColorPickerFieldProps {
  label: string;
  value?: string;
  theme: PortfolioData['theme'];
  onChange: (hex: string) => void;
}

export const ColorPickerField: React.FC<ColorPickerFieldProps> = ({
  label,
  value,
  theme,
  onChange,
}) => {
  const pal = resolveThemeColors(theme, THEME_PRESETS);
  const globalSwatches = [
    { name: 'Primario', hex: pal.text },
    { name: 'Secondario', hex: pal.secondary },
    { name: 'Accento', hex: pal.accent },
    { name: 'Sfondo', hex: pal.bg },
    { name: 'Superficie', hex: pal.surface },
  ];

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[11px] font-medium text-neutral-600">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-[10px] text-neutral-400 underline hover:text-neutral-700"
          >
            Ripristina
          </button>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={value && /^#[0-9a-fA-F]{6}$/.test(value) ? value : pal.text}
          onChange={(e) => onChange(e.target.value)}
          title="Ruota cromatica"
          className="h-7 w-8 shrink-0 cursor-pointer rounded border border-neutral-200 bg-white p-0.5"
        />
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Es. #FF0000 o globale"
          className="w-full rounded border border-neutral-200 bg-white px-2 py-1 font-mono text-[11px] text-neutral-900 outline-none focus:border-blue-600"
        />
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1">
        <span className="text-[9.5px] text-neutral-400">Globali:</span>
        {globalSwatches.map((sw) => (
          <button
            key={sw.name}
            type="button"
            title={`Usa colore globale: ${sw.name} (${sw.hex})`}
            onClick={() => onChange(sw.hex)}
            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9.5px] transition-colors ${
              value?.toLowerCase() === sw.hex.toLowerCase()
                ? 'border-blue-600 bg-blue-50 font-semibold text-blue-700'
                : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
            }`}
          >
            <span
              className="h-2.5 w-2.5 rounded-full border border-black/15"
              style={{ backgroundColor: sw.hex }}
            />
            <span>{sw.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

interface FourSideControlProps {
  label: string;
  value?: FourSideSpacing;
  fallbackTop?: number;
  fallbackBottom?: number;
  onChange: (next: FourSideSpacing) => void;
}

const FourSideControl: React.FC<FourSideControlProps> = ({
  label,
  value,
  fallbackTop,
  fallbackBottom,
  onChange,
}) => {
  const linked = value?.linked ?? false;
  const top = value?.top ?? fallbackTop ?? 0;
  const right = value?.right ?? 0;
  const bottom = value?.bottom ?? fallbackBottom ?? 0;
  const left = value?.left ?? 0;

  const updateSide = (side: 'top' | 'right' | 'bottom' | 'left', raw: string) => {
    const n = raw === '' ? 0 : Number(raw);
    if (!Number.isFinite(n)) return;
    if (linked) {
      onChange({ top: n, right: n, bottom: n, left: n, linked: true });
    } else {
      onChange({ top, right, bottom, left, [side]: n, linked: false });
    }
  };

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[11px] font-medium text-neutral-600">{label} (px)</span>
        <button
          type="button"
          title={
            linked
              ? 'Valori collegati (clicca per scollegare e modificare un solo lato)'
              : 'Valori scollegati (clicca per collegare tutti i lati)'
          }
          onClick={() => onChange({ top, right, bottom, left, linked: !linked })}
          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
            linked
              ? 'border-blue-600 bg-blue-50 text-blue-700'
              : 'border-neutral-200 bg-white text-neutral-500 hover:bg-neutral-50'
          }`}
        >
          {linked ? <Link2 className="h-3 w-3" /> : <Unlink2 className="h-3 w-3" />}
          <span>{linked ? 'Collegati' : 'Scollegati'}</span>
        </button>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {(
          [
            ['top', 'Alto', top],
            ['right', 'Destra', right],
            ['bottom', 'Basso', bottom],
            ['left', 'Sinistra', left],
          ] as const
        ).map(([key, caption, numVal]) => (
          <div key={key}>
            <input
              type="number"
              value={numVal}
              onChange={(e) => updateSide(key, e.target.value)}
              className="w-full rounded border border-neutral-200 bg-white px-1.5 py-1 text-center text-[11px] tabular-nums text-neutral-900 outline-none focus:border-blue-600"
            />
            <span className="mt-0.5 block text-center text-[9.5px] text-neutral-400">
              {caption}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* Container Layout Controls (Row/Column, Justify, Align) */
export const ContainerLayoutControls: React.FC<{
  layout?: ContainerLayoutSettings;
  onChange: (next: ContainerLayoutSettings) => void;
}> = ({ layout, onChange }) => {
  const dir = layout?.direction || 'row';
  const justify = layout?.justifyContent || 'flex-start';
  const align = layout?.alignItems || 'stretch';

  return (
    <div className="rounded border border-neutral-200 bg-neutral-50/70 p-2 space-y-2">
      <span className="block text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
        Layout Contenitore
      </span>
      <div className="grid grid-cols-2 gap-1.5">
        <div>
          <label className={lblCls}>Direzione</label>
          <select
            value={dir}
            onChange={(e) =>
              onChange({ ...layout, direction: e.target.value as FlexDirectionOption })
            }
            className={inputCls}
          >
            <option value="row">Riga (affiancati)</option>
            <option value="column">Colonna (impilati)</option>
          </select>
        </div>
        <div>
          <label className={lblCls}>Allinea elementi</label>
          <select
            value={align}
            onChange={(e) =>
              onChange({ ...layout, alignItems: e.target.value as AlignItemsOption })
            }
            className={inputCls}
          >
            <option value="stretch">Adatta (Stretch)</option>
            <option value="flex-start">Inizio</option>
            <option value="center">Centro</option>
            <option value="flex-end">Fine</option>
          </select>
        </div>
      </div>
      <div>
        <label className={lblCls}>Giustifica contenuto</label>
        <select
          value={justify}
          onChange={(e) =>
            onChange({ ...layout, justifyContent: e.target.value as JustifyContentOption })
          }
          className={inputCls}
        >
          <option value="flex-start">Inizio (Sinistra)</option>
          <option value="center">Centro</option>
          <option value="flex-end">Fine (Destra)</option>
          <option value="space-between">Spazio tra elementi</option>
          <option value="space-around">Spazio uniforme</option>
        </select>
      </div>
    </div>
  );
};

interface BlockInspectorTabsProps {
  block: ContentBlock;
  theme: PortfolioData['theme'];
  onUpdateBlock: (patch: Partial<ContentBlock>) => void;
  onOpenMediaLibrary: (onPick: (url: string) => void) => void;
  onNotify: (msg: string) => void;
  contentSlot?: React.ReactNode;
}

export const BlockInspectorTabs: React.FC<BlockInspectorTabsProps> = ({
  block,
  theme,
  onUpdateBlock,
  onOpenMediaLibrary,
  onNotify,
  contentSlot,
}) => {
  const [subTab, setSubTab] = useState<'content' | 'style' | 'advanced'>('content');
  const [typoOpen, setTypoOpen] = useState(false);
  const [searchingMap, setSearchingMap] = useState(false);

  const style: BlockStyleSettings = block.style || {};
  const adv: BlockAdvancedSettings = block.advanced || {};
  const typo = style.typography || {};
  const bg = style.background || { type: 'none' as BackgroundType };
  const border = style.border || { style: 'none' as BorderStyleOption, width: 1, radius: 0, shadow: 'none' as ShadowPreset };

  const patchStyle = (partial: Partial<BlockStyleSettings>) => {
    onUpdateBlock({ style: { ...style, ...partial } });
  };

  const patchAdv = (partial: Partial<BlockAdvancedSettings>) => {
    onUpdateBlock({ advanced: { ...adv, ...partial } });
  };

  const uploadImg = async (file: File, onReady: (url: string) => void) => {
    try {
      const url = await compressImageFile(file, { maxDimension: 1800, quality: 0.84 });
      onReady(url);
      onNotify('Immagine ottimizzata e caricata');
    } catch {
      onNotify('Errore caricamento immagine');
    }
  };

  const renderAlignmentButtons = (
    value: ExtendedAlignOption | undefined,
    onChange: (next: ExtendedAlignOption) => void,
    includeJustify = true
  ) => {
    const opts: Array<{ val: ExtendedAlignOption; icon: React.ReactNode; title: string }> = [
      { val: 'left', icon: <AlignLeft className="h-3.5 w-3.5" />, title: 'Sinistra' },
      { val: 'center', icon: <AlignCenter className="h-3.5 w-3.5" />, title: 'Centro' },
      { val: 'right', icon: <AlignRight className="h-3.5 w-3.5" />, title: 'Destra' },
      ...(includeJustify
        ? [{ val: 'justify' as const, icon: <AlignJustify className="h-3.5 w-3.5" />, title: 'Giustificato' }]
        : []),
    ];
    return (
      <div className="flex gap-1">
        {opts.map((o) => (
          <button
            key={o.val}
            type="button"
            title={o.title}
            onClick={() => onChange(o.val)}
            className={`flex-1 inline-flex items-center justify-center rounded border py-1 transition-colors ${
              (value || 'left') === o.val
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
            }`}
          >
            {o.icon}
          </button>
        ))}
      </div>
    );
  };

  const renderBuiltInWidgetContent = () => {
    if (block.type === 'heading') {
      const hb = block as HeadingBlock;
      return (
        <div className="space-y-2.5">
          <div>
            <label className={lblCls}>Testo del Titolo</label>
            <textarea
              rows={2}
              value={hb.text}
              onChange={(e) => onUpdateBlock({ text: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={lblCls}>Tag HTML</label>
              <select
                value={hb.tag || 'h2'}
                onChange={(e) => onUpdateBlock({ tag: e.target.value as HeadingTag })}
                className={inputCls}
              >
                <option value="h1">H1 (Principale)</option>
                <option value="h2">H2 (Capitolo)</option>
                <option value="h3">H3 (Sezione)</option>
                <option value="h4">H4 (Sottotitolo)</option>
                <option value="h5">H5 (Piccolo)</option>
                <option value="h6">H6 (Micro)</option>
              </select>
            </div>
            <div>
              <label className={lblCls}>Larghezza Box</label>
              <input
                type="text"
                value={hb.width || '100%'}
                onChange={(e) => onUpdateBlock({ width: e.target.value })}
                placeholder="100% o 68ch"
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className={lblCls}>Allineamento</label>
            {renderAlignmentButtons(hb.align, (next) => onUpdateBlock({ align: next }))}
          </div>
          <div>
            <label className={lblCls}>Link opzionale (URL o #pagina)</label>
            <input
              type="text"
              value={hb.linkUrl || ''}
              onChange={(e) => onUpdateBlock({ linkUrl: e.target.value })}
              placeholder="https://... oppure #info"
              className={inputCls}
            />
          </div>
        </div>
      );
    }

    if (block.type === 'text') {
      const tb = block as TextBlock;
      return (
        <div className="space-y-2.5">
          <div>
            <label className={lblCls}>Titolo Paragrafo (opzionale)</label>
            <input
              type="text"
              value={tb.heading || ''}
              onChange={(e) => onUpdateBlock({ heading: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={lblCls}>Editor di Testo (Grassetto, Corsivo, Elenchi, Link)</label>
            <RichTextEditor
              html={tb.richHtml || ''}
              fallbackText={tb.text || ''}
              onChange={(cleanHtml, plainText) =>
                onUpdateBlock({ richHtml: cleanHtml, text: plainText })
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={lblCls}>Allineamento</label>
              {renderAlignmentButtons(tb.align, (next) => onUpdateBlock({ align: next }))}
            </div>
            <div>
              <label className={lblCls}>Larghezza massima</label>
              <input
                type="text"
                value={tb.width || '68ch'}
                onChange={(e) => onUpdateBlock({ width: e.target.value })}
                placeholder="68ch o 100%"
                className={inputCls}
              />
            </div>
          </div>
        </div>
      );
    }

    if (block.type === 'gallery') {
      const gb = block as GalleryBlock;
      const items = gb.items || [];
      const setItems = (next: GalleryBlock['items']) => onUpdateBlock({ items: next });

      return (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={lblCls}>Modalità</label>
              <select
                value={gb.displayMode || 'grid'}
                onChange={(e) =>
                  onUpdateBlock({ displayMode: e.target.value as 'grid' | 'carousel' })
                }
                className={inputCls}
              >
                <option value="grid">Griglia Immagini</option>
                <option value="carousel">Carosello a scorrimento</option>
              </select>
            </div>
            <div>
              <label className={lblCls}>
                {gb.displayMode === 'carousel' ? 'Slide visibili' : 'Colonne'}
              </label>
              {gb.displayMode === 'carousel' ? (
                <select
                  value={gb.slidesPerView || 1}
                  onChange={(e) => onUpdateBlock({ slidesPerView: Number(e.target.value) })}
                  className={inputCls}
                >
                  <option value={1}>1 slide per volta</option>
                  <option value={2}>2 slide affiancate</option>
                  <option value={3}>3 slide affiancate</option>
                </select>
              ) : (
                <select
                  value={gb.columns || 3}
                  onChange={(e) => onUpdateBlock({ columns: Number(e.target.value) })}
                  className={inputCls}
                >
                  <option value={2}>2 Colonne</option>
                  <option value={3}>3 Colonne</option>
                  <option value={4}>4 Colonne</option>
                  <option value={5}>5 Colonne</option>
                </select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <div>
              <label className={lblCls}>Spazio (px)</label>
              <input
                type="number"
                min={0}
                max={64}
                value={gb.gap ?? 16}
                onChange={(e) => onUpdateBlock({ gap: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={lblCls}>Proporzione</label>
              <select
                value={gb.aspect || '4/3'}
                onChange={(e) => onUpdateBlock({ aspect: e.target.value as AspectPreset })}
                className={inputCls}
              >
                <option value="auto">Originale</option>
                <option value="16/9">16:9</option>
                <option value="4/3">4:3</option>
                <option value="1/1">1:1</option>
                <option value="3/4">3:4</option>
              </select>
            </div>
            <div>
              <label className={lblCls}>Adatta</label>
              <select
                value={gb.imgFit || 'cover'}
                onChange={(e) => onUpdateBlock({ imgFit: e.target.value as ImageFitOption })}
                className={inputCls}
              >
                <option value="cover">Riempi</option>
                <option value="contain">Intera</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className={lblCls}>Immagini ({items.length})</span>
              <button
                type="button"
                onClick={() =>
                  setItems([
                    ...items,
                    {
                      id: `gal-${Date.now().toString(36)}`,
                      imageUrl: '',
                      caption: `Immagine ${items.length + 1}`,
                      svg: createGraphicPlaceholderSvg(
                        '#f4f4f3',
                        '#111111',
                        '#2563eb',
                        `Foto ${items.length + 1}`,
                        'photo'
                      ),
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded bg-neutral-900 px-2 py-0.5 text-[10.5px] font-medium text-white hover:bg-blue-600"
              >
                <Plus className="h-3 w-3" />
                <span>Aggiungi foto</span>
              </button>
            </div>

            {items.map((it, idx) => (
              <div
                key={it.id || idx}
                className="rounded border border-neutral-200 bg-neutral-50 p-2 space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    title="Clicca per aprire la Libreria Media"
                    onClick={() =>
                      onOpenMediaLibrary((url) =>
                        setItems(items.map((x, i) => (i === idx ? { ...x, imageUrl: url } : x)))
                      )
                    }
                    className="h-10 w-12 shrink-0 overflow-hidden rounded border border-neutral-300 bg-white"
                  >
                    {it.imageUrl ? (
                      <img src={it.imageUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-neutral-400">
                        <ImageIcon className="h-4 w-4" />
                      </span>
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      value={it.caption || ''}
                      onChange={(e) =>
                        setItems(
                          items.map((x, i) => (i === idx ? { ...x, caption: e.target.value } : x))
                        )
                      }
                      placeholder="Didascalia foto..."
                      className={inputCls}
                    />
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const copy = [...items];
                        [copy[idx], copy[idx - 1]] = [copy[idx - 1], copy[idx]];
                        setItems(copy);
                      }}
                      className="rounded p-1 hover:bg-neutral-200 disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => {
                        const copy = [...items];
                        [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
                        setItems(copy);
                      }}
                      className="rounded p-1 hover:bg-neutral-200 disabled:opacity-30"
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setItems(items.filter((_, i) => i !== idx))}
                      className="rounded p-1 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <label className={`${btnSmCls} flex-1 cursor-pointer`}>
                    <Upload className="h-3 w-3" />
                    <span>Carica PC</span>
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          void uploadImg(f, (url) =>
                            setItems(items.map((x, i) => (i === idx ? { ...x, imageUrl: url } : x)))
                          );
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMediaLibrary((url) =>
                        setItems(items.map((x, i) => (i === idx ? { ...x, imageUrl: url } : x)))
                      )
                    }
                    className={`${btnSmCls} flex-1`}
                  >
                    <ImageIcon className="h-3 w-3" />
                    <span>Libreria</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (block.type === 'accordion') {
      const ab = block as AccordionBlock;
      const items = ab.items || [];
      const setItems = (next: AccordionBlock['items']) => onUpdateBlock({ items: next });
      return (
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-3 text-[11px] text-neutral-700">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={ab.firstOpen !== false}
                onChange={(e) => onUpdateBlock({ firstOpen: e.target.checked })}
              />
              <span>Prima voce aperta</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={Boolean(ab.allowMultiple)}
                onChange={(e) => onUpdateBlock({ allowMultiple: e.target.checked })}
              />
              <span>Più voci aperte insieme</span>
            </label>
          </div>

          <div className="space-y-2">
            {items.map((it, idx) => (
              <div key={it.id || idx} className="rounded border border-neutral-200 bg-neutral-50 p-2 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={it.title}
                    onChange={(e) =>
                      setItems(items.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                    }
                    placeholder="Domanda / Titolo"
                    className={`${inputCls} font-medium`}
                  />
                  <button
                    type="button"
                    onClick={() => setItems(items.filter((_, i) => i !== idx))}
                    className="rounded p-1 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={it.content}
                  onChange={(e) =>
                    setItems(
                      items.map((x, i) => (i === idx ? { ...x, content: e.target.value } : x))
                    )
                  }
                  placeholder="Risposta / Contenuto..."
                  className={inputCls}
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setItems([
                ...items,
                {
                  id: `acc-${Date.now().toString(36)}`,
                  title: `Nuova domanda ${items.length + 1}`,
                  content: 'Scrivi qui il testo della risposta.',
                },
              ])
            }
            className={`${btnSmCls} w-full`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Aggiungi voce Fisarmonica</span>
          </button>
        </div>
      );
    }

    if (block.type === 'tabs') {
      const tb = block as TabsBlock;
      const items = tb.items || [];
      const setItems = (next: TabsBlock['items']) => onUpdateBlock({ items: next });
      return (
        <div className="space-y-2.5">
          <div>
            <label className={lblCls}>Orientamento Schede</label>
            <select
              value={tb.orientation || 'horizontal'}
              onChange={(e) =>
                onUpdateBlock({ orientation: e.target.value as 'horizontal' | 'vertical' })
              }
              className={inputCls}
            >
              <option value="horizontal">Orizzontale (sopra)</option>
              <option value="vertical">Verticale (laterale)</option>
            </select>
          </div>
          <div className="space-y-2">
            {items.map((it, idx) => (
              <div key={it.id || idx} className="rounded border border-neutral-200 bg-neutral-50 p-2 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={it.label}
                    onChange={(e) =>
                      setItems(items.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                    }
                    placeholder="Etichetta scheda"
                    className={`${inputCls} font-semibold`}
                  />
                  <button
                    type="button"
                    onClick={() => setItems(items.filter((_, i) => i !== idx))}
                    className="rounded p-1 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={it.title || ''}
                  onChange={(e) =>
                    setItems(items.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                  }
                  placeholder="Titolo interno (opzionale)"
                  className={inputCls}
                />
                <textarea
                  rows={2}
                  value={it.content}
                  onChange={(e) =>
                    setItems(
                      items.map((x, i) => (i === idx ? { ...x, content: e.target.value } : x))
                    )
                  }
                  placeholder="Contenuto scheda..."
                  className={inputCls}
                />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              setItems([
                ...items,
                {
                  id: `tab-${Date.now().toString(36)}`,
                  label: `Scheda ${items.length + 1}`,
                  title: 'Titolo scheda',
                  content: 'Contenuto della nuova scheda.',
                },
              ])
            }
            className={`${btnSmCls} w-full`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Aggiungi scheda</span>
          </button>
        </div>
      );
    }

    if (block.type === 'map') {
      const mb = block as MapBlock;
      const handleSearch = async () => {
        if (!mb.address.trim()) return;
        setSearchingMap(true);
        const found = await geocodeAddressOsm(mb.address);
        setSearchingMap(false);
        if (found) {
          onUpdateBlock({
            lat: found.lat,
            lng: found.lng,
            caption: mb.caption || mb.address,
          });
          onNotify(`Posizione aggiornata: ${mb.address}`);
        } else {
          onNotify('Indirizzo non trovato: inserisci città/via o coordinate.');
        }
      };

      return (
        <div className="space-y-2.5">
          <div>
            <label className={lblCls}>Indirizzo o Città</label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={mb.address || ''}
                onChange={(e) => onUpdateBlock({ address: e.target.value })}
                placeholder="Es. Via del Corso, Roma"
                className={inputCls}
              />
              <button
                type="button"
                disabled={searchingMap}
                onClick={() => void handleSearch()}
                className="inline-flex shrink-0 items-center gap-1 rounded bg-neutral-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-600 disabled:opacity-50"
              >
                <Search className="h-3 w-3" />
                <span>{searchingMap ? '...' : 'Cerca'}</span>
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={lblCls}>Zoom ({mb.zoom || 13})</label>
              <input
                type="range"
                min={4}
                max={18}
                value={mb.zoom || 13}
                onChange={(e) => onUpdateBlock({ zoom: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </div>
            <div>
              <label className={lblCls}>Altezza ({mb.height || 360}px)</label>
              <input
                type="range"
                min={200}
                max={640}
                step={20}
                value={mb.height || 360}
                onChange={(e) => onUpdateBlock({ height: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </div>
          </div>
          <div>
            <label className={lblCls}>Didascalia indirizzo</label>
            <input
              type="text"
              value={mb.caption || ''}
              onChange={(e) => onUpdateBlock({ caption: e.target.value })}
              placeholder="Studio — Roma"
              className={inputCls}
            />
          </div>
          <div>
            <label className={lblCls}>
              <MapPin className="mr-1 inline h-3 w-3" />
              URL iframe personalizzato (opzionale)
            </label>
            <input
              type="text"
              value={mb.customEmbedUrl || ''}
              onChange={(e) => onUpdateBlock({ customEmbedUrl: e.target.value })}
              placeholder="Lascia vuoto per mappa automatica"
              className={inputCls}
            />
          </div>
        </div>
      );
    }

    if (block.type === 'form') {
      const fb = block as FormBlock;
      return (
        <div className="space-y-2.5">
          <div>
            <label className={lblCls}>Tipologia Modulo</label>
            <select
              value={fb.preset || 'contact'}
              onChange={(e) => {
                const preset = e.target.value as 'contact' | 'newsletter';
                onUpdateBlock(
                  preset === 'newsletter'
                    ? {
                        preset,
                        title: 'Iscriviti alla Newsletter',
                        subtitle: 'Aggiornamenti su nuove pubblicazioni e mostre.',
                        showName: false,
                        showSubject: false,
                        showMessage: false,
                        showPrivacy: false,
                        submitLabel: 'Iscriviti',
                      }
                    : {
                        preset,
                        title: 'Scrivimi per un progetto',
                        subtitle: 'Compila il modulo per informazioni o collaborazioni.',
                        showName: true,
                        showSubject: true,
                        showMessage: true,
                        showPrivacy: true,
                        submitLabel: 'Invia messaggio',
                      }
                );
              }}
              className={inputCls}
            >
              <option value="contact">Modulo Contatti Completo</option>
              <option value="newsletter">Iscrizione Newsletter (Compatto)</option>
            </select>
          </div>
          <div>
            <label className={lblCls}>Titolo Modulo</label>
            <input
              type="text"
              value={fb.title}
              onChange={(e) => onUpdateBlock({ title: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={lblCls}>Email destinatario (invio mailto)</label>
            <input
              type="email"
              value={fb.recipientEmail || ''}
              onChange={(e) => onUpdateBlock({ recipientEmail: e.target.value })}
              placeholder="info@tuodominio.it"
              className={inputCls}
            />
          </div>
          <div>
            <label className={lblCls}>Endpoint Formspree / Webhook (opzionale)</label>
            <input
              type="url"
              value={fb.endpointUrl || ''}
              onChange={(e) => onUpdateBlock({ endpointUrl: e.target.value })}
              placeholder="https://formspree.io/f/..."
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px] text-neutral-700">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={fb.showName}
                onChange={(e) => onUpdateBlock({ showName: e.target.checked })}
              />
              <span>Campo Nome</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={fb.showSubject}
                onChange={(e) => onUpdateBlock({ showSubject: e.target.checked })}
              />
              <span>Campo Oggetto</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={fb.showMessage}
                onChange={(e) => onUpdateBlock({ showMessage: e.target.checked })}
              />
              <span>Campo Messaggio</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={fb.showPrivacy}
                onChange={(e) => onUpdateBlock({ showPrivacy: e.target.checked })}
              />
              <span>Checkbox Privacy</span>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={lblCls}>Testo Pulsante</label>
              <input
                type="text"
                value={fb.submitLabel || ''}
                onChange={(e) => onUpdateBlock({ submitLabel: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={lblCls}>Larghezza Box</label>
              <input
                type="text"
                value={fb.width || '680px'}
                onChange={(e) => onUpdateBlock({ width: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        </div>
      );
    }

    return contentSlot;
  };

  return (
    <div className="space-y-2.5">
      {/* ELEMENTOR 3-TAB BAR: CONTENUTO · STILE · AVANZATO */}
      <div className="grid grid-cols-3 rounded-md border border-neutral-200 bg-neutral-100 p-0.5 text-[10.5px] font-semibold">
        {(
          [
            ['content', 'Contenuto'],
            ['style', 'Stile'],
            ['advanced', 'Avanzato'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`rounded py-1 transition-colors whitespace-nowrap ${
              subTab === id
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* A. CONTENUTO */}
      {subTab === 'content' && (
        <div className="space-y-2.5">
          {renderBuiltInWidgetContent()}
          {(block.type === 'pair' || block.type === 'grid' || block.type === 'buttons') && (
            <ContainerLayoutControls
              layout={block.layout}
              onChange={(layout) => onUpdateBlock({ layout })}
            />
          )}
        </div>
      )}

      {/* B. STILE */}
      {subTab === 'style' && (
        <div className="space-y-3">
          {/* Colors */}
          <div className="space-y-2 rounded border border-neutral-200 bg-neutral-50/70 p-2">
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
              Colori
            </span>
            <ColorPickerField
              label="Colore Testo"
              value={style.textColor}
              theme={theme}
              onChange={(hex) => patchStyle({ textColor: hex })}
            />
            {(block.type === 'heading' || block.type === 'text' || block.type === 'callout') && (
              <ColorPickerField
                label="Colore Titolo"
                value={style.headingColor}
                theme={theme}
                onChange={(hex) => patchStyle({ headingColor: hex })}
              />
            )}
          </div>

          {/* Typography with Pencil Icon toggle */}
          <div className="rounded border border-neutral-200 bg-neutral-50/70 p-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-neutral-700">Tipografia</span>
              <button
                type="button"
                onClick={() => setTypoOpen((o) => !o)}
                title="Personalizza Tipografia"
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                  typoOpen || typo.fontFamily || typo.fontSize
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                }`}
              >
                <Pencil className="h-3 w-3" />
                <span>{typoOpen ? 'Chiudi' : 'Modifica'}</span>
              </button>
            </div>

            {typoOpen && (
              <div className="mt-2.5 space-y-2 border-t border-neutral-200 pt-2">
                <div>
                  <label className={lblCls}>Famiglia Font</label>
                  <select
                    value={typo.fontFamily || ''}
                    onChange={(e) =>
                      patchStyle({ typography: { ...typo, fontFamily: e.target.value } })
                    }
                    className={inputCls}
                  >
                    <option value="">Eredita dal sito</option>
                    {FONT_FAMILIES.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <div className="col-span-2">
                    <label className={lblCls}>Grandezza</label>
                    <input
                      type="number"
                      step={typo.fontSizeUnit === 'rem' ? 0.1 : 1}
                      min={0}
                      value={typo.fontSize ?? ''}
                      onChange={(e) =>
                        patchStyle({
                          typography: {
                            ...typo,
                            fontSize: e.target.value ? Number(e.target.value) : undefined,
                          },
                        })
                      }
                      placeholder="Auto"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={lblCls}>Unità</label>
                    <select
                      value={typo.fontSizeUnit || 'px'}
                      onChange={(e) =>
                        patchStyle({
                          typography: {
                            ...typo,
                            fontSizeUnit: e.target.value as 'px' | 'rem',
                          },
                        })
                      }
                      className={inputCls}
                    >
                      <option value="px">px</option>
                      <option value="rem">rem</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className={lblCls}>Peso</label>
                    <select
                      value={typo.fontWeight || ''}
                      onChange={(e) =>
                        patchStyle({
                          typography: {
                            ...typo,
                            fontWeight: (e.target.value || undefined) as FontWeightOption | undefined,
                          },
                        })
                      }
                      className={inputCls}
                    >
                      <option value="">Predefinito</option>
                      <option value="300">Sottile (300)</option>
                      <option value="400">Normale (400)</option>
                      <option value="500">Medio (500)</option>
                      <option value="600">Semigrassetto (600)</option>
                      <option value="700">Grassetto (700)</option>
                    </select>
                  </div>
                  <div>
                    <label className={lblCls}>Trasformazione</label>
                    <select
                      value={typo.textTransform || 'none'}
                      onChange={(e) =>
                        patchStyle({
                          typography: {
                            ...typo,
                            textTransform: e.target.value as TextTransformOption,
                          },
                        })
                      }
                      className={inputCls}
                    >
                      <option value="none">Normale</option>
                      <option value="uppercase">MAIUSCOLO</option>
                      <option value="lowercase">minuscolo</option>
                      <option value="capitalize">Iniziali Maiuscole</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className={lblCls}>Interlinea ({typo.lineHeight ?? 'auto'})</label>
                    <input
                      type="number"
                      step={0.05}
                      min={0.9}
                      max={2.6}
                      value={typo.lineHeight ?? ''}
                      onChange={(e) =>
                        patchStyle({
                          typography: {
                            ...typo,
                            lineHeight: e.target.value ? Number(e.target.value) : undefined,
                          },
                        })
                      }
                      placeholder="Es. 1.6"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={lblCls}>Spaziatura lettere (em)</label>
                    <input
                      type="number"
                      step={0.01}
                      min={-0.06}
                      max={0.25}
                      value={typo.letterSpacing ?? ''}
                      onChange={(e) =>
                        patchStyle({
                          typography: {
                            ...typo,
                            letterSpacing:
                              e.target.value !== '' ? Number(e.target.value) : undefined,
                          },
                        })
                      }
                      placeholder="Es. 0.02"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Background (Solid, Gradient, Image, Video) */}
          <div className="space-y-2 rounded border border-neutral-200 bg-neutral-50/70 p-2">
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
              Sfondo Contenitore
            </span>
            <div className="grid grid-cols-5 gap-1">
              {(
                [
                  ['none', 'No'],
                  ['color', 'Tinta'],
                  ['gradient', 'Grad.'],
                  ['image', 'Foto'],
                  ['video', 'Video'],
                ] as const
              ).map(([tVal, tLbl]) => (
                <button
                  key={tVal}
                  type="button"
                  onClick={() => patchStyle({ background: { ...bg, type: tVal } })}
                  className={`rounded border py-1 text-[10px] font-medium transition-colors ${
                    (bg.type || 'none') === tVal
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                  }`}
                >
                  {tLbl}
                </button>
              ))}
            </div>

            {bg.type === 'color' && (
              <ColorPickerField
                label="Colore Sfondo"
                value={bg.color}
                theme={theme}
                onChange={(hex) => patchStyle({ background: { ...bg, type: 'color', color: hex } })}
              />
            )}

            {bg.type === 'gradient' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={lblCls}>Colore 1</label>
                    <input
                      type="color"
                      value={bg.gradientFrom || '#f4f4f5'}
                      onChange={(e) =>
                        patchStyle({
                          background: { ...bg, type: 'gradient', gradientFrom: e.target.value },
                        })
                      }
                      className="h-7 w-full cursor-pointer rounded border border-neutral-200 bg-white p-0.5"
                    />
                  </div>
                  <div>
                    <label className={lblCls}>Colore 2</label>
                    <input
                      type="color"
                      value={bg.gradientTo || '#e4e4e7'}
                      onChange={(e) =>
                        patchStyle({
                          background: { ...bg, type: 'gradient', gradientTo: e.target.value },
                        })
                      }
                      className="h-7 w-full cursor-pointer rounded border border-neutral-200 bg-white p-0.5"
                    />
                  </div>
                </div>
                <div>
                  <label className={lblCls}>Angolo ({bg.gradientAngle ?? 135}°)</label>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={bg.gradientAngle ?? 135}
                    onChange={(e) =>
                      patchStyle({
                        background: {
                          ...bg,
                          type: 'gradient',
                          gradientAngle: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-blue-600"
                  />
                </div>
              </div>
            )}

            {bg.type === 'image' && (
              <div className="space-y-2">
                <div className="flex gap-1.5">
                  <label className={`${btnSmCls} flex-1 cursor-pointer`}>
                    <Upload className="h-3 w-3" />
                    <span>Carica Sfondo</span>
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          void uploadImg(f, (url) =>
                            patchStyle({ background: { ...bg, type: 'image', imageUrl: url } })
                          );
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMediaLibrary((url) =>
                        patchStyle({ background: { ...bg, type: 'image', imageUrl: url } })
                      )
                    }
                    className={`${btnSmCls} flex-1`}
                  >
                    <ImageIcon className="h-3 w-3" />
                    <span>Libreria</span>
                  </button>
                </div>
                <div>
                  <label className={lblCls}>
                    Velo scuro leggibilità ({Math.round((bg.overlayOpacity ?? 0.25) * 100)}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={0.85}
                    step={0.05}
                    value={bg.overlayOpacity ?? 0.25}
                    onChange={(e) =>
                      patchStyle({
                        background: {
                          ...bg,
                          type: 'image',
                          overlayOpacity: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-blue-600"
                  />
                </div>
              </div>
            )}

            {bg.type === 'video' && (
              <div className="space-y-2">
                <div>
                  <label className={lblCls}>URL Video diretto (.mp4 / .webm)</label>
                  <input
                    type="text"
                    value={bg.videoUrl || ''}
                    onChange={(e) =>
                      patchStyle({ background: { ...bg, type: 'video', videoUrl: e.target.value } })
                    }
                    placeholder="https://.../sfondo.mp4"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={lblCls}>
                    Velo scuro ({Math.round((bg.overlayOpacity ?? 0.35) * 100)}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={0.85}
                    step={0.05}
                    value={bg.overlayOpacity ?? 0.35}
                    onChange={(e) =>
                      patchStyle({
                        background: {
                          ...bg,
                          type: 'video',
                          overlayOpacity: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-blue-600"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Borders, Radius & Box Shadow */}
          <div className="space-y-2 rounded border border-neutral-200 bg-neutral-50/70 p-2">
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
              Bordi e Ombre
            </span>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={lblCls}>Tipo Bordo</label>
                <select
                  value={border.style || 'none'}
                  onChange={(e) =>
                    patchStyle({
                      border: { ...border, style: e.target.value as BorderStyleOption },
                    })
                  }
                  className={inputCls}
                >
                  <option value="none">Nessuno</option>
                  <option value="solid">Linea continua</option>
                  <option value="dashed">Tratteggiato</option>
                  <option value="dotted">Punteggiato</option>
                </select>
              </div>
              <div>
                <label className={lblCls}>Spessore ({border.width ?? 1}px)</label>
                <input
                  type="number"
                  min={0}
                  max={12}
                  value={border.width ?? 1}
                  onChange={(e) =>
                    patchStyle({ border: { ...border, width: Number(e.target.value) } })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            {border.style && border.style !== 'none' && (
              <ColorPickerField
                label="Colore Bordo"
                value={border.color}
                theme={theme}
                onChange={(hex) => patchStyle({ border: { ...border, color: hex } })}
              />
            )}

            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[11px] font-medium text-neutral-600">
                  Raggio bordo ({border.radius ?? 0}px)
                </span>
                <div className="flex gap-1">
                  {[0, 8, 15, 50].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => patchStyle({ border: { ...border, radius: r } })}
                      className={`rounded border px-1.5 py-0.5 text-[9.5px] ${
                        (border.radius ?? 0) === r
                          ? 'border-blue-600 bg-blue-50 font-semibold text-blue-700'
                          : 'border-neutral-200 bg-white text-neutral-600'
                      }`}
                    >
                      {r === 50 ? '50px' : `${r}px`}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                value={border.radius ?? 0}
                onChange={(e) =>
                  patchStyle({ border: { ...border, radius: Number(e.target.value) } })
                }
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <label className={lblCls}>Ombra riquadro</label>
              <select
                value={border.shadow || 'none'}
                onChange={(e) =>
                  patchStyle({ border: { ...border, shadow: e.target.value as ShadowPreset } })
                }
                className={inputCls}
              >
                <option value="none">Nessuna ombra</option>
                <option value="sm">Leggera (Sottile)</option>
                <option value="md">Media (Card)</option>
                <option value="lg">Profonda (Fluttuante)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* C. AVANZATO */}
      {subTab === 'advanced' && (
        <div className="space-y-3">
          {/* 4-Side Margin & Padding with chain link */}
          <div className="space-y-3 rounded border border-neutral-200 bg-neutral-50/70 p-2">
            <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
              <Sliders className="h-3 w-3" />
              <span>Spaziature (Margine & Padding)</span>
            </span>
            <FourSideControl
              label="Margine esterno"
              value={adv.margin}
              fallbackTop={block.marginTop}
              fallbackBottom={block.marginBottom}
              onChange={(margin) =>
                onUpdateBlock({
                  marginTop: margin.top,
                  marginBottom: margin.bottom,
                  advanced: { ...adv, margin },
                })
              }
            />
            <FourSideControl
              label="Padding interno"
              value={adv.padding}
              onChange={(padding) => patchAdv({ padding })}
            />
          </div>

          {/* Scroll Entrance Motion Effects */}
          <div className="rounded border border-neutral-200 bg-neutral-50/70 p-2">
            <label className="mb-1 flex items-center gap-1 text-[11px] font-medium text-neutral-600">
              <Sparkles className="h-3 w-3 text-blue-600" />
              <span>Effetti di movimento (allo scroll)</span>
            </label>
            <select
              value={adv.motion || 'none'}
              onChange={(e) => patchAdv({ motion: e.target.value as MotionPreset })}
              className={inputCls}
            >
              <option value="none">Nessuna animazione</option>
              <option value="fade-in">Fade In (Dissolvenza)</option>
              <option value="slide-up">Slide Up (Dal basso)</option>
              <option value="slide-down">Slide Down (Dall’alto)</option>
              <option value="slide-left">Slide Left (Da destra)</option>
              <option value="slide-right">Slide Right (Da sinistra)</option>
              <option value="zoom-in">Zoom In (Ingrandimento)</option>
            </select>
          </div>

          {/* Responsive Visibility */}
          <div className="space-y-1.5 rounded border border-neutral-200 bg-neutral-50/70 p-2">
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
              Reattività (Visibilità dispositivi)
            </span>
            <label className="flex items-center justify-between text-xs text-neutral-700">
              <span>Nascondi su Computer (Desktop)</span>
              <input
                type="checkbox"
                checked={Boolean(adv.hideDesktop)}
                onChange={(e) => patchAdv({ hideDesktop: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between text-xs text-neutral-700">
              <span>Nascondi su Tablet</span>
              <input
                type="checkbox"
                checked={Boolean(adv.hideTablet)}
                onChange={(e) => patchAdv({ hideTablet: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between text-xs text-neutral-700">
              <span>Nascondi su Cellulare (Mobile)</span>
              <input
                type="checkbox"
                checked={Boolean(adv.hideMobile)}
                onChange={(e) => patchAdv({ hideMobile: e.target.checked })}
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
