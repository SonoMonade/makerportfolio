import React from 'react';
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react';
import { ActionButtonItem, ExtendedAlignOption } from '../types/portfolio';
import { safeUrl } from '../utils/helpers';
import { EditableText } from './EditableText';

export function getButtonInlineStyle(
  variant: ActionButtonItem['variant']
): React.CSSProperties {
  if (variant === 'accent') {
    return {
      backgroundColor: 'var(--accent-color)',
      color: 'var(--accent-contrast)',
      borderColor: 'var(--accent-color)',
    };
  }
  if (variant === 'solid') {
    return {
      backgroundColor: 'var(--text-primary)',
      color: 'var(--bg-color)',
      borderColor: 'var(--text-primary)',
    };
  }
  if (variant === 'ghost') {
    return {
      backgroundColor: 'transparent',
      color: 'var(--accent-color)',
      borderColor: 'transparent',
    };
  }
  return {
    backgroundColor: 'transparent',
    color: 'var(--text-primary)',
    borderColor: 'var(--border-color)',
  };
}

function getButtonSizeClass(size?: ActionButtonItem['size']): string {
  if (size === 'sm') return 'px-3 py-1.5 text-[11.5px]';
  if (size === 'lg') return 'px-5 py-2.5 text-[13.5px]';
  return 'px-4 py-2 text-[12.5px]';
}

export const ActionButtonRenderer: React.FC<{
  btn: ActionButtonItem;
  canEdit: boolean;
  fullWidth?: boolean;
  canMoveLeft?: boolean;
  canMoveRight?: boolean;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  onCommitLabel: (val: string) => void;
  onNavigateHash: (hash: string) => void;
}> = ({
  btn,
  canEdit,
  fullWidth,
  canMoveLeft,
  canMoveRight,
  onMoveLeft,
  onMoveRight,
  onCommitLabel,
  onNavigateHash,
}) => {
  const rawUrl = (btn.url || '').trim();
  const isHashLink = rawUrl.startsWith('#') && rawUrl.length > 1;
  const href = isHashLink ? rawUrl : safeUrl(rawUrl) || '#';
  const baseStyle = getButtonInlineStyle(btn.variant || 'accent');
  const style: React.CSSProperties = {
    ...baseStyle,
    backgroundColor: btn.customBg || baseStyle.backgroundColor,
    color: btn.customColor || baseStyle.color,
    borderColor: btn.customBg || baseStyle.borderColor,
    borderRadius:
      typeof btn.borderRadius === 'number' ? `${btn.borderRadius}px` : '4px',
  };
  const sizeCls = getButtonSizeClass(btn.size);
  const baseCls = `inline-flex items-center justify-center gap-1.5 border font-medium transition-opacity hover:opacity-75 whitespace-nowrap ${sizeCls} ${
    btn.variant === 'ghost' ? 'px-1 underline underline-offset-4' : ''
  } ${fullWidth ? 'w-full' : ''}`;

  if (canEdit) {
    return (
      <span
        className={`group/btn relative inline-flex items-center ${fullWidth ? 'flex-1' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {(canMoveLeft || canMoveRight) && (
          <span className="pointer-events-none absolute -top-6 left-1/2 z-30 inline-flex -translate-x-1/2 items-center gap-0.5 rounded bg-neutral-900/90 px-1 py-0.5 text-[10px] text-white opacity-0 shadow transition-opacity group-hover/btn:pointer-events-auto group-hover/btn:opacity-100">
            <button
              type="button"
              disabled={!canMoveLeft}
              title="Sposta a sinistra"
              onClick={onMoveLeft}
              className="rounded p-0.5 hover:bg-white/20 disabled:opacity-30"
            >
              <ArrowLeft className="h-2.5 w-2.5" />
            </button>
            <button
              type="button"
              disabled={!canMoveRight}
              title="Sposta a destra"
              onClick={onMoveRight}
              className="rounded p-0.5 hover:bg-white/20 disabled:opacity-30"
            >
              <ArrowRight className="h-2.5 w-2.5" />
            </button>
          </span>
        )}
        <span className={baseCls} style={style}>
          <EditableText
            as="span"
            value={btn.label || 'Pulsante'}
            editable={true}
            onCommit={onCommitLabel}
          />
          {btn.symbol ? <span aria-hidden="true">{btn.symbol}</span> : null}
        </span>
      </span>
    );
  }

  if (isHashLink) {
    return (
      <button
        type="button"
        onClick={() => onNavigateHash(rawUrl.slice(1))}
        className={`${baseCls} ${fullWidth ? 'flex-1' : ''}`}
        style={style}
      >
        <span>{btn.label || 'Pulsante'}</span>
        {btn.symbol ? <span aria-hidden="true">{btn.symbol}</span> : null}
      </button>
    );
  }

  return (
    <a
      href={href}
      target={
        btn.newTab !== false && !href.startsWith('mailto:') && !href.startsWith('tel:')
          ? '_blank'
          : undefined
      }
      rel={btn.newTab !== false ? 'noopener noreferrer' : undefined}
      className={`${baseCls} ${fullWidth ? 'flex-1' : ''}`}
      style={style}
    >
      <span>{btn.label || 'Pulsante'}</span>
      {btn.symbol ? <span aria-hidden="true">{btn.symbol}</span> : null}
    </a>
  );
};

const ROW_JUSTIFY: Record<ExtendedAlignOption, string> = {
  left: 'justify-start',
  center: 'justify-center',
  right: 'justify-end',
  justify: 'justify-between',
};

export const InlineButtonsRow: React.FC<{
  buttons?: ActionButtonItem[];
  align?: ExtendedAlignOption;
  canEdit: boolean;
  onChangeButtons: (next: ActionButtonItem[]) => void;
  onNavigateHash: (hash: string) => void;
  addLabel?: string;
}> = ({
  buttons = [],
  align = 'left',
  canEdit,
  onChangeButtons,
  onNavigateHash,
  addLabel = '+ Bottone',
}) => {
  if (!canEdit && buttons.length === 0) return null;

  const handleAdd = () => {
    const uid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    onChangeButtons([
      ...buttons,
      {
        id: `btn-${uid}`,
        label: 'Scopri di più',
        url: 'https://',
        variant: 'outline',
        size: 'sm',
        symbol: '↗',
        newTab: true,
      },
    ]);
  };

  const handleMove = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= buttons.length) return;
    const copy = [...buttons];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onChangeButtons(copy);
  };

  return (
    <div
      className={`mt-3 flex flex-wrap items-center gap-2 ${ROW_JUSTIFY[align] || 'justify-start'}`}
    >
      {buttons.map((btn, idx) => (
        <ActionButtonRenderer
          key={btn.id || idx}
          btn={btn}
          canEdit={canEdit}
          fullWidth={align === 'justify'}
          canMoveLeft={idx > 0}
          canMoveRight={idx < buttons.length - 1}
          onMoveLeft={() => handleMove(idx, -1)}
          onMoveRight={() => handleMove(idx, 1)}
          onCommitLabel={(val) =>
            onChangeButtons(buttons.map((b, i) => (i === idx ? { ...b, label: val } : b)))
          }
          onNavigateHash={onNavigateHash}
        />
      ))}
      {canEdit && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleAdd();
          }}
          className="inline-flex items-center gap-1 rounded-[4px] border border-dashed border-blue-400/80 bg-blue-50/40 px-2.5 py-1 text-[11px] font-medium text-blue-600 transition-colors hover:bg-blue-50 whitespace-nowrap"
        >
          <Plus className="h-3 w-3" />
          <span>{addLabel.replace(/^\+\s*/, '')}</span>
        </button>
      )}
    </div>
  );
};
