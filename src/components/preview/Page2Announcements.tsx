import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { BulletinData } from '../../types/bulletin';
import { SocialIcons } from '../SocialIcons';
import { FONT_GARAMOND, EditableText, EditableAnnouncementBody } from './previewShared';

const ANNOUNCEMENT_MIN_FONT_PX = 11.0;
const ANNOUNCEMENT_MAX_FONT_PX = 16.0;
const ANNOUNCEMENT_FONT_STEP_PX = 0.1;
const ANNOUNCEMENT_FIT_SAFETY_MARGIN_PX = 3;

const getAnnouncementLineHeight = (sizePx: number): number =>
  sizePx < 12.2 ? 1.4 : sizePx < 13.8 ? 1.45 : 1.5;

const applyAnnouncementCssVars = (contentEl: HTMLElement, sizePx: number) => {
  const lineHeight = getAnnouncementLineHeight(sizePx);
  const titlePx = Math.min(17.5, +(sizePx * 1.12).toFixed(1));
  const isCompact = sizePx < 12.2;
  contentEl.style.setProperty('--ann-fs', `${sizePx.toFixed(1)}px`);
  contentEl.style.setProperty('--ann-title-fs', `${titlePx.toFixed(1)}px`);
  contentEl.style.setProperty('--ann-lh', String(lineHeight));
  contentEl.classList.toggle('space-y-1.5', isCompact);
  contentEl.classList.toggle('space-y-2.5', !isCompact);
};

interface Page2AnnouncementsProps {
  bulletin: BulletinData;
  updateBulletin: (updater: (prev: BulletinData) => BulletinData) => void;
  previewMode: 'pages' | 'booklet';
  qrCodeDataUrl: string;
}

export const Page2Announcements: React.FC<Page2AnnouncementsProps> = ({
  bulletin,
  updateBulletin,
  previewMode,
  qrCodeDataUrl,
}) => {
  const { announcements, generalInfo } = bulletin;
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [fontSize, setFontSize] = useState<number>(14.2);
  const fontSizeRef = useRef<number>(14.2);

  const fitAnnouncements = useCallback(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content) return;

    const targetHeight = container.clientHeight - ANNOUNCEMENT_FIT_SAFETY_MARGIN_PX;
    if (targetHeight <= 0) return;

    const minSteps = Math.round(ANNOUNCEMENT_MIN_FONT_PX / ANNOUNCEMENT_FONT_STEP_PX);
    const maxSteps = Math.round(ANNOUNCEMENT_MAX_FONT_PX / ANNOUNCEMENT_FONT_STEP_PX);

    let low = minSteps;
    let high = maxSteps;
    let bestSteps = minSteps;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const candidatePx = +(mid * ANNOUNCEMENT_FONT_STEP_PX).toFixed(1);
      applyAnnouncementCssVars(content, candidatePx);
      if (content.scrollHeight <= targetHeight) {
        bestSteps = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    const bestPx = +(bestSteps * ANNOUNCEMENT_FONT_STEP_PX).toFixed(1);
    applyAnnouncementCssVars(content, bestPx);
    if (bestPx !== fontSizeRef.current) {
      fontSizeRef.current = bestPx;
      setFontSize(bestPx);
    }
  }, []);

  useLayoutEffect(() => {
    fitAnnouncements();
  }, [announcements, fitAnnouncements]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let observer: ResizeObserver | null = null;

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        if (!cancelled) {
          fitAnnouncements();
        }
      });
      observer.observe(container);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) {
            fitAnnouncements();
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
  }, [fitAnnouncements]);

  const lineHeight = getAnnouncementLineHeight(fontSize);
  const titleSize = Math.min(17.5, +(fontSize * 1.12).toFixed(1));
  const isCompact = fontSize < 12.2;

  return (
    <div
      data-page="2"
      className={`page-sheet page-break-after-pdf w-[148mm] h-[210mm] min-h-[210mm] max-h-[210mm] bg-white text-black shadow-xl print:shadow-none flex flex-col justify-between p-5 overflow-hidden ring-1 ring-stone-400 print:ring-0 box-border ${
        previewMode === 'booklet' ? 'border-r border-dashed border-stone-300' : ''
      }`}
      style={{
        fontFamily: FONT_GARAMOND,
        fontFeatureSettings: '"liga" 1, "kern" 1, "dlig" 1',
        order: previewMode === 'booklet' ? 1 : 2,
      }}
    >
      <div className="flex-1 min-h-0 flex flex-col justify-between h-full">
        {/* Top Section: Priests, Socials & Announcements Title */}
        <div data-page2-top className="shrink-0">
          {/* Top Socials & Priests Header */}
          <div className="pb-2 text-center border-b border-stone-300">
            <SocialIcons email={generalInfo.email} linkTreeUrl={generalInfo.linkTreeUrl} />
            <p
              className="mt-1.5 text-[13.5px] font-bold text-black tracking-wide uppercase"
              style={{ fontFamily: FONT_GARAMOND }}
            >
              Our Priests:{' '}
              <EditableText
                as="span"
                value={generalInfo.priests}
                onCommit={(val) =>
                  updateBulletin((prev) => ({
                    ...prev,
                    generalInfo: { ...prev.generalInfo, priests: val.trim() },
                  }))
                }
                className="font-normal normal-case cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
              />
            </p>
          </div>

          {/* Announcements Banner */}
          <div className="border border-stone-900 rounded-xs mt-2 mb-2 overflow-hidden shadow-xs">
            <div className="bg-[#e5e5e5] text-center py-0.5 border-b border-stone-900">
              <h2
                contentEditable
                suppressContentEditableWarning
                className="text-black font-bold text-[14px] tracking-widest uppercase cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                style={{ fontFamily: FONT_GARAMOND }}
              >
                Announcements
              </h2>
            </div>
          </div>
        </div>

        {/* Announcements List - Auto-scales to largest readable font size within Page 2 */}
        <div
          ref={containerRef}
          className="flex-1 min-h-0 overflow-hidden flex flex-col justify-start"
        >
          <div
            ref={contentRef}
            data-page2-announcements
            onInput={fitAnnouncements}
            className={isCompact ? 'space-y-1.5' : 'space-y-2.5'}
            style={
              {
                '--ann-fs': `${fontSize.toFixed(1)}px`,
                '--ann-title-fs': `${titleSize.toFixed(1)}px`,
                '--ann-lh': String(lineHeight),
              } as React.CSSProperties
            }
          >
            {announcements.map((item, idx) => (
              <div
                key={item.id}
                className={`border border-stone-300 rounded-xs bg-stone-50/70 shadow-xs ${
                  isCompact ? 'px-2.5 py-1.5' : 'px-3 py-2'
                }`}
              >
                <EditableText
                  as="h3"
                  value={`❖ ${item.title}`}
                  onCommit={(val) => {
                    const cleaned = val.trim().replace(/^[❖\s]+/, '').trim();
                    updateBulletin((prev) => {
                      const next = [...prev.announcements];
                      next[idx] = { ...next[idx], title: cleaned };
                      return { ...prev, announcements: next };
                    });
                  }}
                  className="font-bold text-black mb-1 leading-snug tracking-wide cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                  style={{
                    fontFamily: FONT_GARAMOND,
                    fontSize: 'var(--ann-title-fs)',
                  }}
                />
                <EditableAnnouncementBody
                  value={item.content}
                  onCommit={(val) =>
                    updateBulletin((prev) => {
                      const next = [...prev.announcements];
                      next[idx] = { ...next[idx], content: val };
                      return { ...prev, announcements: next };
                    })
                  }
                  className="text-stone-900 whitespace-pre-line font-normal cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                  style={{
                    fontSize: 'var(--ann-fs)',
                    lineHeight: 'var(--ann-lh)',
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Bottom QR Code and Intention Note (Anchored cleanly at bottom) */}
        <div data-page2-bottom className="shrink-0 pt-2.5 border-t-2 border-stone-900 mt-auto">
          <div className="grid grid-cols-3 items-center text-center gap-2 mb-1.5">
            <div className="text-right pr-2">
              <a
                href={generalInfo.linkTreeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block hover:opacity-80 transition-opacity"
                title="Open LinkTree"
              >
                <p
                  contentEditable
                  suppressContentEditableWarning
                  className="font-bold text-[11.5px] text-black leading-snug uppercase tracking-wider cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                  style={{ fontFamily: FONT_GARAMOND }}
                >
                  Scan our LinkTree<br />QR Code
                </p>
                <p
                  contentEditable
                  suppressContentEditableWarning
                  className="text-[10px] text-stone-600 mt-0.5 italic cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                >
                  Propers, Hymns & Guides
                </p>
              </a>
            </div>

            <div className="flex justify-center">
              <a
                href={generalInfo.linkTreeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block hover:opacity-90 transition-opacity"
                title="Open LinkTree"
              >
                <img
                  src={qrCodeDataUrl}
                  crossOrigin="anonymous"
                  alt="LinkTree QR Code"
                  className="w-16 h-16 object-contain border-2 border-stone-900 p-0.5 rounded-xs bg-white shadow-xs"
                />
              </a>
            </div>

            <div className="text-left pl-2">
              <a
                href="https://t.me/singaporeefcommunity"
                target="_blank"
                rel="noopener noreferrer"
                className="block hover:opacity-80 transition-opacity"
                title="Open Telegram Channel"
              >
                <p
                  contentEditable
                  suppressContentEditableWarning
                  className="font-bold text-[11.5px] text-black leading-snug uppercase tracking-wider cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                  style={{ fontFamily: FONT_GARAMOND }}
                >
                  WhatsApp &<br />Telegram Channels
                </p>
                <p
                  contentEditable
                  suppressContentEditableWarning
                  className="text-[10px] text-stone-600 mt-0.5 italic cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                >
                  Weekly updates & news
                </p>
              </a>
            </div>
          </div>

          {/* Mass Intention Footer */}
          <div className="text-center pt-1 border-t border-stone-300">
            <EditableText
              as="p"
              value={generalInfo.footerNotice}
              onCommit={(val) =>
                updateBulletin((prev) => ({
                  ...prev,
                  generalInfo: { ...prev.generalInfo, footerNotice: val.trim() },
                }))
              }
              className="font-bold text-[12px] text-black tracking-tight cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
