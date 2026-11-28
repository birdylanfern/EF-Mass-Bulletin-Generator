import React, { useState, useEffect, useCallback, useRef } from 'react';
import QRCode from 'qrcode';
import { BulletinData } from '../types/bulletin';
import { FileText, BookOpen } from 'lucide-react';
import {
  useFloatingToolbar,
  FloatingToolbar,
  findEditableHost,
  findEnclosingAnchor,
} from './preview/FloatingToolbar';
import { BULLETIN_COMMIT_EVENT } from './preview/previewShared';
import {
  applyBulletinLinkAttributes,
  buildAutoLinkedHtmlFromPlainText,
  matchAutoLinkTokenBeforeCursor,
  normalizeLinkUrl,
} from '../utils/hyperlink';
import { Page1Cover } from './preview/Page1Cover';
import { Page2Announcements } from './preview/Page2Announcements';
import { Page3Meditation } from './preview/Page3Meditation';
import { Page4Meditation } from './preview/Page4Meditation';

interface BulletinPreviewProps {
  bulletin: BulletinData;
  onChange?: (updated: BulletinData) => void;
  scale?: number;
  viewMode?: 'split' | 'preview' | 'form';
}

export const BulletinPreview: React.FC<BulletinPreviewProps> = ({
  bulletin,
  onChange,
  scale = 1,
  viewMode = 'split',
}) => {
  const { meditation, generalInfo } = bulletin;

  // Keep a ref to latest bulletin so debounced onInput callbacks never overwrite newer fields
  const latestBulletinRef = useRef(bulletin);
  latestBulletinRef.current = bulletin;

  const updateBulletin = useCallback(
    (updater: (prev: BulletinData) => BulletinData) => {
      onChange?.(updater(latestBulletinRef.current));
    },
    [onChange]
  );

  // Dynamic QR code generation for the LinkTree / Community URL
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>(
    `${import.meta.env.BASE_URL}assets/qr-linktree.png`
  );

  useEffect(() => {
    const targetUrl = generalInfo.linkTreeUrl || 'https://linktr.ee/efmasscommunitysingapore';
    QRCode.toDataURL(targetUrl, {
      width: 256,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    })
      .then((url) => setQrCodeDataUrl(url))
      .catch((err) => {
        console.error('Failed to generate dynamic QR code data URL:', err);
        setQrCodeDataUrl(`${import.meta.env.BASE_URL}assets/qr-linktree.png`);
      });
  }, [generalInfo.linkTreeUrl]);

  // Preview format: 'pages' (A5 sequential 1..4) or 'booklet' (A4 landscape spreads [2|1] and [3|4])
  const [previewMode, setPreviewMode] = useState<'pages' | 'booklet'>('pages');

  // Track available preview width & unscaled #bulletin-document dimensions so pages fit without horizontal scrolling
  const wrapperRef = useRef<HTMLDivElement>(null);
  const docRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [docSize, setDocSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const wrapperEl = wrapperRef.current;
    const docEl = docRef.current;
    if (!wrapperEl || !docEl) return;

    const measure = () => {
      const cw = wrapperEl.clientWidth;
      if (cw > 0) {
        setContainerWidth((prev) => (prev === cw ? prev : cw));
      }
      const width = docEl.offsetWidth;
      const height = docEl.offsetHeight;
      if (width > 0 && height > 0) {
        setDocSize((prev) =>
          prev && prev.width === width && prev.height === height ? prev : { width, height }
        );
      }
    };

    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(wrapperEl);
    observer.observe(docEl);
    return () => observer.disconnect();
  }, [previewMode, bulletin, viewMode]);

  const toolbarControls = useFloatingToolbar(viewMode);

  // Auto-link URLs, emails, and @handles on Space/Enter/Paste and handle Ctrl/Cmd+click inside editable fields
  useEffect(() => {
    const docEl = docRef.current;
    if (!docEl) return;

    const getSelectionInHost = (host: HTMLElement) => {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return null;
      const range = sel.getRangeAt(0);
      if (range.startContainer.nodeType !== Node.TEXT_NODE) return null;
      const textNode = range.startContainer as Text;
      if (!host.contains(textNode) || findEnclosingAnchor(textNode, host)) return null;
      return { sel, range, textNode, offset: range.startOffset };
    };

    const wrapTokenAsLink = (
      host: HTMLElement,
      sel: Selection,
      textNode: Text,
      start: number,
      end: number,
      href: string,
      trailingCharsAfterMatch: number
    ) => {
      const linkRange = document.createRange();
      linkRange.setStart(textNode, start);
      linkRange.setEnd(textNode, end);
      sel.removeAllRanges();
      sel.addRange(linkRange);

      document.execCommand('createLink', false, href);

      const postRange = sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
      let createdAnchor = postRange ? findEnclosingAnchor(postRange.startContainer, host) : null;
      if (!createdAnchor) {
        const anchors = Array.from(host.querySelectorAll<HTMLAnchorElement>('a[href]'));
        createdAnchor =
          anchors.find((a) => {
            if (a.getAttribute('href') !== href) return false;
            if (!postRange) return false;
            try {
              return postRange.intersectsNode(a);
            } catch {
              return false;
            }
          }) || null;
      }

      if (createdAnchor) {
        applyBulletinLinkAttributes(createdAnchor, href);
        const caretRange = document.createRange();
        const nextSibling = createdAnchor.nextSibling;
        if (nextSibling && nextSibling.nodeType === Node.TEXT_NODE) {
          const nextText = nextSibling as Text;
          const targetOffset = Math.min(trailingCharsAfterMatch, nextText.data.length);
          caretRange.setStart(nextText, targetOffset);
        } else {
          caretRange.setStartAfter(createdAnchor);
        }
        caretRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(caretRange);
      }
    };

    const handleInputCapture = (e: Event) => {
      const inputEvent = e as InputEvent;
      if (inputEvent.isComposing) return;
      if (inputEvent.inputType && inputEvent.inputType !== 'insertText') return;

      const host = findEditableHost(e.target as Node | null, docEl);
      if (!host) return;

      const ctx = getSelectionInHost(host);
      if (!ctx) return;
      const { sel, textNode, offset } = ctx;
      if (offset < 2) return;

      const lastChar = textNode.data[offset - 1];
      if (lastChar !== ' ' && lastChar !== '\u00A0') return;

      const match = matchAutoLinkTokenBeforeCursor(textNode.data, offset - 1);
      if (!match) return;

      wrapTokenAsLink(
        host,
        sel,
        textNode,
        match.start,
        match.end,
        match.href,
        offset - match.end
      );
    };

    const handleKeyDownCapture = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      const host = findEditableHost(e.target as Node | null, docEl);
      if (!host) return;

      const ctx = getSelectionInHost(host);
      if (!ctx) return;
      const { sel, textNode, offset } = ctx;

      const match = matchAutoLinkTokenBeforeCursor(textNode.data, offset);
      if (!match) return;

      wrapTokenAsLink(
        host,
        sel,
        textNode,
        match.start,
        match.end,
        match.href,
        offset - match.end
      );
    };

    const handlePasteCapture = (e: ClipboardEvent) => {
      const host = findEditableHost(e.target as Node | null, docEl);
      if (!host) return;

      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && findEnclosingAnchor(sel.getRangeAt(0).startContainer, host)) {
        return;
      }

      const plain = e.clipboardData?.getData('text/plain');
      if (!plain) return;

      const { html, hasLinks } = buildAutoLinkedHtmlFromPlainText(plain);
      if (!hasLinks) return;

      e.preventDefault();
      document.execCommand('insertHTML', false, html);

      host.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((anchor) => {
        const normalized = normalizeLinkUrl(anchor.getAttribute('href') || '');
        if (normalized) {
          applyBulletinLinkAttributes(anchor, normalized);
        }
      });

      host.dispatchEvent(new CustomEvent(BULLETIN_COMMIT_EVENT));
    };

    const handleClick = (e: MouseEvent) => {
      const targetEl =
        e.target instanceof Element ? e.target : (e.target as Node | null)?.parentElement;
      if (!targetEl) return;

      const anchor = targetEl.closest<HTMLAnchorElement>('a[href]');
      if (!anchor || !docEl.contains(anchor)) return;

      const host = findEditableHost(targetEl, docEl);
      if (!host) return;

      // Inside editable text, plain clicks place the caret; only Ctrl/Cmd+click opens the link
      e.preventDefault();
      if (!(e.ctrlKey || e.metaKey)) {
        return;
      }

      e.stopPropagation();
      const safeHref = normalizeLinkUrl(anchor.getAttribute('href') || '');
      if (!safeHref) return;

      const tempLink = document.createElement('a');
      tempLink.href = safeHref;
      tempLink.target = '_blank';
      tempLink.rel = 'noopener noreferrer';
      document.body.appendChild(tempLink);
      tempLink.click();
      document.body.removeChild(tempLink);
    };

    docEl.addEventListener('input', handleInputCapture, true);
    docEl.addEventListener('keydown', handleKeyDownCapture, true);
    docEl.addEventListener('paste', handlePasteCapture, true);
    docEl.addEventListener('click', handleClick);

    return () => {
      docEl.removeEventListener('input', handleInputCapture, true);
      docEl.removeEventListener('keydown', handleKeyDownCapture, true);
      docEl.removeEventListener('paste', handlePasteCapture, true);
      docEl.removeEventListener('click', handleClick);
    };
  }, []);

  const maxFitScale =
    containerWidth > 0 && docSize && docSize.width > 0
      ? Math.max(0.2, (containerWidth - 8) / docSize.width)
      : scale;
  const effectiveScale = Math.min(scale, maxFitScale);
  const isFitClamped = effectiveScale < scale - 0.01;

  const scaledSizerStyle: React.CSSProperties | undefined =
    docSize
      ? {
          width: `${Math.floor(docSize.width * effectiveScale)}px`,
          height: `${Math.ceil(docSize.height * effectiveScale)}px`,
        }
      : undefined;

  return (
    <div className="flex flex-col items-center w-full relative">
      <FloatingToolbar controls={toolbarControls} viewMode={viewMode} />

      {/* View Format Selector Bar */}
      <div className="no-print w-full max-w-4xl mb-4 flex flex-wrap items-center justify-between gap-3 bg-stone-200/80 dark:bg-stone-800/90 border border-transparent dark:border-stone-700/80 p-2 rounded-xl text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-stone-700 dark:text-stone-300 px-1">
            Preview Layout:
          </span>
          <button
            type="button"
            onClick={() => setPreviewMode('pages')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
              previewMode === 'pages'
                ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-amber-300 shadow-xs font-semibold'
                : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100/50 dark:hover:bg-stone-700/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            <span>A5 E-bulletin Pages (1, 2, 3, 4)</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('booklet')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
              previewMode === 'booklet'
                ? 'bg-white dark:bg-stone-900 text-amber-900 dark:text-amber-300 shadow-xs font-semibold'
                : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100/50 dark:hover:bg-stone-700/60'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            <span>A4 Folded Booklet Spreads ([2|1] &amp; [3|4])</span>
          </button>
        </div>
        <div className="text-stone-500 dark:text-stone-400 font-mono text-[11px] hidden sm:flex items-center gap-2">
          <span>
            {previewMode === 'pages' ? 'A5 Portrait (148 × 210 mm)' : 'A4 Landscape (297 × 210 mm)'}
          </span>
          {isFitClamped && (
            <span className="text-amber-700 dark:text-amber-400">
              • Fit {Math.round(effectiveScale * 100)}%
            </span>
          )}
        </div>
      </div>

      {/* Zero-horizontal-scroll wrapper: scales cleanly to pane width while preserving exact unscaled A5 DOM for PDF export */}
      <div ref={wrapperRef} className="w-full overflow-x-hidden flex justify-center print:block print:overflow-visible">
        <div className="shrink-0 print:w-auto print:h-auto" style={scaledSizerStyle}>
          <div
            ref={docRef}
            id="bulletin-document"
            className={
              previewMode === 'booklet'
                ? 'grid grid-cols-1 md:grid-cols-2 gap-x-0 gap-y-10 items-center justify-center py-4 print:p-0 print:gap-0 print:m-0 select-text w-max max-w-[297mm] text-black'
                : 'flex flex-col items-center gap-8 py-4 print:p-0 print:gap-0 print:m-0 select-text w-max text-black'
            }
            style={{
              transform: effectiveScale !== 1 ? `scale(${effectiveScale})` : undefined,
              transformOrigin: 'top left',
            }}
          >
            {/* Sheet 1 Header (Visible in Booklet Mode) */}
            {previewMode === 'booklet' && (
              <div
                style={{ order: 0 }}
                className="col-span-full no-print w-full flex flex-wrap items-center justify-between gap-1 pb-1.5 px-3 text-xs border-b border-stone-300 dark:border-stone-700 font-medium text-stone-700 dark:text-stone-300"
              >
                <span className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-stone-800 text-amber-300 font-bold text-[10.5px]">
                    Sheet 1: Side 1 (A4 Landscape)
                  </span>
                  <span>Center-folded spread • Page 2 &amp; Page 1</span>
                </span>
                <span className="text-stone-500 dark:text-stone-400 font-mono text-[11px]">
                  [ Left: Page 2 ] | [ Right: Page 1 ]
                </span>
              </div>
            )}

            <Page1Cover
              bulletin={bulletin}
              updateBulletin={updateBulletin}
              previewMode={previewMode}
            />

            {/* Sheet 2 Header (Visible in Booklet Mode) */}
            {previewMode === 'booklet' && (
              <div
                style={{ order: 3 }}
                className="col-span-full no-print w-full flex flex-wrap items-center justify-between gap-1 pb-1.5 px-3 text-xs border-b border-stone-300 dark:border-stone-700 font-medium text-stone-700 dark:text-stone-300 mt-2"
              >
                <span className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-stone-800 text-amber-300 font-bold text-[10.5px]">
                    Sheet 2: Side 2 (A4 Landscape)
                  </span>
                  <span>Reverse side of Sheet 1 • Page 3 &amp; Page 4</span>
                </span>
                <span className="text-stone-500 dark:text-stone-400 font-mono text-[11px]">
                  [ Left: Page 3 ] | [ Right: Page 4 ]
                </span>
              </div>
            )}

            <Page2Announcements
              bulletin={bulletin}
              updateBulletin={updateBulletin}
              previewMode={previewMode}
              qrCodeDataUrl={qrCodeDataUrl}
            />

            <Page3Meditation
              meditation={meditation}
              updateBulletin={updateBulletin}
              previewMode={previewMode}
            />

            <Page4Meditation
              meditation={meditation}
              updateBulletin={updateBulletin}
              previewMode={previewMode}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
