import React, { useEffect, useRef } from 'react';

interface EditableTextProps {
  value: string;
  editable: boolean;
  onCommit: (nextValue: string) => void;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div';
  className?: string;
  style?: React.CSSProperties;
  placeholder?: string;
}

export const EditableText: React.FC<EditableTextProps> = ({
  value,
  editable,
  onCommit,
  as = 'span',
  className = '',
  style,
  placeholder = '',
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

  const Tag = as as React.ElementType;

  return (
    <Tag
      ref={ref}
      contentEditable={editable ? 'true' : undefined}
      suppressContentEditableWarning
      onBlur={editable ? handleBlur : undefined}
      data-placeholder={placeholder}
      className={`${className} ${editable ? 'editor-editable' : ''}`.trim()}
      style={style}
    >
      {value}
    </Tag>
  );
};
