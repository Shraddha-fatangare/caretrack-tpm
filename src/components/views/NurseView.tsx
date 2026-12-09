import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  Search,
  Thermometer,
  Users,
  X,
} from 'lucide-react';
import { useCareTrack } from '../../store/CareTrackContext';
import {
  calculateFeverFreeStreak,
  getTemperatureForDate,
  isFeverTemperature,
} from '../../utils/clinicalRules';
import { formatClinicalDate, formatTimestamp } from '../../utils/dateUtils';
import { StatCard } from '../common/StatCard';
import { StatusBadge } from '../common/StatusBadge';
import { TemperatureChart } from '../common/TemperatureChart';
import { ActiveTab } from '../layout/Sidebar';

interface NurseViewProps {
  activeTab: ActiveTab;
  onSelectPatient: (patientId: string) => void;
}

type NurseFilter = 'all' | 'pending' | 'completed' | 'fever';

export const NurseView: React.FC<NurseViewProps> = ({ activeTab, onSelectPatient }) => {
  const { state, todayISO, metrics, recordTemperature } = useCareTrack();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<NurseFilter>('all');

  // Record temperature modal state
  const [modalPatientId, setModalPatientId] = useState<string | null>(null);
  const [tempInput, setTempInput] = useState('');
  const [dateInput, setDateInput] = useState(todayISO);
  const [notesInput, setNotesInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // History tab state
  const [historyPatientFilter, setHistoryPatientFilter] = useState<string>('all');
  const [historyOnlyFever, setHistoryOnlyFever] = useState(false);

  const admittedPatients = useMemo(
    () => state.patients.filter((p) => p.status === 'admitted'),
    [state.patients]
  );

  const enrichedRows = useMemo(() => {
    return admittedPatients.map((patient) => {
      const records = state.temperatureRecords.filter((t) => t.patientId === patient.id);
      const todayRec = getTemperatureForDate(state.temperatureRecords, patient.id, todayISO);
      const streak = calculateFeverFreeStreak(
        records,
        state.settings.feverThresholdC,
        todayISO
      );
      const hasFeverToday = todayRec
        ? isFeverTemperature(todayRec.temperatureC, state.settings.feverThresholdC)
        : false;
      return {
        patient,
        records,
        todayRec,
        streak,
        hasFeverToday,
      };
    });
  }, [admittedPatients, state.temperatureRecords, state.settings.feverThresholdC, todayISO]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedRows
      .filter((row) => {
        if (filter === 'pending' && row.todayRec) return false;
        if (filter === 'completed' && !row.todayRec) return false;
        if (filter === 'fever' && !row.hasFeverToday) return false;
        if (!q) return true;
        return (
          row.patient.fullName.toLowerCase().includes(q) ||
          row.patient.mrn.toLowerCase().includes(q) ||
          (row.patient.roomNumber ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Pending first, then by room number
        if (!!a.todayRec !== !!b.todayRec) return a.todayRec ? 1 : -1;
        return (a.patient.roomNumber ?? '').localeCompare(b.patient.roomNumber ?? '');
      });
  }, [enrichedRows, filter, search]);

  const openRecordModal = (patientId: string) => {
    setModalPatientId(patientId);
    setTempInput('');
    setDateInput(todayISO);
    setNotesInput('');
    setFormError(null);
  };

  const modalPatient = useMemo(
    () => admittedPatients.find((p) => p.id === modalPatientId) ?? null,
    [admittedPatients, modalPatientId]
  );

  const existingRecordOnSelectedDate = useMemo(() => {
    if (!modalPatient) return undefined;
    return getTemperatureForDate(state.temperatureRecords, modalPatient.id, dateInput);
  }, [modalPatient, state.temperatureRecords, dateInput]);

  const handleSubmitTemp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalPatient) return;
    const res = recordTemperature({
      patientId: modalPatient.id,
      rawTemp: tempInput,
      date: dateInput,
      notes: notesInput,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Failed to record temperature.');
      return;
    }
    setModalPatientId(null);
    setFormError(null);
  };

  const historyRecords = useMemo(() => {
    const patientMap = new Map(state.patients.map((p) => [p.id, p]));
    return state.temperatureRecords
      .filter((rec) => {
        if (historyPatientFilter !== 'all' && rec.patientId !== historyPatientFilter) {
          return false;
        }
        if (
          historyOnlyFever &&
          !isFeverTemperature(rec.temperatureC, state.settings.feverThresholdC)
        ) {
          return false;
        }
        if (!search.trim()) return true;
        const p = patientMap.get(rec.patientId);
        const q = search.trim().toLowerCase();
        return (
          (p?.fullName.toLowerCase().includes(q) ?? false) ||
          (p?.mrn.toLowerCase().includes(q) ?? false) ||
          rec.recordedBy.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  }, [
    state.temperatureRecords,
    state.patients,
    state.settings.feverThresholdC,
    historyPatientFilter,
    historyOnlyFever,
    search,
  ]);

  const selectedHistoryPatient =
    historyPatientFilter !== 'all'
      ? state.patients.find((p) => p.id === historyPatientFilter) ?? null
      : null;

  return (
    <div className="space-y-6">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Admitted Patients"
          value={metrics.activePatients}
          subtitle={`Out of ${metrics.capacity} quarantine beds`}
          icon={Users}
          tone="navy"
        />
        <StatCard
          title="Pending Checks Today"
          value={metrics.pendingTempCount}
          subtitle="Require daily Celsius reading"
          icon={Clock}
          tone={metrics.pendingTempCount > 0 ? 'amber' : 'emerald'}
        />
        <StatCard
          title="Completed Today"
          value={metrics.completedTempCount}
          subtitle={`${
            metrics.activePatients > 0
              ? Math.round((metrics.completedTempCount / metrics.activePatients) * 100)
              : 0
          }% daily compliance`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Active Fever Cases Today"
          value={metrics.feverCasesTodayCount}
          subtitle={`Threshold ≥ ${state.settings.feverThresholdC.toFixed(1)}°C`}
          icon={Flame}
          tone={metrics.feverCasesTodayCount > 0 ? 'red' : 'blue'}
        />
      </div>

      {activeTab === 'role_secondary' ? (
        /* TEMPERATURE HISTORY TAB */
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Facility Temperature History
                </h2>
                <p className="text-xs text-slate-500">
                  Audit all Celsius recordings and inspect patient temperature curves.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={historyPatientFilter}
                  onChange={(e) => setHistoryPatientFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
                >
                  <option value="all">All Admitted Patients</option>
                  {admittedPatients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.roomNumber})
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={historyOnlyFever}
                    onChange={(e) => setHistoryOnlyFever(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Fever readings only
                </label>
              </div>
            </div>

            {selectedHistoryPatient && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">
                    Trend Chart: {selectedHistoryPatient.fullName} (Room{' '}
                    {selectedHistoryPatient.roomNumber})
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectPatient(selectedHistoryPatient.id)}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                  >
                    Open Full Clinical Chart →
                  </button>
                </div>
                <TemperatureChart
                  records={state.temperatureRecords.filter(
                    (t) => t.patientId === selectedHistoryPatient.id
                  )}
                  feverThresholdC={state.settings.feverThresholdC}
                />
              </div>
            )}

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Patient</th>
                    <th className="px-3 py-2.5">Room</th>
                    <th className="px-3 py-2.5">Temp (°C)</th>
                    <th className="px-3 py-2.5">Classification</th>
                    <th className="px-3 py-2.5">Recorded By</th>
                    <th className="px-3 py-2.5">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historyRecords.map((rec) => {
                    const p = state.patients.find((item) => item.id === rec.patientId);
                    const fever = isFeverTemperature(
                      rec.temperatureC,
                      state.settings.feverThresholdC
                    );
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 text-xs font-medium text-slate-800 whitespace-nowrap">
                          {formatClinicalDate(rec.date)}
                        </td>
                        <td className="px-3 py-2.5">
                          {p ? (
                            <button
                              type="button"
                              onClick={() => onSelectPatient(p.id)}
                              className="text-xs font-semibold text-blue-700 hover:underline"
                            >
                              {p.fullName}
                            </button>
                          ) : (
                            <span className="text-xs text-slate-500">Unknown</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-600">
                          {p?.roomNumber ?? p?.lastAssignedRoom ?? '—'}
                        </td>
                        <td className="px-3 py-2.5 text-xs font-bold text-slate-900">
                          {rec.temperatureC.toFixed(1)}°C
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge tone={fever ? 'red' : 'emerald'} dot>
                            {fever ? 'Fever' : 'Afebrile'}
                          </StatusBadge>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-600">
                          <div>{rec.recordedBy}</div>
                          <div className="text-[11px] text-slate-400">
                            {formatTimestamp(rec.recordedAt)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-600 max-w-xs truncate">
                          {rec.notes ?? '—'}
                        </td>
                      </tr>
                    );
                  })}
                  {historyRecords.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-xs text-slate-500">
                        No temperature records match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* DAILY TEMPERATURE CHECKS WORKFLOW */
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All Admitted (${enrichedRows.length})` },
                  { id: 'pending', label: `Pending Today (${metrics.pendingTempCount})` },
                  { id: 'completed', label: `Completed Today (${metrics.completedTempCount})` },
                  { id: 'fever', label: `Fever Today (${metrics.feverCasesTodayCount})` },
                ] as Array<{ id: NurseFilter; label: string }>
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

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, MRN, or room..."
                className="w-full rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Room</th>
                  <th className="px-4 py-3">Today&apos;s Check ({formatClinicalDate(todayISO)})</th>
                  <th className="px-4 py-3">Fever-Free Streak</th>
                  <th className="px-4 py-3">Last Reading</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map(({ patient, todayRec, streak, hasFeverToday }) => (
                  <tr key={patient.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{patient.fullName}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span>{patient.mrn}</span>
                        <span>·</span>
                        <span>
                          {patient.age}y {patient.gender}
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
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800">
                        {patient.roomNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {todayRec ? (
                        <div>
                          <StatusBadge tone={hasFeverToday ? 'red' : 'emerald'} dot>
                            {hasFeverToday ? 'Fever' : 'Completed'}: {todayRec.temperatureC.toFixed(1)}°C
                          </StatusBadge>
                          <div className="mt-1 text-[11px] text-slate-400">
                            {formatTimestamp(todayRec.recordedAt)}
                          </div>
                        </div>
                      ) : (
                        <StatusBadge tone="amber" dot>
                          Pending Today
                        </StatusBadge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {streak.consecutiveDays} / 3 days
                        </span>
                        {streak.isEligible && (
                          <StatusBadge tone="emerald">Eligible</StatusBadge>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 max-w-56 truncate" title={streak.reason}>
                        {streak.reason}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {streak.lastTemperatureC !== null && streak.lastRecordedDate ? (
                        <div>
                          <span className="font-semibold text-slate-800">
                            {streak.lastTemperatureC.toFixed(1)}°C
                          </span>{' '}
                          on {formatClinicalDate(streak.lastRecordedDate)}
                        </div>
                      ) : (
                        <span className="text-slate-400">No readings</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openRecordModal(patient.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                            todayRec
                              ? 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                              : 'bg-blue-600 text-white hover:bg-blue-700'
                          }`}
                        >
                          <Thermometer className="h-3.5 w-3.5" />
                          {todayRec ? 'Checked Today' : 'Record Temp'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectPatient(patient.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          History
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredRows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                      No admitted patients match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Temperature Modal */}
      {modalPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Record Patient Temperature
                </h3>
                <p className="text-xs text-slate-500">
                  {modalPatient.fullName} · Room {modalPatient.roomNumber} · {modalPatient.mrn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalPatientId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitTemp} className="space-y-4 p-5">
              {existingRecordOnSelectedDate && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <span className="font-semibold">
                      Duplicate Daily Entry Guard:
                    </span>{' '}
                    A reading of{' '}
                    <span className="font-bold">
                      {existingRecordOnSelectedDate.temperatureC.toFixed(1)}°C
                    </span>{' '}
                    was already logged for {formatClinicalDate(dateInput)} by{' '}
                    {existingRecordOnSelectedDate.recordedBy}. Facility rules allow one temperature
                    recording per patient per day.
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="temp-celsius"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Temperature (°C) *
                  </label>
                  <input
                    id="temp-celsius"
                    type="number"
                    step="0.1"
                    min="33.0"
                    max="43.5"
                    placeholder="e.g. 37.2"
                    value={tempInput}
                    onChange={(e) => {
                      setTempInput(e.target.value);
                      setFormError(null);
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                    required
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Fever threshold: &ge; {state.settings.feverThresholdC.toFixed(1)}°C
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="temp-date"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Recording Date *
                  </label>
                  <input
                    id="temp-date"
                    type="date"
                    max={todayISO}
                    min={modalPatient.admissionDate}
                    value={dateInput}
                    onChange={(e) => {
                      setDateInput(e.target.value);
                      setFormError(null);
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                    required
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Admitted {modalPatient.admissionDate}
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="temp-notes"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Nursing Observation (Optional)
                </label>
                <textarea
                  id="temp-notes"
                  rows={2}
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="e.g., Oral reading, resting comfortably, no chills..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                />
              </div>

              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setModalPatientId(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Save Reading
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
