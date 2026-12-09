import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  HeartHandshake,
  ShieldCheck,
  TrendingDown,
  Users,
} from 'lucide-react';
import { useCareTrack } from '../../store/CareTrackContext';
import {
  EXPECTED_MORTALITY_RATE,
  EXPECTED_SURVIVAL_RATE,
  FACILITY_CAPACITY,
  WardName,
} from '../../types/caretrack';
import { ALL_FACILITY_ROOMS } from '../../utils/clinicalRules';
import { addDaysISO, formatClinicalDate, formatTimestamp } from '../../utils/dateUtils';
import { StatCard } from '../common/StatCard';
import { StatusBadge } from '../common/StatusBadge';
import { ActiveTab } from '../layout/Sidebar';

interface ManagementViewProps {
  activeTab: ActiveTab;
  onNavigateAudit: () => void;
}

export const ManagementView: React.FC<ManagementViewProps> = ({
  activeTab,
  onNavigateAudit,
}) => {
  const { state, todayISO, metrics } = useCareTrack();

  // Compute last 10 days admissions vs discharges/outcomes dynamically from patient records
  const dailyTrend = useMemo(() => {
    const days: Array<{
      date: string;
      label: string;
      admissions: number;
      recovered: number;
      deceased: number;
    }> = [];

    for (let offset = -9; offset <= 0; offset++) {
      const dateStr = addDaysISO(todayISO, offset);
      const admissions = state.patients.filter((p) => p.admissionDate === dateStr).length;
      const recovered = state.patients.filter(
        (p) => p.status === 'discharged' && p.outcomeDate === dateStr
      ).length;
      const deceased = state.patients.filter(
        (p) => p.status === 'deceased' && p.outcomeDate === dateStr
      ).length;

      days.push({
        date: dateStr,
        label: dateStr.slice(5), // MM-DD
        admissions,
        recovered,
        deceased,
      });
    }
    return days;
  }, [state.patients, todayISO]);

  const maxDailyCount = useMemo(() => {
    return Math.max(
      3,
      ...dailyTrend.map((d) => Math.max(d.admissions, d.recovered + d.deceased))
    );
  }, [dailyTrend]);

  const wardBreakdown = useMemo(() => {
    const wards: WardName[] = [
      'Ward A · General',
      'Ward B · General',
      'Ward C · Observation',
      'Ward D · High-Acuity',
    ];
    const occupiedSet = new Set(
      state.patients
        .filter((p) => p.status === 'admitted' && p.roomNumber)
        .map((p) => p.roomNumber as string)
    );

    return wards.map((ward) => {
      const total = ALL_FACILITY_ROOMS.filter((r) => r.ward === ward).length;
      const occupied = ALL_FACILITY_ROOMS.filter(
        (r) => r.ward === ward && occupiedSet.has(r.roomNumber)
      ).length;
      return {
        ward,
        total,
        occupied,
        available: total - occupied,
        pct: (occupied / total) * 100,
      };
    });
  }, [state.patients]);

  const severityCounts = useMemo(() => {
    const admitted = state.patients.filter((p) => p.status === 'admitted');
    return {
      Stable: admitted.filter((p) => p.severity === 'Stable').length,
      Moderate: admitted.filter((p) => p.severity === 'Moderate').length,
      Critical: admitted.filter((p) => p.severity === 'Critical').length,
    };
  }, [state.patients]);

  const tempCompliancePct =
    metrics.activePatients > 0
      ? Math.round((metrics.completedTempCount / metrics.activePatients) * 100)
      : 100;
  const visitCompliancePct =
    metrics.activePatients > 0
      ? Math.round((metrics.completedVisitCount / metrics.activePatients) * 100)
      : 100;

  return (
    <div className="space-y-6">
      {/* MORTALITY THRESHOLD ALERT BANNER (> 15%) */}
      {metrics.isMortalityAlertActive ? (
        <div
          role="alert"
          className="rounded-2xl border-2 border-red-300 bg-red-50 p-4 sm:p-5 shadow-xs"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-red-900">
                    Facility Alert: Mortality Rate Exceeds 15% Benchmark
                  </h2>
                  <StatusBadge tone="red">
                    {metrics.mortalityRate.toFixed(1)}% Current (+
                    {(metrics.mortalityRate - EXPECTED_MORTALITY_RATE).toFixed(1)} pts)
                  </StatusBadge>
                </div>
                <p className="mt-1 text-xs text-red-800 leading-relaxed">
                  Observed mortality among resolved cases is{' '}
                  <span className="font-bold">{metrics.mortalityRate.toFixed(1)}%</span> (
                  {metrics.deceasedCount} deceased out of {metrics.resolvedCount} resolved
                  patients), exceeding the expected {EXPECTED_MORTALITY_RATE}% ceiling. Survival
                  rate is currently{' '}
                  <span className="font-bold">{metrics.survivalRate.toFixed(1)}%</span> (target:{' '}
                  {EXPECTED_SURVIVAL_RATE}%).
                </p>
              </div>
            </div>
            <div className="shrink-0 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs text-red-900">
              <div className="font-semibold">Actionable Pipeline</div>
              <div className="mt-0.5 text-slate-600">
                {metrics.dischargeEligibleCount} eligible recovery discharge
                {metrics.dischargeEligibleCount === 1 ? '' : 's'} · {severityCounts.Critical}{' '}
                critical patient{severityCounts.Critical === 1 ? '' : 's'}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700" />
            <span>
              <span className="font-bold">Mortality Within Expected Benchmark:</span>{' '}
              Current mortality is {metrics.mortalityRate.toFixed(1)}% (&le;{' '}
              {EXPECTED_MORTALITY_RATE}% limit) and survival rate is{' '}
              {metrics.survivalRate.toFixed(1)}% (target &ge; {EXPECTED_SURVIVAL_RATE}%).
            </span>
          </div>
          <StatusBadge tone="emerald">On Target</StatusBadge>
        </div>
      )}

      {/* EXECUTIVE KPI CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Admissions"
          value={metrics.totalAdmissions}
          subtitle={`${metrics.activePatients} active · ${metrics.resolvedCount} resolved`}
          icon={Users}
          tone="navy"
        />
        <StatCard
          title="Active Patients"
          value={metrics.activePatients}
          subtitle={`${metrics.occupancyRate.toFixed(1)}% of ${FACILITY_CAPACITY}-bed capacity`}
          icon={Activity}
          tone="blue"
        />
        <StatCard
          title="Available Rooms"
          value={metrics.availableRooms}
          subtitle={`Out of ${FACILITY_CAPACITY} total quarantine rooms`}
          icon={BedDouble}
          tone={metrics.availableRooms < 10 ? 'amber' : 'emerald'}
        />
        <StatCard
          title="Recovered Patients"
          value={metrics.recoveredCount}
          subtitle={`Survival rate: ${metrics.survivalRate.toFixed(1)}% (Target ${EXPECTED_SURVIVAL_RATE}%)`}
          icon={HeartHandshake}
          tone="emerald"
        />
        <StatCard
          title="Deceased Patients"
          value={metrics.deceasedCount}
          subtitle={`Overall admission fatality: ${metrics.overallCaseFatalityRate.toFixed(1)}%`}
          icon={TrendingDown}
          tone={metrics.isMortalityAlertActive ? 'red' : 'default'}
        />
        <StatCard
          title="Mortality vs Survival"
          value={`${metrics.mortalityRate.toFixed(1)}% / ${metrics.survivalRate.toFixed(1)}%`}
          subtitle={
            metrics.isMortalityAlertActive
              ? 'Exceeds 15% expected mortality threshold'
              : 'Within 15% mortality / 85% survival targets'
          }
          icon={AlertTriangle}
          tone={metrics.isMortalityAlertActive ? 'red' : 'emerald'}
        />
      </div>

      {activeTab === 'role_secondary' ? (
        /* TAB 2: CAPACITY & COMPLIANCE DEEP DIVE */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">
              Ward-by-Ward Bed Capacity (74 Beds Total)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Real-time bed allocation across General, Observation, and High-Acuity wards.
            </p>
            <div className="mt-4 space-y-4">
              {wardBreakdown.map((w) => (
                <div key={w.ward}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{w.ward}</span>
                    <span className="text-slate-600">
                      <span className="font-bold text-slate-900">{w.occupied}</span> / {w.total}{' '}
                      occupied ({w.available} free)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        w.pct > 85
                          ? 'bg-red-500'
                          : w.pct > 60
                            ? 'bg-amber-500'
                            : 'bg-blue-600'
                      }`}
                      style={{ width: `${Math.max(2, w.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">
              Daily Clinical Protocol Compliance ({formatClinicalDate(todayISO)})
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Facility policy mandates 1 temperature recording and 1 doctor visit per patient daily.
            </p>
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    Daily Temperature Readings
                  </span>
                  <span className="font-bold text-blue-700">{tempCompliancePct}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${tempCompliancePct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {metrics.completedTempCount} completed · {metrics.pendingTempCount} pending
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    Daily Physician Rounds
                  </span>
                  <span className="font-bold text-emerald-700">{visitCompliancePct}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-emerald-600"
                    style={{ width: `${visitCompliancePct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {metrics.completedVisitCount} visited · {metrics.pendingVisitCount} pending
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="rounded-lg border border-slate-200 p-2.5 text-center">
                  <div className="text-lg font-bold text-slate-900">{severityCounts.Stable}</div>
                  <div className="text-[11px] text-slate-500">Stable</div>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-2.5 text-center">
                  <div className="text-lg font-bold text-amber-800">
                    {severityCounts.Moderate}
                  </div>
                  <div className="text-[11px] text-amber-700">Moderate</div>
                </div>
                <div className="rounded-lg border border-red-200 bg-red-50/40 p-2.5 text-center">
                  <div className="text-lg font-bold text-red-700">{severityCounts.Critical}</div>
                  <div className="text-[11px] text-red-700">Critical</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* TAB 1: ANALYTICS CHARTS & EXECUTIVE SUMMARY */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* 10-Day Admissions vs Outcomes Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  10-Day Admissions vs Resolved Outcomes
                </h3>
                <p className="text-xs text-slate-500">
                  Daily intake compared with recovered discharges and mortality events
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#0f2342]" /> Admissions
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> Recovered
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-red-500" /> Deceased
                </span>
              </div>
            </div>

            <div className="mt-6 flex h-48 items-end justify-between gap-2 border-b border-slate-200 pb-2">
              {dailyTrend.map((day) => {
                const admH = (day.admissions / maxDailyCount) * 100;
                const recH = (day.recovered / maxDailyCount) * 100;
                const decH = (day.deceased / maxDailyCount) * 100;
                return (
                  <div
                    key={day.date}
                    className="flex flex-1 flex-col items-center justify-end gap-1.5 h-full"
                    title={`${day.date}: ${day.admissions} admitted, ${day.recovered} recovered, ${day.deceased} deceased`}
                  >
                    <div className="flex w-full items-end justify-center gap-1 h-full">
                      <div
                        className="w-2.5 sm:w-3.5 rounded-t bg-[#0f2342] transition-all"
                        style={{ height: `${Math.max(day.admissions > 0 ? 8 : 2, admH)}%` }}
                      />
                      <div className="flex w-2.5 sm:w-3.5 flex-col justify-end h-full">
                        {day.deceased > 0 && (
                          <div
                            className="w-full rounded-t bg-red-500"
                            style={{ height: `${Math.max(8, decH)}%` }}
                          />
                        )}
                        <div
                          className={`w-full bg-emerald-500 ${
                            day.deceased === 0 ? 'rounded-t' : ''
                          }`}
                          style={{
                            height: `${Math.max(day.recovered > 0 ? 8 : day.deceased > 0 ? 0 : 2, recH)}%`,
                          }}
                        />
                      </div>
                    </div>
                    <span className="text-[10px] font-medium text-slate-500">{day.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Outcome Benchmark Breakdown */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
            <h3 className="text-sm font-bold text-slate-900">
              Survival &amp; Mortality Benchmark
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Resolved cases ({metrics.resolvedCount} total: {metrics.recoveredCount} recovered,{' '}
              {metrics.deceasedCount} deceased)
            </p>

            {/* Stacked Progress Bar */}
            <div className="mt-4">
              <div className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="bg-emerald-500 transition-all"
                  style={{ width: `${metrics.survivalRate}%` }}
                  title={`Survival: ${metrics.survivalRate.toFixed(1)}%`}
                />
                <div
                  className="bg-red-500 transition-all"
                  style={{ width: `${metrics.mortalityRate}%` }}
                  title={`Mortality: ${metrics.mortalityRate.toFixed(1)}%`}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs font-semibold">
                <span className="text-emerald-700">
                  Survival: {metrics.survivalRate.toFixed(1)}% (Expected {EXPECTED_SURVIVAL_RATE}%)
                </span>
                <span className={metrics.isMortalityAlertActive ? 'text-red-700' : 'text-slate-700'}>
                  Mortality: {metrics.mortalityRate.toFixed(1)}% (Limit {EXPECTED_MORTALITY_RATE}%)
                </span>
              </div>
            </div>

            {/* Quick Operational Snapshot */}
            <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">Today&apos;s Temperature Compliance</span>
                <span className="font-bold text-slate-900">
                  {metrics.completedTempCount}/{metrics.activePatients} ({tempCompliancePct}%)
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">Today&apos;s Doctor Visit Compliance</span>
                <span className="font-bold text-slate-900">
                  {metrics.completedVisitCount}/{metrics.activePatients} ({visitCompliancePct}%)
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">Patients Ready for Discharge</span>
                <span className="font-bold text-emerald-700">
                  {metrics.dischargeEligibleCount} patient
                  {metrics.dischargeEligibleCount === 1 ? '' : 's'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">Configured Fever Threshold</span>
                <span className="font-bold text-slate-900">
                  &ge; {state.settings.feverThresholdC.toFixed(1)}°C
                </span>
              </div>
            </div>
          </div>

          {/* Recent Audit Events */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-12">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Recent Facility Audit Events
                </h3>
                <p className="text-xs text-slate-500">
                  Timestamped record of admissions, vitals, clinical overrides, and discharges
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateAudit}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                View Full Audit Log
              </button>
            </div>
            <div className="mt-3 divide-y divide-slate-100">
              {state.auditLogs.slice(0, 5).map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone="navy">{entry.action.replace(/_/g, ' ')}</StatusBadge>
                    {entry.patientName && (
                      <span className="text-xs font-semibold text-slate-900">
                        {entry.patientName}
                      </span>
                    )}
                    <span className="text-xs text-slate-600">{entry.details}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 whitespace-nowrap">
                    {entry.actorName} · {formatTimestamp(entry.timestamp)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
