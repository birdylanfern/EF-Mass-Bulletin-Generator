import React from 'react';
import { BulletinData } from '../../types/bulletin';
import { generateBulletinForSunday } from '../../utils/liturgicalCalendar';
import { MEDITATIONS } from '../../data/meditationsData';
import { RotateCcw } from 'lucide-react';

interface MeditationTabProps {
  bulletin: BulletinData;
  onChange: (updated: BulletinData) => void;
}

export const MeditationTab: React.FC<MeditationTabProps> = ({ bulletin, onChange }) => {
  const handleResetMeditation = () => {
    const fresh = generateBulletinForSunday(new Date(bulletin.generationDate));
    onChange({ ...bulletin, meditation: fresh.meditation });
  };

  const handleMeditationSelect = (key: string) => {
    const med = MEDITATIONS[key];
    if (med) {
      onChange({
        ...bulletin,
        meditation: {
          sundayKey: med.sundayKey,
          title: med.title,
          part1: med.part1,
          part2: med.part2,
        },
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200 dark:border-stone-700">
        <div>
          <h3 className="font-serif font-bold text-base text-stone-900 dark:text-stone-100">
            Divine Intimacy Meditations (Pages 3 &amp; 4)
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            By Fr. Gabriel of St. Mary Magdalen, O.C.D. Automatically mapped to the Sunday cycle.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetMeditation}
          className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-600 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs text-stone-700 dark:text-stone-200 font-medium transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset to Sunday Text</span>
        </button>
      </div>

      {/* Select another meditation title manually if needed */}
      <div>
        <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
          Selected Meditation Cycle
        </label>
        <select
          value={bulletin.meditation.sundayKey}
          onChange={(e) => handleMeditationSelect(e.target.value)}
          className="w-full px-3 py-2 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-sm font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
        >
          {Object.values(MEDITATIONS).map((m) => (
            <option key={m.sundayKey} value={m.sundayKey}>
              {m.title}
            </option>
          ))}
        </select>
      </div>

      {/* Part 1 (Page 3) */}
      <div className="p-4 bg-stone-50 dark:bg-stone-800/60 rounded-lg border border-stone-200 dark:border-stone-700 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-serif font-bold text-sm text-stone-900 dark:text-stone-100">
            Part 1 Meditation (Page 3)
          </span>
          <span className="text-xs text-stone-500 dark:text-stone-400">
            {bulletin.meditation.part1.split(/\s+/).filter(Boolean).length} words
          </span>
        </div>
        <textarea
          rows={9}
          value={bulletin.meditation.part1}
          onChange={(e) =>
            onChange({
              ...bulletin,
              meditation: { ...bulletin.meditation, part1: e.target.value },
            })
          }
          className="w-full p-3 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-xs leading-relaxed text-stone-800 dark:text-stone-100 font-serif focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500 resize-y"
        />
        <div className="flex items-center gap-1.5 text-[11px] text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-900/80 p-2 rounded">
          <span className="font-bold text-amber-800 dark:text-amber-300">🛡️ Overflow Failsafe Active:</span>
          <span>Font size automatically decreases if text length exceeds Page 3 boundary.</span>
        </div>
      </div>

      {/* Part 2 (Page 4) */}
      <div className="p-4 bg-stone-50 dark:bg-stone-800/60 rounded-lg border border-stone-200 dark:border-stone-700 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-serif font-bold text-sm text-stone-900 dark:text-stone-100">
            Part 2 Meditation (Page 4)
          </span>
          <span className="text-xs text-stone-500 dark:text-stone-400">
            {bulletin.meditation.part2.split(/\s+/).filter(Boolean).length} words
          </span>
        </div>
        <textarea
          rows={9}
          value={bulletin.meditation.part2}
          onChange={(e) =>
            onChange({
              ...bulletin,
              meditation: { ...bulletin.meditation, part2: e.target.value },
            })
          }
          className="w-full p-3 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-xs leading-relaxed text-stone-800 dark:text-stone-100 font-serif focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500 resize-y"
        />
        <div className="flex items-center gap-1.5 text-[11px] text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-900/80 p-2 rounded">
          <span className="font-bold text-amber-800 dark:text-amber-300">🛡️ Overflow Failsafe Active:</span>
          <span>Font size automatically decreases if text length exceeds Page 4 boundary.</span>
        </div>
      </div>
    </div>
  );
};
