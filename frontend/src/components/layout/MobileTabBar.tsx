import React from 'react';
import { BarChart3, BookOpen, HelpCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const MobileTabBar: React.FC = () => {
  const { activeUser, activeTab, setActiveTab } = useApp();

  if (!activeUser) return null;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 backdrop-blur-md md:hidden"
      aria-label="Mobil Gezinme"
    >
      <div className="mx-auto grid max-w-md grid-cols-3 gap-1 px-2 py-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('workspace')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition ${
            activeTab === 'workspace'
              ? 'bg-indigo-600/20 text-indigo-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>Çalışma Alanı</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('analytics')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition ${
            activeTab === 'analytics'
              ? 'bg-emerald-600/20 text-emerald-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          <span>Kronik Analiz</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('guide')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition ${
            activeTab === 'guide'
              ? 'bg-amber-500/20 text-amber-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <HelpCircle className="h-4 w-4" />
          <span>Rehber</span>
        </button>
      </div>
    </nav>
  );
};
