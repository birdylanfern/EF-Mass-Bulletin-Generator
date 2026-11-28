import React from 'react';
import { BulletinData, LiturgicalClass } from '../../types/bulletin';
import { addDays, formatDateISO, generateBulletinForSunday, getUpcomingSunday } from '../../utils/liturgicalCalendar';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface LiturgyTabProps {
  bulletin: BulletinData;
  onChange: (updated: BulletinData) => void;
}

export const LiturgyTab: React.FC<LiturgyTabProps> = ({ bulletin, onChange }) => {
  // Handle changing the generation date (Sunday)
  const handleDateChange = (newDateStr: string) => {
    if (!newDateStr) return;
    const parts = newDateStr.split('-');
    const date = new Date(Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)));
    const freshBulletin = generateBulletinForSunday(date);
    onChange(freshBulletin);
  };

  // Step prev / next week
  const handleStepWeek = (days: number) => {
    const parts = bulletin.generationDate.split('-');
    const current = new Date(Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)));
    const newDate = addDays(current, days);
    handleDateChange(formatDateISO(newDate));
  };

  return (
    <div className="space-y-6">
      {/* Date selection bar */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
          Sunday Generation Date
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleStepWeek(-7)}
            title="Previous Sunday"
            className="p-2.5 rounded-lg border border-stone-300 dark:border-stone-600 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 transition-colors shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <input
            type="date"
            value={bulletin.generationDate}
            onChange={(e) => handleDateChange(e.target.value)}
            className="flex-1 min-w-[140px] px-3.5 py-2 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800 dark:[color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-amber-800/40 dark:focus:ring-amber-500/50 text-stone-800 dark:text-stone-100 font-medium"
          />

          <button
            type="button"
            onClick={() => handleStepWeek(7)}
            title="Next Sunday"
            className="p-2.5 rounded-lg border border-stone-300 dark:border-stone-600 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 transition-colors shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => handleDateChange(formatDateISO(getUpcomingSunday()))}
            className="px-3.5 py-2 rounded-lg border border-amber-800 dark:border-amber-500/70 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/50 text-xs font-semibold uppercase tracking-wider transition-colors"
          >
            Upcoming Sunday
          </button>
        </div>
      </div>

      {/* Sunday Liturgy Details */}
      <div className="p-4 bg-stone-50 dark:bg-stone-800/60 rounded-lg border border-stone-200 dark:border-stone-700 space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-serif font-bold text-base text-stone-900 dark:text-stone-100">
            Sunday Title &amp; Precedence
          </span>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
            Class {bulletin.sunday.liturgicalClass}
          </span>
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
            Sunday Feast Title
          </label>
          <input
            type="text"
            value={bulletin.sunday.title}
            onChange={(e) =>
              onChange({
                ...bulletin,
                sunday: { ...bulletin.sunday, title: e.target.value },
              })
            }
            className="w-full px-3 py-2 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-sm font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
              Class
            </label>
            <select
              value={bulletin.sunday.liturgicalClass}
              onChange={(e) =>
                onChange({
                  ...bulletin,
                  sunday: {
                    ...bulletin.sunday,
                    liturgicalClass: e.target.value as LiturgicalClass,
                  },
                })
              }
              className="w-full px-3 py-2 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-sm font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
            >
              <option value="I">I Class (First Class)</option>
              <option value="II">II Class (Second Class)</option>
              <option value="III">III Class (Third Class)</option>
              <option value="IV">IV Class (Feria / Commemoration)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
              Campion Propers Page
            </label>
            <input
              type="number"
              value={bulletin.sunday.propersPage || bulletin.massSettings.propersPage}
              onChange={(e) => {
                const p = parseInt(e.target.value, 10) || 0;
                onChange({
                  ...bulletin,
                  sunday: { ...bulletin.sunday, propersPage: p },
                  massSettings: { ...bulletin.massSettings, propersPage: p },
                });
              }}
              className="w-full px-3 py-2 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-sm font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
            Commemorations (e.g. Propaganda Fide, Saint Luke)
          </label>
          <input
            type="text"
            value={bulletin.sunday.commemoration || ''}
            placeholder="None"
            onChange={(e) =>
              onChange({
                ...bulletin,
                sunday: { ...bulletin.sunday, commemoration: e.target.value },
              })
            }
            className="w-full px-3 py-2 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-sm font-medium text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
          />
        </div>
      </div>

      {/* Calendar of the Week Overview */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-1 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Calendar of the Week (Mon - Next Sun)
          </span>
          <span className="text-xs text-stone-400 dark:text-stone-500">
            Singapore Proper Feasts automatically factored
          </span>
        </div>
        <div className="border border-stone-200 dark:border-stone-700 rounded-lg divide-y divide-stone-100 dark:divide-stone-800 overflow-hidden text-xs">
          {bulletin.weekDays.map((d, idx) => (
            <div
              key={d.id}
              className="p-2.5 flex items-center justify-between gap-2 hover:bg-stone-50 dark:hover:bg-stone-800/50"
            >
              <div className="flex-1 min-w-0 flex items-center gap-1.5">
                <span className="font-semibold text-stone-900 dark:text-stone-100 shrink-0">
                  {d.dateFormatted}:
                </span>
                <input
                  type="text"
                  value={d.title}
                  onChange={(e) => {
                    const updated = [...bulletin.weekDays];
                    updated[idx] = { ...updated[idx], title: e.target.value };
                    onChange({ ...bulletin, weekDays: updated });
                  }}
                  className="flex-1 min-w-0 px-2 py-0.5 rounded border border-transparent hover:border-stone-300 dark:hover:border-stone-600 focus:border-amber-800 dark:focus:border-amber-500 focus:outline-none bg-transparent text-stone-800 dark:text-stone-200"
                />
              </div>
              <select
                value={d.liturgicalClass}
                onChange={(e) => {
                  const updated = [...bulletin.weekDays];
                  updated[idx] = {
                    ...updated[idx],
                    liturgicalClass: e.target.value as LiturgicalClass,
                  };
                  onChange({ ...bulletin, weekDays: updated });
                }}
                className="shrink-0 px-2 py-1 rounded border border-stone-200 dark:border-stone-600 font-serif font-bold text-stone-700 dark:text-stone-200 bg-white dark:bg-stone-800 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
              >
                <option value="I">I</option>
                <option value="II">II</option>
                <option value="III">III</option>
                <option value="IV">IV</option>
              </select>
            </div>
          ))}

          {/* Next Sunday */}
          <div className="p-2.5 flex items-center justify-between gap-2 bg-stone-100/70 dark:bg-stone-800/90">
            <div className="flex-1 min-w-0 flex items-center gap-1.5">
              <span className="font-bold text-amber-900 dark:text-amber-300 shrink-0">
                {bulletin.nextSunday.dateFormatted}:
              </span>
              <input
                type="text"
                value={bulletin.nextSunday.title}
                onChange={(e) =>
                  onChange({
                    ...bulletin,
                    nextSunday: { ...bulletin.nextSunday, title: e.target.value },
                  })
                }
                className="flex-1 min-w-0 px-2 py-0.5 rounded border border-transparent hover:border-stone-300 dark:hover:border-stone-600 focus:border-amber-800 dark:focus:border-amber-500 focus:outline-none bg-transparent font-medium text-stone-900 dark:text-stone-100"
              />
            </div>
            <select
              value={bulletin.nextSunday.liturgicalClass}
              onChange={(e) =>
                onChange({
                  ...bulletin,
                  nextSunday: {
                    ...bulletin.nextSunday,
                    liturgicalClass: e.target.value as LiturgicalClass,
                  },
                })
              }
              className="shrink-0 px-2 py-1 rounded border border-stone-300 dark:border-stone-600 font-serif font-bold text-amber-900 dark:text-amber-300 bg-white dark:bg-stone-800 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
            >
              <option value="I">I</option>
              <option value="II">II</option>
              <option value="III">III</option>
              <option value="IV">IV</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
