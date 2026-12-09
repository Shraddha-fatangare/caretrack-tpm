import React from 'react';
import { AlertTriangle, Calendar, Menu, Sliders, Thermometer } from 'lucide-react';
import { useCareTrack } from '../../store/CareTrackContext';
import { ROLE_META } from '../../types/caretrack';
import { formatClinicalDate } from '../../utils/dateUtils';

interface TopbarProps {
  onOpenMobileNav: () => void;
  onOpenSettings: () => void;
  pageTitle: string;
}

export const Topbar: React.FC<TopbarProps> = ({
  onOpenMobileNav,
  onOpenSettings,
  pageTitle,
}) => {
  const { activeRole, state, todayISO, metrics } = useCareTrack();

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-slate-900">{pageTitle}</h1>
              <span className="hidden sm:inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 border border-blue-200">
                {ROLE_META[activeRole].label} Workspace
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Active User: <span className="font-medium text-slate-700">{ROLE_META[activeRole].defaultUser}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {metrics.isMortalityAlertActive && (
            <div className="hidden md:flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              Mortality {metrics.mortalityRate.toFixed(1)}% (&gt;15% target)
            </div>
          )}

          <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700">
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            {formatClinicalDate(todayISO)}
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
            title="Configure Fever Threshold or Reset Demo Data"
          >
            <Thermometer className="h-3.5 w-3.5 text-blue-700" />
            <span>Fever &ge; {state.settings.feverThresholdC.toFixed(1)}°C</span>
            <Sliders className="h-3 w-3 text-slate-400" />
          </button>
        </div>
      </div>
    </header>
  );
};
