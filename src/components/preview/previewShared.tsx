import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';

// Consistent EB Garamond base typography
export const FONT_GARAMOND = "'EB Garamond', Georgia, serif";

// Formats text with styled Telegram handles (@username), email addresses, and web links
export const formatTextWithHandles = (text: string) => {
  const parts = text.split(
    /(https?:\/\/[^\s,;()]+|www\.[^\s,;()]+|@[a-zA-Z0-9_]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g
  );

  return parts.map((part, index) => {
    if (part.startsWith('http://') || part.startsWith('https://')) {
      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-black underline decoration-stone-500 hover:text-stone-700 inline-block mx-0.5"
        >
          {part}
        </a>
      );
    }
    if (part.startsWith('www.')) {
      return (
        <a
          key={index}
          href={`https://${part}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-black underline decoration-stone-500 hover:text-stone-700 inline-block mx-0.5"
        >
          {part}
        </a>
      );
    }
    if (part.startsWith('@')) {
      const username = part.slice(1);
      return (
        <a
          key={index}
          href={`https://t.me/${username}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-black underline decoration-stone-500 hover:text-stone-700 inline-block mx-0.5"
        >
          {part}
        </a>
      );
    }
    if (part.includes('@') && part.includes('.') && !part.includes(' ')) {
      return (
        <a
          key={index}
          href={`mailto:${part}`}
          className="font-bold text-black underline decoration-stone-500 hover:text-stone-700 inline-block mx-0.5"
        >
          {part}
        </a>
      );
    }
    return <span key={index}>{part}</span>;
  });
};

export interface EditableTextProps {
  as?: 'p' | 'span' | 'div' | 'h1' | 'h2' | 'h3';
  value: string;
  onCommit?: (newText: string) => void;
  className?: string;
  style?: React.CSSProperties;
}

export const EditableText: React.FC<EditableTextProps> = ({
  as: Tag = 'span',
  value,
  onCommit,
  className,
  style,
}) => {
  const ref = useRef<HTMLElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const latestOnCommitRef = useRef(onCommit);
  latestOnCommitRef.current = onCommit;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.activeElement !== el) {
      const currentText = el.innerText ?? el.textContent ?? '';
      if (currentText !== value) {
        el.innerText = value;
      }
    }
  }, [value]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const readText = (el: HTMLElement) => (el.innerText ?? el.textContent ?? '').replace(/\r/g, '');

  const handleInput = (e: React.FormEvent<HTMLElement>) => {
    if (!latestOnCommitRef.current) return;
    const text = readText(e.currentTarget);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      latestOnCommitRef.current?.(text);
    }, 150);
  };

  const handleBlur = (e: React.FocusEvent<HTMLElement>) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const text = readText(e.currentTarget);
    if (text !== value) {
      latestOnCommitRef.current?.(text);
    }
  };

  return (
    <Tag
      ref={ref as React.RefObject<never>}
      contentEditable
      suppressContentEditableWarning
      onInput={handleInput}
      onBlur={handleBlur}
      className={className}
      style={style}
    />
  );
};

export interface EditableAnnouncementBodyProps {
  value: string;
  onCommit?: (newContent: string) => void;
  className?: string;
}

export const EditableAnnouncementBody: React.FC<EditableAnnouncementBodyProps> = ({
  value,
  onCommit,
  className,
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const isFocusedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const latestOnCommitRef = useRef(onCommit);
  latestOnCommitRef.current = onCommit;

  useEffect(() => {
    if (!isFocusedRef.current && value !== displayValue) {
      setDisplayValue(value);
    }
  }, [value, displayValue]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const readText = (el: HTMLElement) =>
    (el.innerText ?? el.textContent ?? '').replace(/\r/g, '').trimEnd();

  return (
    <div
      contentEditable
      suppressContentEditableWarning
      onFocus={() => {
        isFocusedRef.current = true;
      }}
      onInput={(e) => {
        const text = readText(e.currentTarget);
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
        }
        timerRef.current = window.setTimeout(() => {
          latestOnCommitRef.current?.(text);
        }, 150);
      }}
      onBlur={(e) => {
        isFocusedRef.current = false;
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        const text = readText(e.currentTarget);
        setDisplayValue(text);
        if (text !== value) {
          latestOnCommitRef.current?.(text);
        }
      }}
      className={className}
    >
      {formatTextWithHandles(displayValue)}
    </div>
  );
};

// Formats meditation paragraphs cleanly in line with the text
const renderMeditationParagraphs = (
  text: string,
  fontSize: number,
  lineHeight: number,
  onChangeText?: (updated: string) => void
) => {
  const paragraphs = text.split('\n\n').filter((p) => p.trim().length > 0);

  return paragraphs.map((rawParagraph, idx) => {
    let p = rawParagraph.trim();
    let pointHeader: string | null = null;
    let prefix = '';

    if (idx === 0) {
      const match = p.match(/^([0-9]+)\.\s*(.*)/s);
      if (match) {
        const num = match[1];
        const roman = num === '1' ? 'I' : num === '2' ? 'II' : num;
        pointHeader = `Point ${roman}`;
        prefix = `${num}. `;
        p = match[2];
      }
    }

    return (
      <div key={idx} className="space-y-1">
        {pointHeader && (
          <div
            contentEditable
            suppressContentEditableWarning
            className="text-center font-bold tracking-[0.22em] uppercase text-stone-900 py-0.5 border-y border-stone-400 mb-1 cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
            style={{
              fontFamily: FONT_GARAMOND,
              fontSize: `${Math.max(10, +(fontSize * 0.88).toFixed(1))}px`,
            }}
          >
            ☩ {pointHeader} ☩
          </div>
        )}
        <EditableText
          as="p"
          value={p}
          onCommit={
            onChangeText
              ? (editedParagraph) => {
                  const next = [...paragraphs];
                  next[idx] = `${prefix}${editedParagraph.trim()}`;
                  onChangeText(next.join('\n\n'));
                }
              : undefined
          }
          className="indent-6 text-justify text-black cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
          style={{
            fontFamily: FONT_GARAMOND,
            fontSize: `${fontSize}px`,
            lineHeight,
          }}
        />
      </div>
    );
  });
};

// AutoFitMeditation: Failsafe component to guarantee text never overruns the A5 page
export interface AutoFitMeditationProps {
  text: string;
  onChangeText?: (updated: string) => void;
}

export const AutoFitMeditation: React.FC<AutoFitMeditationProps> = ({ text, onChangeText }) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);

  // Compute a smart baseline font size from word count
  const getInitialFontSize = (content: string) => {
    const words = content.split(/\s+/).filter(Boolean).length;
    if (words > 750) return 10.0;
    if (words > 600) return 11.0;
    if (words > 480) return 12.0;
    if (words > 380) return 12.8;
    if (words > 280) return 13.5;
    return 14.0;
  };

  const [fontSize, setFontSize] = React.useState<number>(() => getInitialFontSize(text));

  // Reset to computed baseline when text changes
  React.useEffect(() => {
    setFontSize(getInitialFontSize(text));
  }, [text]);

  // Failsafe auto-shrink effect:
  // If content scrollHeight exceeds container clientHeight, decrease font size step-by-step
  React.useLayoutEffect(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content) return;

    const isOverflowing = content.scrollHeight > container.clientHeight + 1;
    if (isOverflowing && fontSize > 8.0) {
      const overshoot = content.scrollHeight - container.clientHeight;
      const step = overshoot > 50 ? 0.8 : overshoot > 20 ? 0.4 : 0.2;
      const nextSize = Math.max(8.0, +(fontSize - step).toFixed(2));
      if (nextSize < fontSize) {
        setFontSize(nextSize);
      }
    }
  }, [fontSize, text]);

  const lineHeight = fontSize < 11.2 ? 1.5 : fontSize < 12.6 ? 1.58 : 1.66;
  const spacingClass = fontSize < 11.5 ? 'space-y-1.5' : 'space-y-2.5';

  return (
    <div
      ref={containerRef}
      className="flex-1 w-full min-h-0 overflow-hidden flex flex-col justify-start"
    >
      <div
        ref={contentRef}
        className={spacingClass}
        style={{ fontSize: `${fontSize}px`, lineHeight }}
      >
        {renderMeditationParagraphs(text, fontSize, lineHeight, onChangeText)}
      </div>
    </div>
  );
};
