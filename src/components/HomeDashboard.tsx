import React from 'react';
import {
  ArrowRight,
  Boxes,
  Building2,
  FileSpreadsheet,
  Lock,
  Pill,
  Settings,
  Truck,
} from 'lucide-react';
import { ModuleAccessConfig, ScreenId } from '../types';

interface HomeDashboardProps {
  moduleAccess: ModuleAccessConfig;
  onOpenScreen: (screen: ScreenId) => void;
  onRestrictedClick: () => void;
}

interface ModuleCardConfig {
  id: Exclude<ScreenId, 'home'>;
  kicker: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  icon: React.ReactNode;
}

const MODULES: ModuleCardConfig[] = [
  {
    id: 'sale',
    kicker: 'Module 1',
    title: 'Sale',
    subtitle: 'Create Invoice & Print/PDF',
    actionLabel: 'Open Sale Invoice',
    icon: <FileSpreadsheet className="w-6 h-6" />,
  },
  {
    id: 'purchase',
    kicker: 'Module 2',
    title: 'Purchase',
    subtitle: 'Stock In from M.K.B Pharma',
    actionLabel: 'Add Purchase Stock',
    icon: <Truck className="w-6 h-6" />,
  },
  {
    id: 'items',
    kicker: 'Module 3',
    title: 'Add Items',
    subtitle: 'Add Medicines & Barcode',
    actionLabel: 'Manage Medicines',
    icon: <Pill className="w-6 h-6" />,
  },
  {
    id: 'inventory',
    kicker: 'Module 4',
    title: 'Inventory',
    subtitle: 'View Live Stock in Pcs',
    actionLabel: 'Check Stock Levels',
    icon: <Boxes className="w-6 h-6" />,
  },
  {
    id: 'customers',
    kicker: 'Module 5',
    title: 'Add Customer',
    subtitle: 'Manage Customer Companies',
    actionLabel: 'Manage Customers',
    icon: <Building2 className="w-6 h-6" />,
  },
  {
    id: 'settings',
    kicker: 'Module 6',
    title: 'Settings',
    subtitle: 'Printer & Invoice Design',
    actionLabel: 'Configure Settings',
    icon: <Settings className="w-6 h-6" />,
  },
];

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  moduleAccess,
  onOpenScreen,
  onRestrictedClick,
}) => {
  return (
    <section className="min-h-[76vh] flex flex-col items-center justify-center">
      <div className="text-center max-w-xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] text-[#1D4ED8] text-xs font-bold mb-3">
          Zafar Sons Pharmacy Services
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
          Select a Module to Begin
        </h1>
        <p className="text-sm text-slate-500 mt-1.5">
          Fast, clean wholesale billing, stock management, and customer records.
        </p>
      </div>

      {/* 5 Big Clickable Premium Cards in a Neat Centered Grid */}
      <div className="w-full max-w-5xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {MODULES.map((mod) => {
          const enabled =
            mod.id === 'settings' || moduleAccess[mod.id] !== false;

          if (!enabled) {
            return (
              <button
                key={mod.id}
                type="button"
                onClick={onRestrictedClick}
                className="bg-slate-100/90 rounded-2xl border border-slate-200 p-7 text-left opacity-75 transition-all duration-200 flex flex-col justify-between cursor-not-allowed"
              >
                <div>
                  <div className="flex items-start justify-between mb-5">
                    <div className="w-14 h-14 rounded-2xl bg-slate-200 text-slate-400 flex items-center justify-center">
                      {mod.icon}
                    </div>
                    <div className="w-8 h-8 rounded-xl bg-slate-200 text-slate-500 flex items-center justify-center">
                      <Lock className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    {mod.kicker}
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-500">
                    {mod.title}
                  </h2>
                  <p className="text-sm text-slate-400 mt-1">{mod.subtitle}</p>
                </div>
                <div className="mt-6 flex items-center gap-1.5 text-xs font-bold text-slate-500">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Module Restricted</span>
                </div>
              </button>
            );
          }

          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => onOpenScreen(mod.id)}
              className="group bg-white rounded-2xl border border-[#DBEAFE] hover:border-[#2563EB] p-7 text-left shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <div>
                <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] group-hover:bg-[#1D4ED8] text-[#1D4ED8] group-hover:text-white flex items-center justify-center transition-colors mb-5">
                  {mod.icon}
                </div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-1">
                  {mod.kicker}
                </div>
                <h2 className="text-xl font-extrabold text-[#0F172A]">
                  {mod.title}
                </h2>
                <p className="text-sm text-slate-500 mt-1">{mod.subtitle}</p>
              </div>
              <div className="mt-6 flex items-center text-xs font-bold text-[#1D4ED8] group-hover:translate-x-1 transition-transform">
                {mod.actionLabel}
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
