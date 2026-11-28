import React from 'react';
import { BulletinData } from '../../types/bulletin';

interface InfoTabProps {
  bulletin: BulletinData;
  onChange: (updated: BulletinData) => void;
}

export const InfoTab: React.FC<InfoTabProps> = ({ bulletin, onChange }) => {
  return (
    <div className="space-y-4">
      <div className="p-3 bg-stone-50 dark:bg-stone-800/60 rounded-lg border border-stone-200 dark:border-stone-700">
        <h3 className="font-serif font-bold text-sm text-stone-900 dark:text-stone-100 mb-1">
          Fixed Community Information
        </h3>
        <p className="text-xs text-stone-500 dark:text-stone-400 mb-3">
          Pre-configured details for Singapore Extraordinary Form Community at Church of St. Joseph.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="min-w-0">
            <label className="block text-stone-600 dark:text-stone-300 font-medium mb-1">Venue Name</label>
            <input
              type="text"
              value={bulletin.generalInfo.venueName}
              onChange={(e) =>
                onChange({
                  ...bulletin,
                  generalInfo: { ...bulletin.generalInfo, venueName: e.target.value },
                })
              }
              className="w-full px-2.5 py-1.5 bg-white dark:bg-stone-800 rounded border border-stone-300 dark:border-stone-600 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-stone-600 dark:text-stone-300 font-medium mb-1">Street Address</label>
            <input
              type="text"
              value={bulletin.generalInfo.venueStreet}
              onChange={(e) =>
                onChange({
                  ...bulletin,
                  generalInfo: { ...bulletin.generalInfo, venueStreet: e.target.value },
                })
              }
              className="w-full px-2.5 py-1.5 bg-white dark:bg-stone-800 rounded border border-stone-300 dark:border-stone-600 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-stone-600 dark:text-stone-300 font-medium mb-1">Mass Timing</label>
            <input
              type="text"
              value={bulletin.generalInfo.massTiming}
              onChange={(e) =>
                onChange({
                  ...bulletin,
                  generalInfo: { ...bulletin.generalInfo, massTiming: e.target.value },
                })
              }
              className="w-full px-2.5 py-1.5 bg-white dark:bg-stone-800 rounded border border-stone-300 dark:border-stone-600 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-stone-600 dark:text-stone-300 font-medium mb-1">Rosary Timing</label>
            <input
              type="text"
              value={bulletin.generalInfo.rosaryTiming}
              onChange={(e) =>
                onChange({
                  ...bulletin,
                  generalInfo: { ...bulletin.generalInfo, rosaryTiming: e.target.value },
                })
              }
              className="w-full px-2.5 py-1.5 bg-white dark:bg-stone-800 rounded border border-stone-300 dark:border-stone-600 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-stone-600 dark:text-stone-300 font-medium mb-1">Confessions Timing</label>
            <input
              type="text"
              value={bulletin.generalInfo.confessionsTiming}
              onChange={(e) =>
                onChange({
                  ...bulletin,
                  generalInfo: { ...bulletin.generalInfo, confessionsTiming: e.target.value },
                })
              }
              className="w-full px-2.5 py-1.5 bg-white dark:bg-stone-800 rounded border border-stone-300 dark:border-stone-600 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-stone-600 dark:text-stone-300 font-medium mb-1">Priests</label>
            <input
              type="text"
              value={bulletin.generalInfo.priests}
              onChange={(e) =>
                onChange({
                  ...bulletin,
                  generalInfo: { ...bulletin.generalInfo, priests: e.target.value },
                })
              }
              className="w-full px-2.5 py-1.5 bg-white dark:bg-stone-800 rounded border border-stone-300 dark:border-stone-600 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className="block text-stone-600 dark:text-stone-300 font-medium mb-1">
              LinkTree URL (auto-updates QR Code &amp; Links)
            </label>
            <input
              type="text"
              value={bulletin.generalInfo.linkTreeUrl}
              onChange={(e) =>
                onChange({
                  ...bulletin,
                  generalInfo: { ...bulletin.generalInfo, linkTreeUrl: e.target.value },
                })
              }
              className="w-full px-2.5 py-1.5 bg-white dark:bg-stone-800 rounded border border-stone-300 dark:border-stone-600 text-stone-800 dark:text-stone-100 font-mono text-xs placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
              placeholder="https://linktr.ee/..."
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className="block text-stone-600 dark:text-stone-300 font-medium mb-1">Community Email</label>
            <input
              type="email"
              value={bulletin.generalInfo.email}
              onChange={(e) =>
                onChange({
                  ...bulletin,
                  generalInfo: { ...bulletin.generalInfo, email: e.target.value },
                })
              }
              className="w-full px-2.5 py-1.5 bg-white dark:bg-stone-800 rounded border border-stone-300 dark:border-stone-600 text-stone-800 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-1 focus:ring-amber-800 dark:focus:ring-amber-500"
              placeholder="email@example.com"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
