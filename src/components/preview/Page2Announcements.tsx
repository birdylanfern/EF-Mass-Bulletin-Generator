import React from 'react';
import { BulletinData } from '../../types/bulletin';
import { SocialIcons } from '../SocialIcons';
import { FONT_GARAMOND, EditableText, EditableAnnouncementBody } from './previewShared';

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

  return (
    <div
      data-page="2"
      className={`page-sheet page-break-after-pdf w-[148mm] h-[210mm] min-h-[210mm] max-h-[210mm] bg-white text-black shadow-xl print:shadow-none flex flex-col justify-between p-5 overflow-hidden ring-1 ring-stone-400 print:ring-0 box-border ${
        previewMode === 'booklet' ? 'border-r border-dashed border-stone-300' : ''
      }`}
      style={{
        fontFamily: FONT_GARAMOND,
        fontFeatureSettings: '"liga" 1, "kern" 1, "dlig" 1',
        order: previewMode === 'booklet' ? 4 : 2,
      }}
    >
      <div className="flex-1 flex flex-col justify-between h-full">
        {/* Top Section: Priests, Socials & Announcements Title */}
        <div data-page2-top className="shrink-0">
          {/* Top Socials & Priests Header */}
          <div className="pb-2 text-center border-b border-stone-300">
            <SocialIcons email={generalInfo.email} linkTreeUrl={generalInfo.linkTreeUrl} />
            <p
              className="mt-1.5 text-[13px] font-bold text-black tracking-wide uppercase"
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
          <div className="border border-stone-900 rounded-xs mt-2 mb-1.5 overflow-hidden shadow-xs">
            <div className="bg-[#e5e5e5] text-center py-0.5 border-b border-stone-900">
              <h2
                contentEditable
                suppressContentEditableWarning
                className="text-black font-bold text-[13px] tracking-widest uppercase cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                style={{ fontFamily: FONT_GARAMOND }}
              >
                Announcements
              </h2>
            </div>
          </div>
        </div>

        {/* Announcements List - Directly editable on preview */}
        <div data-page2-announcements className="space-y-3 my-2">
          {announcements.map((item, idx) => (
            <div
              key={item.id}
              className="border border-stone-300 rounded-xs p-3 bg-stone-50/70 shadow-xs"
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
                className="font-bold text-[13.5px] text-black mb-1.5 leading-snug tracking-wide cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                style={{ fontFamily: FONT_GARAMOND }}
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
                className="text-[12.2px] leading-[1.6] text-stone-900 whitespace-pre-line font-normal cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
              />
            </div>
          ))}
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
