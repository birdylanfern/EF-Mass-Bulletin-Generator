import React, { useState, useEffect, useCallback, useRef } from 'react';
import QRCode from 'qrcode';
import { BulletinData } from '../types/bulletin';
import { FileText, BookOpen } from 'lucide-react';
import { useFloatingToolbar, FloatingToolbar } from './preview/FloatingToolbar';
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

  // Preview format: 'pages' (A5 sequential 1..4) or 'booklet' (A4 landscape spreads [4|1] and [2|3])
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
            <span>A4 Folded Booklet Spreads ([4|1] &amp; [2|3])</span>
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
                    Sheet 1: Outer Side (A4 Landscape)
                  </span>
                  <span>Fold in half along center spine • Back Cover (Page 4) &amp; Front Cover (Page 1)</span>
                </span>
                <span className="text-stone-500 dark:text-stone-400 font-mono text-[11px]">
                  [ Left: Page 4 ] | [ Right: Page 1 ]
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
                    Sheet 2: Inner Side (A4 Landscape)
                  </span>
                  <span>Reverse side of Sheet 1 (flip on short edge) • Inside Left (Page 2) &amp; Inside Right (Page 3)</span>
                </span>
                <span className="text-stone-500 dark:text-stone-400 font-mono text-[11px]">
                  [ Left: Page 2 ] | [ Right: Page 3 ]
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
