import React, { useState, useEffect } from 'react';
import { BulletinData, AnnouncementItem } from '../../types/bulletin';
import { generateBulletinForSunday } from '../../utils/liturgicalCalendar';
import { measurePage2AnnouncementsFit, Page2FitStatus } from '../../utils/page2Fit';
import { Plus, Trash2, RotateCcw } from 'lucide-react';

interface AnnouncementsTabProps {
  bulletin: BulletinData;
  onChange: (updated: BulletinData) => void;
}

export const AnnouncementsTab: React.FC<AnnouncementsTabProps> = ({ bulletin, onChange }) => {
  const [page2Fit, setPage2Fit] = useState<Page2FitStatus>(() =>
    measurePage2AnnouncementsFit(bulletin)
  );

  useEffect(() => {
    const updateFit = () => {
      setPage2Fit(measurePage2AnnouncementsFit(bulletin));
    };

    const raf = window.requestAnimationFrame(updateFit);

    const page2 = document.querySelector<HTMLElement>('#bulletin-document [data-page="2"]');
    const list = page2?.querySelector<HTMLElement>('[data-page2-announcements]');

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && page2) {
      resizeObserver = new ResizeObserver(updateFit);
      resizeObserver.observe(page2);
      if (list) resizeObserver.observe(list);
    }

    let mutationObserver: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined' && page2) {
      mutationObserver = new MutationObserver(updateFit);
      mutationObserver.observe(page2, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['style', 'class'],
      });
    }

    document.fonts?.ready.then(updateFit).catch(() => {});

    return () => {
      window.cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [bulletin]);

  const handleAnnouncementUpdate = (index: number, field: 'title' | 'content', value: string) => {
    const updated = [...bulletin.announcements];
    updated[index] = { ...updated[index], [field]: value };
    onChange({ ...bulletin, announcements: updated });
  };

  const handleAddAnnouncement = () => {
    const newItem: AnnouncementItem = {
      id: `announcement-${Date.now()}`,
      title: 'New Parish Notice',
      content: 'Enter details of the event or announcement here...',
      isCustom: true,
    };
    onChange({ ...bulletin, announcements: [...bulletin.announcements, newItem] });
  };

  const handleDeleteAnnouncement = (index: number) => {
    const updated = bulletin.announcements.filter((_, i) => i !== index);
    onChange({ ...bulletin, announcements: updated });
  };

  const handleResetAnnouncements = () => {
    const fresh = generateBulletinForSunday(new Date(bulletin.generationDate));
    onChange({ ...bulletin, announcements: fresh.announcements });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200 dark:border-stone-700">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif font-bold text-base text-stone-900 dark:text-stone-100">
              Page 2 Announcements
            </h3>
            {page2Fit.status === 'overflow' ? (
              <span className="text-[10.5px] px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-medium">
                ⚠️ Too long by about {page2Fit.overflowPercent}%
              </span>
            ) : (
              <span className="text-[10.5px] px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 font-medium">
                ✓ Fits ({bulletin.announcements.length} items)
              </span>
            )}
          </div>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            You can edit the usual announcements or replace with custom notices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetAnnouncements}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-600 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs text-stone-700 dark:text-stone-200 font-medium transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Standard</span>
          </button>

          <button
            type="button"
            onClick={handleAddAnnouncement}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-800 hover:bg-amber-900 dark:bg-amber-700 dark:hover:bg-amber-600 text-white text-xs font-medium transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Announcement</span>
          </button>
        </div>
      </div>

      {/* Announcement Items List */}
      <div className="space-y-4">
        {bulletin.announcements.map((item, idx) => (
          <div
            key={item.id}
            className="p-4 bg-stone-50 dark:bg-stone-800/60 rounded-lg border border-stone-200 dark:border-stone-700 relative group transition-all"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-amber-900 dark:text-amber-300 uppercase tracking-wide">
                Announcement #{idx + 1}
              </span>
              {bulletin.announcements.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteAnnouncement(idx)}
                  className="text-stone-400 hover:text-red-600 dark:hover:text-red-400 transition-colors p-1"
                  title="Delete announcement"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                  Headline / Title
                </label>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => handleAnnouncementUpdate(idx, 'title', e.target.value)}
                  className="w-full px-3 py-1.5 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-sm font-semibold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                  Body Content (supports @telegram handles and email addresses)
                </label>
                <textarea
                  rows={4}
                  value={item.content}
                  onChange={(e) => handleAnnouncementUpdate(idx, 'content', e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-xs leading-relaxed text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500 resize-y"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
