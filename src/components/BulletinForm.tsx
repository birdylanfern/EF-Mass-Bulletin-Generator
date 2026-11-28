import React, { useState } from 'react';
import { BulletinData } from '../types/bulletin';
import { Calendar, Music, Megaphone, BookOpen, Church } from 'lucide-react';
import { LiturgyTab } from './form/LiturgyTab';
import { MassTab } from './form/MassTab';
import { AnnouncementsTab } from './form/AnnouncementsTab';
import { MeditationTab } from './form/MeditationTab';
import { InfoTab } from './form/InfoTab';

interface BulletinFormProps {
  bulletin: BulletinData;
  onChange: (updated: BulletinData) => void;
}

export const BulletinForm: React.FC<BulletinFormProps> = ({
  bulletin,
  onChange,
}) => {
  const [activeTab, setActiveTab] = useState<'liturgy' | 'mass' | 'announcements' | 'meditation' | 'info'>('liturgy');

  return (
    <div className="bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-700/80 overflow-hidden">
      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-stone-200 dark:border-stone-700/80 bg-stone-50/80 dark:bg-stone-950/60 p-1.5 text-xs sm:text-sm font-medium">
        <button
          onClick={() => setActiveTab('liturgy')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
            activeTab === 'liturgy'
              ? 'bg-amber-800 dark:bg-amber-700 text-white shadow-xs'
              : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-200/50 dark:hover:bg-stone-800'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Date &amp; Calendar</span>
        </button>

        <button
          onClick={() => setActiveTab('mass')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all ${
            activeTab === 'mass'
              ? 'bg-amber-800 dark:bg-amber-700 text-white shadow-xs'
              : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-200/50 dark:hover:bg-stone-800'
          }`}
        >
          <Music className="w-4 h-4" />
          <span>Mass Settings</span>
        </button>

        <button
          onClick={() => setActiveTab('announcements')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all ${
            activeTab === 'announcements'
              ? 'bg-amber-800 dark:bg-amber-700 text-white shadow-xs'
              : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-200/50 dark:hover:bg-stone-800'
          }`}
        >
          <Megaphone className="w-4 h-4" />
          <span>Announcements</span>
        </button>

        <button
          onClick={() => setActiveTab('meditation')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all ${
            activeTab === 'meditation'
              ? 'bg-amber-800 dark:bg-amber-700 text-white shadow-xs'
              : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-200/50 dark:hover:bg-stone-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Meditations</span>
        </button>

        <button
          onClick={() => setActiveTab('info')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all ${
            activeTab === 'info'
              ? 'bg-amber-800 dark:bg-amber-700 text-white shadow-xs'
              : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-200/50 dark:hover:bg-stone-800'
          }`}
        >
          <Church className="w-4 h-4" />
          <span>General Info</span>
        </button>
      </div>

      <div className="p-5">
        {activeTab === 'liturgy' && <LiturgyTab bulletin={bulletin} onChange={onChange} />}
        {activeTab === 'mass' && <MassTab bulletin={bulletin} onChange={onChange} />}
        {activeTab === 'announcements' && <AnnouncementsTab bulletin={bulletin} onChange={onChange} />}
        {activeTab === 'meditation' && <MeditationTab bulletin={bulletin} onChange={onChange} />}
        {activeTab === 'info' && <InfoTab bulletin={bulletin} onChange={onChange} />}
      </div>
    </div>
  );
};
