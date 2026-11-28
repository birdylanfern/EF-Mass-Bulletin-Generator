import React from 'react';
import { BulletinData, MeditationData } from '../../types/bulletin';
import { FONT_GARAMOND, EditableText, AutoFitMeditation } from './previewShared';

interface Page3MeditationProps {
  meditation: MeditationData;
  updateBulletin: (updater: (prev: BulletinData) => BulletinData) => void;
  previewMode: 'pages' | 'booklet';
}

export const Page3Meditation: React.FC<Page3MeditationProps> = ({
  meditation,
  updateBulletin,
  previewMode,
}) => {
  return (
    <div
      data-page="3"
      className={`page-sheet page-break-after-pdf w-[148mm] h-[210mm] min-h-[210mm] max-h-[210mm] bg-white text-black shadow-xl print:shadow-none flex flex-col justify-between p-5 overflow-hidden ring-1 ring-stone-400 print:ring-0 box-border ${
        previewMode === 'booklet' ? 'border-r border-dashed border-stone-300' : ''
      }`}
      style={{
        fontFamily: FONT_GARAMOND,
        fontFeatureSettings: '"liga" 1, "kern" 1, "dlig" 1',
        order: previewMode === 'booklet' ? 4 : 3,
      }}
    >
      <div className="flex-1 flex flex-col justify-between h-full overflow-hidden">
        {/* Header */}
        <div className="shrink-0 text-center pt-0.5 pb-2 border-b-2 border-stone-900 mb-2.5">
          <h2
            contentEditable
            suppressContentEditableWarning
            className="font-bold text-[15.5px] text-black tracking-wider uppercase leading-snug cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
            style={{ fontFamily: FONT_GARAMOND }}
          >
            Meditations from “Divine Intimacy”
          </h2>
          <EditableText
            as="p"
            value={`By Fr. Gabriel of St. Mary Magdalen, O.C.D. — ${meditation.title} (Part I)`}
            onCommit={(val) => {
              const match = val.trim().match(/^.*?—\s*(.*?)\s*\(Part\s+I+\)$/i);
              const nextTitle = match ? match[1].trim() : val.trim();
              if (!nextTitle) return;
              updateBulletin((prev) => ({
                ...prev,
                meditation: { ...prev.meditation, title: nextTitle },
              }));
            }}
            className="text-[12.5px] text-stone-800 italic mt-0.5 font-semibold cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
          />
        </div>

        {/* Auto-scaling Meditation with Failsafe & Direct In-Place Text Editing */}
        <AutoFitMeditation
          text={meditation.part1}
          onChangeText={(updated) =>
            updateBulletin((prev) => ({
              ...prev,
              meditation: { ...prev.meditation, part1: updated },
            }))
          }
        />

        {/* Page 3 Footer */}
        <div
          contentEditable
          suppressContentEditableWarning
          className="shrink-0 text-center text-stone-700 text-[11px] font-bold pt-1.5 border-t border-stone-300 mt-2 cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
        >
          — Page 3 —
        </div>
      </div>
    </div>
  );
};
