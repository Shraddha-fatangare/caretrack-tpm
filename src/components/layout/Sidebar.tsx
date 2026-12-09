import React from 'react';
import {
  Activity,
  BarChart3,
  BedDouble,
  ClipboardCheck,
  History,
  ShieldCheck,
  Stethoscope,
  Thermometer,
  UserPlus,
  X,
} from 'lucide-react';
import { useCareTrack } from '../../store/CareTrackContext';
import { ROLE_META, UserRole } from '../../types/caretrack';

export type ActiveTab =
  | 'role_primary'
  | 'role_secondary'
  | 'role_tertiary'
  | 'audit_log';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const ROLE_ICONS: Record<UserRole, React.ElementType> = {
  nurse: Thermometer,
  doctor: Stethoscope,
  admin: BedDouble,
  management: BarChart3,
};

export const ROLE_TABS: Record<
  UserRole,
  Array<{ id: ActiveTab; label: string; icon: React.ElementType }>
> = {
  nurse: [
    { id: 'role_primary', label: 'Daily Temperature Checks', icon: Thermometer },
    { id: 'role_secondary', label: 'Temperature History Log', icon: History },
  ],
  doctor: [
    { id: 'role_primary', label: 'Daily Rounds & Visits', icon: Stethoscope },
    { id: 'role_secondary', label: 'Discharge-Eligible Queue', icon: ClipboardCheck },
  ],
  admin: [
    { id: 'role_primary', label: 'Admissions & Discharges', icon: UserPlus },
    { id: 'role_secondary', label: '74-Room Occupancy Map', icon: BedDouble },
    { id: 'role_tertiary', label: 'Discharge & Outcome History', icon: History },
  ],
  management: [
    { id: 'role_primary', label: 'Executive Facility Overview', icon: BarChart3 },
    { id: 'role_secondary', label: 'Capacity & Compliance', icon: Activity },
  ],
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
}) => {
  const { activeRole, setActiveRole, metrics } = useCareTrack();

  const handleRoleSwitch = (role: UserRole) => {
    setActiveRole(role);
    onSelectTab('role_primary');
    onCloseMobile();
  };

  const navItems = ROLE_TABS[activeRole];

  const content = (
    <div className="flex h-full flex-col bg-[#0a1628] text-slate-100">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 shadow-sm">
            <ShieldCheck className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-white">CareTrack</div>
            <div className="text-[11px] font-medium text-blue-200/80">
              Quarantine Management · 74 Beds
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Demo Role Switcher */}
      <div className="border-b border-white/10 px-4 py-4">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-blue-300/80">
            Role Switcher (Demo)
          </span>
          <span className="rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-blue-200">
            {ROLE_META[activeRole].label}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {(['nurse', 'doctor', 'admin', 'management'] as UserRole[]).map((role) => {
            const Icon = ROLE_ICONS[role];
            const selected = activeRole === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => handleRoleSwitch(role)}
                className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-all ${
                  selected
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{ROLE_META[role].label}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2.5 px-1 text-[11px] leading-snug text-slate-400">
          {ROLE_META[activeRole].description}
        </p>
      </div>

      {/* Role Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
          {ROLE_META[activeRole].shortTitle}
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#16335e] text-white border-l-2 border-blue-400'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-300' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        <div className="pt-4">
          <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Compliance & Traceability
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectTab('audit_log');
              onCloseMobile();
            }}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              activeTab === 'audit_log'
                ? 'bg-[#16335e] text-white border-l-2 border-blue-400'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <History
              className={`h-4 w-4 shrink-0 ${
                activeTab === 'audit_log' ? 'text-blue-300' : 'text-slate-400'
              }`}
            />
            <span>Facility Audit Log</span>
          </button>
        </div>
      </nav>

      {/* Facility Live Status Footer */}
      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl bg-white/5 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-medium">Bed Occupancy</span>
            <span className="font-bold text-white">
              {metrics.activePatients} / {metrics.capacity}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all ${
                metrics.occupancyRate >= 90 ? 'bg-red-500' : 'bg-blue-500'
              }`}
              style={{ width: `${Math.min(100, metrics.occupancyRate)}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
            <span>{metrics.availableRooms} beds available</span>
            {metrics.isMortalityAlertActive && (
              <span className="font-semibold text-red-400">Mortality Alert</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-72">
        {content}
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-50 w-72 max-w-[85vw]">{content}</aside>
        </div>
      )}
    </>
  );
};
