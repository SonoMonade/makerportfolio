import React, { useEffect, useRef } from 'react';

interface EditableTextProps {
  value: string;
  editable: boolean;
  onCommit: (nextValue: string) => void;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span' | 'div' | 'figcaption';
  className?: string;
  style?: React.CSSProperties;
  placeholder?: string;
  multiline?: boolean;
}

export const EditableText: React.FC<EditableTextProps> = ({
  value,
  editable,
  onCommit,
  as = 'span',
  className = '',
  style,
  placeholder = '',
  multiline = false,
}) => {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.activeElement !== el && el.innerText !== value) {
      el.innerText = value || '';
    }
  }, [value]);

  const handleBlur = () => {
    const el = ref.current;
    if (!el || !editable) return;
    const next = el.innerText.trim();
    if (next !== value) {
      onCommit(next);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!editable || multiline) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      ref.current?.blur();
    }
  };

  const Tag = as as React.ElementType;

  return (
    <Tag
      ref={ref}
      contentEditable={editable ? 'true' : undefined}
      suppressContentEditableWarning
      onBlur={editable ? handleBlur : undefined}
      onKeyDown={editable ? handleKeyDown : undefined}
      data-placeholder={placeholder}
      className={`${className} ${editable ? 'editor-editable' : ''}`.trim()}
      style={style}
    >
      {value}
    </Tag>
  );
};
