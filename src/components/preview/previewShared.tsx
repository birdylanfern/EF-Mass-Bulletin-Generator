import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';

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

// Formats meditation paragraphs cleanly in line with the text, reading --med-fs / --med-lh CSS variables
const renderMeditationParagraphs = (
  text: string,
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
              fontSize: 'max(10px, calc(var(--med-fs) * 0.88))',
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
            fontSize: 'var(--med-fs)',
            lineHeight: 'var(--med-lh)',
          }}
        />
      </div>
    );
  });
};

export const MEDITATION_MIN_FONT_PX = 8.0;
export const MEDITATION_MAX_FONT_PX = 16.0;
export const MEDITATION_FONT_STEP_PX = 0.1;
export const MEDITATION_FIT_SAFETY_MARGIN_PX = 3;

const getMeditationLineHeight = (sizePx: number): number =>
  sizePx < 11.2 ? 1.5 : sizePx < 12.6 ? 1.58 : 1.66;

const applyMeditationCssVars = (contentEl: HTMLElement, sizePx: number) => {
  const lineHeight = getMeditationLineHeight(sizePx);
  const isCompactGap = sizePx < 11.5;
  contentEl.style.setProperty('--med-fs', `${sizePx.toFixed(1)}px`);
  contentEl.style.setProperty('--med-lh', String(lineHeight));
  contentEl.classList.toggle('space-y-1.5', isCompactGap);
  contentEl.classList.toggle('space-y-2.5', !isCompactGap);
};

// AutoFitMeditation: Binary-search largest font size (8px–16px, 0.1px steps) that fits inside the A5 page
export interface AutoFitMeditationProps {
  text: string;
  onChangeText?: (updated: string) => void;
}

export const AutoFitMeditation: React.FC<AutoFitMeditationProps> = ({ text, onChangeText }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [fontSize, setFontSize] = useState<number>(MEDITATION_MAX_FONT_PX);
  const fontSizeRef = useRef<number>(MEDITATION_MAX_FONT_PX);

  const fitMeditation = useCallback(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content) return;

    const targetHeight = container.clientHeight - MEDITATION_FIT_SAFETY_MARGIN_PX;
    if (targetHeight <= 0) return;

    const minSteps = Math.round(MEDITATION_MIN_FONT_PX / MEDITATION_FONT_STEP_PX);
    const maxSteps = Math.round(MEDITATION_MAX_FONT_PX / MEDITATION_FONT_STEP_PX);

    let low = minSteps;
    let high = maxSteps;
    let bestSteps = minSteps;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const candidatePx = +(mid * MEDITATION_FONT_STEP_PX).toFixed(1);
      applyMeditationCssVars(content, candidatePx);
      if (content.scrollHeight <= targetHeight) {
        bestSteps = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    const bestPx = +(bestSteps * MEDITATION_FONT_STEP_PX).toFixed(1);
    applyMeditationCssVars(content, bestPx);
    if (bestPx !== fontSizeRef.current) {
      fontSizeRef.current = bestPx;
      setFontSize(bestPx);
    }
  }, []);

  // Re-fit synchronously whenever meditation text changes
  useLayoutEffect(() => {
    fitMeditation();
  }, [text, fitMeditation]);

  // Re-fit on font load and container resize
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let observer: ResizeObserver | null = null;

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        if (!cancelled) {
          fitMeditation();
        }
      });
      observer.observe(container);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) {
            fitMeditation();
          }
        })
        .catch(() => {
          // Ignore font readiness rejections
        });
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [fitMeditation]);

  const lineHeight = getMeditationLineHeight(fontSize);
  const spacingClass = fontSize < 11.5 ? 'space-y-1.5' : 'space-y-2.5';

  return (
    <div
      ref={containerRef}
      className="flex-1 w-full min-h-0 overflow-hidden flex flex-col justify-start"
    >
      <div
        ref={contentRef}
        onInput={fitMeditation}
        className={spacingClass}
        style={
          {
            '--med-fs': `${fontSize.toFixed(1)}px`,
            '--med-lh': String(lineHeight),
            fontSize: 'var(--med-fs)',
            lineHeight: 'var(--med-lh)',
          } as React.CSSProperties
        }
      >
        {renderMeditationParagraphs(text, onChangeText)}
      </div>
    </div>
  );
};
