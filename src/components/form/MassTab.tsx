import React from 'react';
import { BulletinData } from '../../types/bulletin';
import { COMMON_KYRIALES, COMMON_CREDOS } from '../../data/missalPropers';
import { Info } from 'lucide-react';

interface MassTabProps {
  bulletin: BulletinData;
  onChange: (updated: BulletinData) => void;
}

export const MassTab: React.FC<MassTabProps> = ({ bulletin, onChange }) => {
  const handleKyrialeSelect = (name: string) => {
    const found = COMMON_KYRIALES.find((k) => k.name === name);
    onChange({
      ...bulletin,
      massSettings: {
        ...bulletin.massSettings,
        kyrialeName: name,
        kyrialePage: found ? found.page : bulletin.massSettings.kyrialePage,
      },
    });
  };

  const handleCredoSelect = (name: string) => {
    const found = COMMON_CREDOS.find((c) => c.name === name);
    onChange({
      ...bulletin,
      massSettings: {
        ...bulletin.massSettings,
        credoName: name,
        credoPage: found ? found.page : bulletin.massSettings.credoPage,
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-lg p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Campion Missal Page Coordination</p>
          <p className="text-amber-800 dark:text-amber-300/90 mt-0.5">
            Propers are automatically looked up from the Campion Missal Table. Select your desired Mass ordinary setting (Kyriale) and Credo below.
          </p>
        </div>
      </div>

      {/* Propers and Order of Mass */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="min-w-0 p-4 bg-stone-50 dark:bg-stone-800/60 rounded-lg border border-stone-200 dark:border-stone-700">
          <label className="block text-xs font-semibold uppercase text-stone-600 dark:text-stone-300 mb-1">
            Sunday Propers Page
          </label>
          <p className="text-xs text-stone-500 dark:text-stone-400 mb-2">
            Matching: <span className="font-semibold text-stone-800 dark:text-stone-200">{bulletin.sunday.title}</span>
          </p>
          <div className="flex items-center gap-2">
            <span className="text-sm font-serif font-bold text-stone-700 dark:text-stone-300">p.</span>
            <input
              type="number"
              value={bulletin.massSettings.propersPage}
              onChange={(e) =>
                onChange({
                  ...bulletin,
                  massSettings: {
                    ...bulletin.massSettings,
                    propersPage: parseInt(e.target.value, 10) || 0,
                  },
                })
              }
              className="w-full px-3 py-2 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-sm font-bold text-amber-900 dark:text-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
            />
          </div>
        </div>

        <div className="p-4 bg-stone-50 dark:bg-stone-800/60 rounded-lg border border-stone-200 dark:border-stone-700">
          <label className="block text-xs font-semibold uppercase text-stone-600 dark:text-stone-300 mb-1">
            Order of Mass Page
          </label>
          <p className="text-xs text-stone-500 dark:text-stone-400 mb-2">Standard Ordinary of the Mass</p>
          <div className="flex items-center gap-2">
            <span className="text-sm font-serif font-bold text-stone-700 dark:text-stone-300">p.</span>
            <input
              type="number"
              value={bulletin.massSettings.orderOfMassPage}
              onChange={(e) =>
                onChange({
                  ...bulletin,
                  massSettings: {
                    ...bulletin.massSettings,
                    orderOfMassPage: parseInt(e.target.value, 10) || 0,
                  },
                })
              }
              className="w-full px-3 py-2 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-sm font-bold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Kyriale Selection */}
      <div className="p-4 bg-stone-50 dark:bg-stone-800/60 rounded-lg border border-stone-200 dark:border-stone-700 space-y-3">
        <label className="block text-xs font-semibold uppercase text-stone-600 dark:text-stone-300">
          Kyriale (Mass Ordinary Setting)
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 min-w-0">
            <select
              value={bulletin.massSettings.kyrialeName}
              onChange={(e) => handleKyrialeSelect(e.target.value)}
              className="w-full min-w-0 px-3 py-2 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-sm font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
            >
              {COMMON_KYRIALES.map((k) => (
                <option key={k.name} value={k.name}>
                  {k.name} — p. {k.page} ({k.season})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-stone-500 dark:text-stone-400">Page:</span>
              <input
                type="number"
                value={bulletin.massSettings.kyrialePage}
                onChange={(e) =>
                  onChange({
                    ...bulletin,
                    massSettings: {
                      ...bulletin.massSettings,
                      kyrialePage: parseInt(e.target.value, 10) || 0,
                    },
                  })
                }
                className="w-full px-2 py-1.5 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-sm font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Credo Selection */}
      <div className="p-4 bg-stone-50 dark:bg-stone-800/60 rounded-lg border border-stone-200 dark:border-stone-700 space-y-3">
        <label className="block text-xs font-semibold uppercase text-stone-600 dark:text-stone-300">
          Credo (Nicene-Constantinopolitan Creed)
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 min-w-0">
            <select
              value={bulletin.massSettings.credoName}
              onChange={(e) => handleCredoSelect(e.target.value)}
              className="w-full min-w-0 px-3 py-2 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-sm font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
            >
              {COMMON_CREDOS.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} — p. {c.page}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-stone-500 dark:text-stone-400">Page:</span>
              <input
                type="number"
                value={bulletin.massSettings.credoPage}
                onChange={(e) =>
                  onChange({
                    ...bulletin,
                    massSettings: {
                      ...bulletin.massSettings,
                      credoPage: parseInt(e.target.value, 10) || 0,
                    },
                  })
                }
                className="w-full px-2 py-1.5 bg-white dark:bg-stone-800 rounded-md border border-stone-300 dark:border-stone-600 text-sm font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
