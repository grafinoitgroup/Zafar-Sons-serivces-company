import React from 'react';
import { Calendar, DatabaseBackup, Home, Lock, PillBottle } from 'lucide-react';
import { ScreenId } from '../types';

interface HeaderProps {
  activeScreen: ScreenId;
  backupEnabled: boolean;
  onGoHome: () => void;
  onOpenBackup: () => void;
  onRestrictedBackup: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeScreen,
  backupEnabled,
  onGoHome,
  onOpenBackup,
  onRestrictedBackup,
}) => {
  const dateLabel = new Date().toLocaleDateString('en-PK', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <header className="no-print sticky top-0 z-30 bg-white border-b border-[#DBEAFE] shadow-xs select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        {/* Left: App Logo & Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onGoHome}
            className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#2563EB] flex items-center justify-center text-white shadow-sm shrink-0 hover:brightness-105 transition cursor-pointer"
            title="Go to Home"
          >
            <PillBottle className="w-4 h-4" />
          </button>
          <div className="truncate">
            <div className="font-extrabold text-sm sm:text-base text-[#0F172A] tracking-tight leading-tight truncate">
              Zafar Sons Pharmacy Services
            </div>
            <div className="text-[11px] font-medium text-slate-500 hidden sm:block">
              Wholesale Distribution &bull; Windows Desktop Edition
            </div>
          </div>
        </div>

        {/* Right: Home Button + Backup/Restore + Current Date */}
        <div className="flex items-center gap-2.5 shrink-0">
          {activeScreen !== 'home' && (
            <button
              type="button"
              onClick={onGoHome}
              className="px-3.5 py-2 rounded-xl bg-[#EFF6FF] hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white border border-[#DBEAFE] font-bold text-xs sm:text-sm transition inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home (All Modules)</span>
            </button>
          )}

          <button
            type="button"
            onClick={backupEnabled ? onOpenBackup : onRestrictedBackup}
            className={`px-3.5 py-2 rounded-xl border font-bold text-xs sm:text-sm transition inline-flex items-center gap-1.5 whitespace-nowrap ${
              backupEnabled
                ? 'bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE] cursor-pointer'
                : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
            }`}
            title={
              backupEnabled
                ? 'Backup & Restore Local Data (JSON)'
                : 'Restricted by Grafino Studio'
            }
          >
            {backupEnabled ? (
              <DatabaseBackup className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">Backup &amp; Restore</span>
            <span className="sm:hidden">Backup</span>
          </button>

          <div className="hidden md:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#DBEAFE] text-xs font-semibold text-slate-600 whitespace-nowrap">
            <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{dateLabel}</span>
          </div>
        </div>
      </div>
    </header>
  );
};
