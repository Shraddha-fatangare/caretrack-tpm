import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FilePlus2,
  Search,
  ShieldAlert,
  Stethoscope,
  X,
} from 'lucide-react';
import { useCareTrack } from '../../store/CareTrackContext';
import { TreatmentNote } from '../../types/caretrack';
import {
  calculateFeverFreeStreak,
  getDoctorVisitsForDate,
  getTemperatureForDate,
  isFeverTemperature,
} from '../../utils/clinicalRules';
import { formatClinicalDate, formatTimestamp } from '../../utils/dateUtils';
import { StatCard } from '../common/StatCard';
import { StatusBadge } from '../common/StatusBadge';
import { ActiveTab } from '../layout/Sidebar';

interface DoctorViewProps {
  activeTab: ActiveTab;
  onSelectPatient: (patientId: string) => void;
}

type DoctorFilter = 'all' | 'visit_pending' | 'temp_checked' | 'eligible';

export const DoctorView: React.FC<DoctorViewProps> = ({ activeTab, onSelectPatient }) => {
  const {
    state,
    todayISO,
    metrics,
    completeDoctorVisit,
    addTreatmentNote,
  } = useCareTrack();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<DoctorFilter>('all');

  // Visit / Emergency Override Modal
  const [visitModal, setVisitModal] = useState<{
    patientId: string;
    mode: 'routine' | 'emergency_override';
  } | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [clinicalSummary, setClinicalSummary] = useState('');
  const [visitError, setVisitError] = useState<string | null>(null);

  // Treatment Note Modal
  const [noteModalPatientId, setNoteModalPatientId] = useState<string | null>(null);
  const [noteCategory, setNoteCategory] =
    useState<TreatmentNote['category']>('Clinical Observation');
  const [noteText, setNoteText] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);

  const admittedPatients = useMemo(
    () => state.patients.filter((p) => p.status === 'admitted'),
    [state.patients]
  );

  const enrichedRows = useMemo(() => {
    return admittedPatients.map((patient) => {
      const temps = state.temperatureRecords.filter((t) => t.patientId === patient.id);
      const todayTemp = getTemperatureForDate(state.temperatureRecords, patient.id, todayISO);
      const todayVisits = getDoctorVisitsForDate(state.doctorVisits, patient.id, todayISO);
      const streak = calculateFeverFreeStreak(
        temps,
        state.settings.feverThresholdC,
        todayISO
      );
      const notesCount = state.treatmentNotes.filter((n) => n.patientId === patient.id).length;
      return {
        patient,
        todayTemp,
        todayVisits,
        hasVisitedToday: todayVisits.length > 0,
        streak,
        notesCount,
      };
    });
  }, [
    admittedPatients,
    state.temperatureRecords,
    state.doctorVisits,
    state.treatmentNotes,
    state.settings.feverThresholdC,
    todayISO,
  ]);

  const effectiveFilter: DoctorFilter =
    activeTab === 'role_secondary' ? 'eligible' : filter;

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedRows
      .filter((row) => {
        if (effectiveFilter === 'visit_pending' && row.hasVisitedToday) return false;
        if (effectiveFilter === 'temp_checked' && !row.todayTemp) return false;
        if (effectiveFilter === 'eligible' && !row.streak.isEligible) return false;
        if (!q) return true;
        return (
          row.patient.fullName.toLowerCase().includes(q) ||
          row.patient.mrn.toLowerCase().includes(q) ||
          (row.patient.roomNumber ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Critical first, then pending visit
        const sevRank = (s: string) => (s === 'Critical' ? 0 : s === 'Moderate' ? 1 : 2);
        const diff = sevRank(a.patient.severity) - sevRank(b.patient.severity);
        if (diff !== 0) return diff;
        if (a.hasVisitedToday !== b.hasVisitedToday) return a.hasVisitedToday ? 1 : -1;
        return (a.patient.roomNumber ?? '').localeCompare(b.patient.roomNumber ?? '');
      });
  }, [enrichedRows, effectiveFilter, search]);

  const openVisitModal = (patientId: string, mode: 'routine' | 'emergency_override') => {
    setVisitModal({ patientId, mode });
    setOverrideReason('');
    setClinicalSummary('');
    setVisitError(null);
  };

  const handleVisitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitModal) return;
    const res = completeDoctorVisit({
      patientId: visitModal.patientId,
      date: todayISO,
      visitType: visitModal.mode,
      overrideReason: visitModal.mode === 'emergency_override' ? overrideReason : undefined,
      clinicalSummary,
    });
    if (!res.ok) {
      setVisitError(res.error ?? 'Could not record doctor visit.');
      return;
    }
    setVisitModal(null);
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteModalPatientId) return;
    const res = addTreatmentNote({
      patientId: noteModalPatientId,
      category: noteCategory,
      note: noteText,
    });
    if (!res.ok) {
      setNoteError(res.error ?? 'Could not save treatment note.');
      return;
    }
    setNoteModalPatientId(null);
    setNoteText('');
    setNoteError(null);
  };

  const visitPatient = visitModal
    ? admittedPatients.find((p) => p.id === visitModal.patientId) ?? null
    : null;
  const visitPatientTodayTemp = visitPatient
    ? getTemperatureForDate(state.temperatureRecords, visitPatient.id, todayISO)
    : undefined;
  const visitPatientVisitedToday = visitPatient
    ? getDoctorVisitsForDate(state.doctorVisits, visitPatient.id, todayISO).length > 0
    : false;

  const notePatient = noteModalPatientId
    ? admittedPatients.find((p) => p.id === noteModalPatientId) ?? null
    : null;

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Visits Pending Today"
          value={metrics.pendingVisitCount}
          subtitle={`Out of ${metrics.activePatients} admitted patients`}
          icon={Clock}
          tone={metrics.pendingVisitCount > 0 ? 'amber' : 'emerald'}
        />
        <StatCard
          title="Visits Completed Today"
          value={metrics.completedVisitCount}
          subtitle="Daily round requirement satisfied"
          icon={CheckCircle2}
          tone="blue"
        />
        <StatCard
          title="Temp Checks Completed"
          value={`${metrics.completedTempCount} / ${metrics.activePatients}`}
          subtitle={`${metrics.pendingTempCount} awaiting nursing vitals`}
          icon={Stethoscope}
          tone="navy"
        />
        <StatCard
          title="Discharge-Eligible"
          value={metrics.dischargeEligibleCount}
          subtitle="3+ consecutive fever-free days"
          icon={ClipboardCheck}
          tone="emerald"
        />
      </div>

      {/* Header banner for Discharge-Eligible Queue */}
      {activeTab === 'role_secondary' && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-emerald-950">
                Patients Cleared for Discharge Protocol (3+ Consecutive Fever-Free Days)
              </h2>
              <p className="mt-0.5 text-xs text-emerald-800">
                Calculated using recorded calendar dates below the{' '}
                {state.settings.feverThresholdC.toFixed(1)}°C fever threshold. Admin can process
                final discharges once medically reviewed.
              </p>
            </div>
            <StatusBadge tone="emerald">
              {metrics.dischargeEligibleCount} Ready for Discharge
            </StatusBadge>
          </div>
        </div>
      )}

      {/* Main Patients Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          {activeTab === 'role_primary' ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All Patients (${enrichedRows.length})` },
                  { id: 'visit_pending', label: `Visit Pending (${metrics.pendingVisitCount})` },
                  { id: 'temp_checked', label: `Temp Checked (${metrics.completedTempCount})` },
                  { id: 'eligible', label: `Discharge Eligible (${metrics.dischargeEligibleCount})` },
                ] as Array<{ id: DoctorFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    filter === tab.id
                      ? 'bg-[#0f2342] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="text-sm font-semibold text-slate-800">
              Discharge-Eligible Patients ({filteredRows.length})
            </div>
          )}

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, MRN, room..."
              className="w-full rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Patient & Severity</th>
                <th className="px-4 py-3">Room</th>
                <th className="px-4 py-3">Today&apos;s Temp Check</th>
                <th className="px-4 py-3">Fever-Free Streak</th>
                <th className="px-4 py-3">Today&apos;s Doctor Visit</th>
                <th className="px-4 py-3 text-right">Clinical Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map(
                ({ patient, todayTemp, todayVisits, hasVisitedToday, streak, notesCount }) => {
                  const feverToday = todayTemp
                    ? isFeverTemperature(
                        todayTemp.temperatureC,
                        state.settings.feverThresholdC
                      )
                    : false;

                  return (
                    <tr key={patient.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {patient.fullName}
                          </span>
                          <StatusBadge
                            tone={
                              patient.severity === 'Critical'
                                ? 'red'
                                : patient.severity === 'Moderate'
                                  ? 'amber'
                                  : 'slate'
                            }
                          >
                            {patient.severity}
                          </StatusBadge>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {patient.mrn} · {patient.age}y · {notesCount} note{notesCount === 1 ? '' : 's'}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800">
                          {patient.roomNumber}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        {todayTemp ? (
                          <div>
                            <StatusBadge tone={feverToday ? 'red' : 'emerald'} dot>
                              {todayTemp.temperatureC.toFixed(1)}°C ({feverToday ? 'Fever' : 'Checked'})
                            </StatusBadge>
                            <div className="mt-1 text-[11px] text-slate-400">
                              {formatTimestamp(todayTemp.recordedAt)}
                            </div>
                          </div>
                        ) : (
                          <StatusBadge tone="amber" dot>
                            Temp Pending
                          </StatusBadge>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {streak.consecutiveDays}/3 days
                          </span>
                          {streak.isEligible && (
                            <StatusBadge tone="emerald">Discharge Ready</StatusBadge>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 max-w-52 truncate" title={streak.reason}>
                          {streak.reason}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        {hasVisitedToday ? (
                          <div>
                            <StatusBadge tone="blue" dot>
                              Visited ({todayVisits.length}x)
                            </StatusBadge>
                            <div className="mt-1 text-[11px] text-slate-400">
                              {formatTimestamp(todayVisits[todayVisits.length - 1].visitedAt)}
                            </div>
                          </div>
                        ) : (
                          <StatusBadge tone="slate" dot>
                            Visit Pending
                          </StatusBadge>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {!hasVisitedToday ? (
                            <button
                              type="button"
                              onClick={() =>
                                openVisitModal(
                                  patient.id,
                                  todayTemp ? 'routine' : 'emergency_override'
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                todayTemp
                                  ? 'bg-[#0f2342] text-white hover:bg-[#16335e]'
                                  : 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                              }`}
                              title={
                                todayTemp
                                  ? 'Mark daily doctor visit completed'
                                  : 'Temperature check pending — requires Emergency Override reason'
                              }
                            >
                              {todayTemp ? (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Complete Visit
                                </>
                              ) : (
                                <>
                                  <ShieldAlert className="h-3.5 w-3.5" />
                                  Override Visit
                                </>
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openVisitModal(patient.id, 'emergency_override')}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                              title="Log an urgent repeat emergency visit with reason"
                            >
                              <ShieldAlert className="h-3.5 w-3.5" />
                              Emergency Override
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setNoteModalPatientId(patient.id);
                              setNoteText('');
                              setNoteError(null);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <FilePlus2 className="h-3.5 w-3.5" />
                            Add Note
                          </button>

                          <button
                            type="button"
                            onClick={() => onSelectPatient(patient.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Chart
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }
              )}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                    No patients match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complete Doctor Visit / Emergency Override Modal */}
      {visitModal && visitPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {visitModal.mode === 'emergency_override'
                    ? 'Emergency Doctor Visit Override'
                    : 'Complete Daily Doctor Visit'}
                </h3>
                <p className="text-xs text-slate-500">
                  {visitPatient.fullName} · Room {visitPatient.roomNumber} ·{' '}
                  {formatClinicalDate(todayISO)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVisitModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleVisitSubmit} className="space-y-4 p-5">
              {visitModal.mode === 'emergency_override' && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <span className="font-semibold">Emergency Override Protocol:</span>{' '}
                    {visitPatientVisitedToday
                      ? 'Today’s routine daily doctor visit is already completed. Logging an urgent additional bedside evaluation requires a documented override reason.'
                      : !visitPatientTodayTemp
                        ? 'Today’s nursing temperature check has not yet been recorded. Conducting an immediate visit ahead of vitals requires an emergency override reason.'
                        : 'Logging emergency override visit with audit justification.'}
                  </div>
                </div>
              )}

              {visitPatientTodayTemp && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  Today&apos;s Temperature:{' '}
                  <span className="font-bold">
                    {visitPatientTodayTemp.temperatureC.toFixed(1)}°C
                  </span>{' '}
                  (recorded at {formatTimestamp(visitPatientTodayTemp.recordedAt)})
                </div>
              )}

              {visitModal.mode === 'emergency_override' && (
                <div>
                  <label
                    htmlFor="override-reason"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Mandatory Override Reason *
                  </label>
                  <input
                    id="override-reason"
                    type="text"
                    value={overrideReason}
                    onChange={(e) => {
                      setOverrideReason(e.target.value);
                      setVisitError(null);
                    }}
                    placeholder="e.g., Acute dyspnea / SpO2 drop prior to scheduled rounds"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                    required
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="clinical-summary"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Clinical Round Summary (Optional)
                </label>
                <textarea
                  id="clinical-summary"
                  rows={3}
                  value={clinicalSummary}
                  onChange={(e) => setClinicalSummary(e.target.value)}
                  placeholder="Assessment findings, vitals review, next steps..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                />
              </div>

              {visitError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {visitError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setVisitModal(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`rounded-lg px-4 py-2 text-xs font-semibold text-white ${
                    visitModal.mode === 'emergency_override'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-[#0f2342] hover:bg-[#16335e]'
                  }`}
                >
                  {visitModal.mode === 'emergency_override'
                    ? 'Log Emergency Override'
                    : 'Confirm Visit Completed'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Treatment Note Modal */}
      {notePatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Record Treatment Note
                </h3>
                <p className="text-xs text-slate-500">
                  {notePatient.fullName} · Room {notePatient.roomNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNoteModalPatientId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleNoteSubmit} className="space-y-4 p-5">
              <div>
                <label
                  htmlFor="note-category"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Note Category
                </label>
                <select
                  id="note-category"
                  value={noteCategory}
                  onChange={(e) =>
                    setNoteCategory(e.target.value as TreatmentNote['category'])
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="Clinical Observation">Clinical Observation</option>
                  <option value="Medication">Medication</option>
                  <option value="Lab / Vitals">Lab / Vitals</option>
                  <option value="Care Plan">Care Plan</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="treatment-note-body"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Clinical Note *
                </label>
                <textarea
                  id="treatment-note-body"
                  rows={4}
                  value={noteText}
                  onChange={(e) => {
                    setNoteText(e.target.value);
                    setNoteError(null);
                  }}
                  placeholder="Enter prescriptions, clinical assessment, or care plan updates..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                  required
                />
              </div>

              {noteError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {noteError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setNoteModalPatientId(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Save Treatment Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
