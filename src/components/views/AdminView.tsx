import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  BedDouble,
  CheckCircle2,
  Eye,
  HeartPulse,
  History,
  LogOut,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCareTrack } from '../../store/CareTrackContext';
import { FACILITY_CAPACITY, Patient, WardName } from '../../types/caretrack';
import {
  ALL_FACILITY_ROOMS,
  calculateFeverFreeStreak,
} from '../../utils/clinicalRules';
import { daysBetweenISO, formatClinicalDate } from '../../utils/dateUtils';
import { StatCard } from '../common/StatCard';
import { StatusBadge } from '../common/StatusBadge';
import { ActiveTab } from '../layout/Sidebar';

interface AdminViewProps {
  activeTab: ActiveTab;
  onSelectPatient: (patientId: string) => void;
}

export const AdminView: React.FC<AdminViewProps> = ({ activeTab, onSelectPatient }) => {
  const {
    state,
    todayISO,
    metrics,
    availableRoomsList,
    admitPatient,
    reassignRoom,
    processDischarge,
    recordDeceased,
  } = useCareTrack();

  const [search, setSearch] = useState('');
  const [eligibleOnly, setEligibleOnly] = useState(false);

  // Register Patient Modal
  const [admitModalOpen, setAdmitModalOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'Female' | 'Male' | 'Other'>('Female');
  const [contactPhone, setContactPhone] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [severity, setSeverity] = useState<Patient['severity']>('Stable');
  const [admissionDate, setAdmissionDate] = useState(todayISO);
  const [admitError, setAdmitError] = useState<string | null>(null);

  // Reassign Room Modal
  const [reassignPatientId, setReassignPatientId] = useState<string | null>(null);
  const [targetRoom, setTargetRoom] = useState('');
  const [reassignError, setReassignError] = useState<string | null>(null);

  // Discharge / Deceased Outcome Modal
  const [outcomeModal, setOutcomeModal] = useState<{
    patientId: string;
    type: 'discharged' | 'deceased';
  } | null>(null);
  const [outcomeNotes, setOutcomeNotes] = useState('');
  const [outcomeError, setOutcomeError] = useState<string | null>(null);

  // Room Map filters
  const [roomFilter, setRoomFilter] = useState<'all' | 'occupied' | 'available'>('all');
  const [wardFilter, setWardFilter] = useState<'all' | WardName>('all');

  // History filter
  const [historyFilter, setHistoryFilter] = useState<'all' | 'discharged' | 'deceased'>('all');

  const admittedPatients = useMemo(
    () => state.patients.filter((p) => p.status === 'admitted'),
    [state.patients]
  );

  const enrichedAdmitted = useMemo(() => {
    return admittedPatients.map((patient) => {
      const temps = state.temperatureRecords.filter((t) => t.patientId === patient.id);
      const streak = calculateFeverFreeStreak(
        temps,
        state.settings.feverThresholdC,
        todayISO
      );
      return { patient, streak };
    });
  }, [admittedPatients, state.temperatureRecords, state.settings.feverThresholdC, todayISO]);

  const filteredAdmitted = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedAdmitted
      .filter(({ patient, streak }) => {
        if (eligibleOnly && !streak.isEligible) return false;
        if (!q) return true;
        return (
          patient.fullName.toLowerCase().includes(q) ||
          patient.mrn.toLowerCase().includes(q) ||
          (patient.roomNumber ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.streak.isEligible !== b.streak.isEligible) {
          return a.streak.isEligible ? -1 : 1;
        }
        return (a.patient.roomNumber ?? '').localeCompare(b.patient.roomNumber ?? '');
      });
  }, [enrichedAdmitted, eligibleOnly, search]);

  const roomOccupantMap = useMemo(() => {
    const map = new Map<string, { patient: Patient; isEligible: boolean }>();
    for (const { patient, streak } of enrichedAdmitted) {
      if (patient.roomNumber) {
        map.set(patient.roomNumber, { patient, isEligible: streak.isEligible });
      }
    }
    return map;
  }, [enrichedAdmitted]);

  const historyPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.patients
      .filter((p) => {
        if (p.status === 'admitted') return false;
        if (historyFilter !== 'all' && p.status !== historyFilter) return false;
        if (!q) return true;
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.mrn.toLowerCase().includes(q) ||
          p.lastAssignedRoom.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.outcomeTimestamp ?? '').localeCompare(a.outcomeTimestamp ?? ''));
  }, [state.patients, historyFilter, search]);

  const openAdmitModal = (preselectedRoom?: string) => {
    setFullName('');
    setAge('');
    setGender('Female');
    setContactPhone('');
    setEmergencyContact('');
    setRoomNumber(preselectedRoom || availableRoomsList[0] || '');
    setDiagnosis('');
    setSeverity('Stable');
    setAdmissionDate(todayISO);
    setAdmitError(null);
    setAdmitModalOpen(true);
  };

  const handleAdmitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = admitPatient({
      fullName,
      age,
      gender,
      contactPhone,
      emergencyContact,
      roomNumber,
      diagnosis,
      severity,
      admissionDate,
    });
    if (!res.ok) {
      setAdmitError(res.error ?? 'Admission failed.');
      return;
    }
    setAdmitModalOpen(false);
  };

  const handleReassignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reassignPatientId) return;
    const res = reassignRoom({ patientId: reassignPatientId, newRoomNumber: targetRoom });
    if (!res.ok) {
      setReassignError(res.error ?? 'Room reassignment failed.');
      return;
    }
    setReassignPatientId(null);
  };

  const handleOutcomeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!outcomeModal) return;
    const res =
      outcomeModal.type === 'discharged'
        ? processDischarge({ patientId: outcomeModal.patientId, notes: outcomeNotes })
        : recordDeceased({ patientId: outcomeModal.patientId, notes: outcomeNotes });
    if (!res.ok) {
      setOutcomeError(res.error ?? 'Failed to process outcome.');
      return;
    }
    setOutcomeModal(null);
  };

  const reassignPatient = reassignPatientId
    ? admittedPatients.find((p) => p.id === reassignPatientId) ?? null
    : null;

  const outcomePatient = outcomeModal
    ? admittedPatients.find((p) => p.id === outcomeModal.patientId) ?? null
    : null;

  const wards: WardName[] = [
    'Ward A · General',
    'Ward B · General',
    'Ward C · Observation',
    'Ward D · High-Acuity',
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Room Occupancy"
          value={`${metrics.activePatients} / ${FACILITY_CAPACITY}`}
          subtitle={`${metrics.occupancyRate.toFixed(1)}% capacity utilized`}
          icon={BedDouble}
          tone="navy"
        />
        <StatCard
          title="Available Beds"
          value={metrics.availableRooms}
          subtitle={
            metrics.availableRooms === 0
              ? 'Facility at maximum 74-bed capacity'
              : 'Ready for immediate admission'
          }
          icon={Users}
          tone={metrics.availableRooms === 0 ? 'red' : 'blue'}
        />
        <StatCard
          title="Eligible for Discharge"
          value={metrics.dischargeEligibleCount}
          subtitle="Cleared 3+ consecutive fever-free days"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Resolved Outcomes"
          value={metrics.resolvedCount}
          subtitle={`${metrics.recoveredCount} Recovered · ${metrics.deceasedCount} Deceased`}
          icon={History}
          tone="default"
        />
      </div>

      {/* TAB 2: 74-ROOM OCCUPANCY MAP */}
      {activeTab === 'role_secondary' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `All Rooms (${FACILITY_CAPACITY})` },
                  { id: 'occupied', label: `Occupied (${metrics.activePatients})` },
                  { id: 'available', label: `Available (${metrics.availableRooms})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRoomFilter(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    roomFilter === t.id
                      ? 'bg-[#0f2342] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={wardFilter}
                onChange={(e) => setWardFilter(e.target.value as 'all' | WardName)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
              >
                <option value="all">All 4 Wards (74 Beds)</option>
                {wards.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => openAdmitModal()}
                disabled={metrics.availableRooms === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Register Patient
              </button>
            </div>
          </div>

          {wards
            .filter((w) => wardFilter === 'all' || wardFilter === w)
            .map((ward) => {
              const wardRooms = ALL_FACILITY_ROOMS.filter((r) => {
                if (r.ward !== ward) return false;
                const occ = roomOccupantMap.get(r.roomNumber);
                if (roomFilter === 'occupied' && !occ) return false;
                if (roomFilter === 'available' && occ) return false;
                return true;
              });

              const totalInWard = ALL_FACILITY_ROOMS.filter((r) => r.ward === ward).length;
              const occupiedInWard = ALL_FACILITY_ROOMS.filter(
                (r) => r.ward === ward && roomOccupantMap.has(r.roomNumber)
              ).length;

              return (
                <div key={ward} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">{ward}</h3>
                    <span className="text-xs font-semibold text-slate-500">
                      {occupiedInWard} / {totalInWard} occupied
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7">
                    {wardRooms.map((room) => {
                      const occ = roomOccupantMap.get(room.roomNumber);
                      if (occ) {
                        return (
                          <button
                            key={room.roomNumber}
                            type="button"
                            onClick={() => onSelectPatient(occ.patient.id)}
                            className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-all hover:shadow-sm ${
                              occ.isEligible
                                ? 'border-emerald-300 bg-emerald-50/70'
                                : occ.patient.severity === 'Critical'
                                  ? 'border-red-300 bg-red-50/70'
                                  : 'border-blue-200 bg-blue-50/60'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between">
                              <span className="text-xs font-bold text-slate-900">
                                {room.roomNumber}
                              </span>
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  occ.isEligible
                                    ? 'bg-emerald-500'
                                    : occ.patient.severity === 'Critical'
                                      ? 'bg-red-500'
                                      : 'bg-blue-600'
                                }`}
                              />
                            </div>
                            <span className="mt-1 w-full truncate text-[11px] font-semibold text-slate-800">
                              {occ.patient.fullName}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {occ.isEligible ? 'Eligible' : occ.patient.severity}
                            </span>
                          </button>
                        );
                      }
                      return (
                        <button
                          key={room.roomNumber}
                          type="button"
                          onClick={() => openAdmitModal(room.roomNumber)}
                          className="flex flex-col items-start rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-2.5 text-left transition-colors hover:border-blue-400 hover:bg-blue-50/40"
                          title={`Click to admit patient to ${room.roomNumber}`}
                        >
                          <span className="text-xs font-semibold text-slate-700">
                            {room.roomNumber}
                          </span>
                          <span className="mt-1 text-[11px] font-medium text-emerald-700">
                            Available
                          </span>
                          <span className="text-[10px] text-slate-400">+ Admit</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* TAB 3: DISCHARGE & OUTCOME HISTORY */}
      {activeTab === 'role_tertiary' && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All Resolved (${metrics.resolvedCount})` },
                  { id: 'discharged', label: `Recovered (${metrics.recoveredCount})` },
                  { id: 'deceased', label: `Deceased (${metrics.deceasedCount})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setHistoryFilter(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    historyFilter === t.id
                      ? 'bg-[#0f2342] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search history..."
                className="w-full rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Outcome</th>
                  <th className="px-4 py-3">Room</th>
                  <th className="px-4 py-3">Stay Duration</th>
                  <th className="px-4 py-3">Final Streak</th>
                  <th className="px-4 py-3">Processed By & Notes</th>
                  <th className="px-4 py-3 text-right">Chart</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historyPatients.map((p) => {
                  const los = p.outcomeDate
                    ? Math.max(1, daysBetweenISO(p.admissionDate, p.outcomeDate))
                    : 1;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{p.fullName}</div>
                        <div className="text-xs text-slate-500">
                          {p.mrn} · {p.age}y {p.gender}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          tone={p.status === 'discharged' ? 'emerald' : 'red'}
                          dot
                        >
                          {p.status === 'discharged' ? 'Recovered' : 'Deceased'}
                        </StatusBadge>
                        <div className="mt-1 text-[11px] text-slate-500">
                          {p.outcomeDate ? formatClinicalDate(p.outcomeDate) : '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">
                        {p.lastAssignedRoom}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        <div className="font-semibold">{los} days</div>
                        <div className="text-[11px] text-slate-400">
                          Adm {formatClinicalDate(p.admissionDate)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-800">
                        {p.finalFeverFreeStreak ?? 0} days
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 max-w-xs">
                        <div className="font-medium text-slate-800">
                          {p.outcomeProcessedBy ?? 'System'}
                        </div>
                        <div className="truncate text-[11px] text-slate-500" title={p.outcomeNotes}>
                          {p.outcomeNotes ?? '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectPatient(p.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {historyPatients.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                      No discharge or outcome records match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 1: ADMISSIONS, ROOM ASSIGNMENT & DISCHARGE PROCESSING */}
      {activeTab === 'role_primary' && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openAdmitModal()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f2342] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#16335e]"
              >
                <UserPlus className="h-4 w-4" />
                Register &amp; Admit Patient
              </button>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={eligibleOnly}
                  onChange={(e) => setEligibleOnly(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                Discharge-Eligible Only ({metrics.dischargeEligibleCount})
              </label>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search admitted patients..."
                className="w-full rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Assigned Room</th>
                  <th className="px-4 py-3">Admitted</th>
                  <th className="px-4 py-3">Discharge Eligibility</th>
                  <th className="px-4 py-3 text-right">Administrative Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAdmitted.map(({ patient, streak }) => (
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
                        {patient.mrn} · {patient.age}y {patient.gender} · {patient.diagnosis}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-md bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-bold text-blue-800">
                        {patient.roomNumber}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{formatClinicalDate(patient.admissionDate)}</div>
                      <div className="text-[11px] text-slate-400">
                        {Math.max(1, daysBetweenISO(patient.admissionDate, todayISO) + 1)} day(s)
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      {streak.isEligible ? (
                        <div>
                          <StatusBadge tone="emerald" dot>
                            Eligible ({streak.consecutiveDays}/3 days)
                          </StatusBadge>
                          <div className="mt-1 text-[11px] text-emerald-700">
                            Ready for discharge
                          </div>
                        </div>
                      ) : (
                        <div>
                          <StatusBadge tone={streak.hasFeverToday ? 'red' : 'amber'} dot>
                            Not Eligible ({streak.consecutiveDays}/3)
                          </StatusBadge>
                          <div
                            className="mt-1 text-[11px] text-slate-500 max-w-52 truncate"
                            title={streak.reason}
                          >
                            {streak.reason}
                          </div>
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setReassignPatientId(patient.id);
                            setTargetRoom(availableRoomsList[0] ?? '');
                            setReassignError(null);
                          }}
                          disabled={availableRoomsList.length === 0}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" />
                          Room
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setOutcomeModal({ patientId: patient.id, type: 'discharged' });
                            setOutcomeNotes(
                              `Cleared quarantine protocol after ${streak.consecutiveDays} consecutive fever-free days.`
                            );
                            setOutcomeError(null);
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                            streak.isEligible
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'border border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                          title={
                            streak.isEligible
                              ? 'Process eligible recovery discharge'
                              : 'Blocked until 3 consecutive fever-free days are completed'
                          }
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          Discharge
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setOutcomeModal({ patientId: patient.id, type: 'deceased' });
                            setOutcomeNotes('');
                            setOutcomeError(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                          title="Record deceased outcome"
                        >
                          <HeartPulse className="h-3.5 w-3.5" />
                          Deceased
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectPatient(patient.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredAdmitted.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                      No admitted patients match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Register & Admit Patient Modal */}
      {admitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Register &amp; Admit Patient
                </h3>
                <p className="text-xs text-slate-500">
                  Bed availability: {metrics.availableRooms} of {FACILITY_CAPACITY} rooms open
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdmitModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAdmitSubmit} className="space-y-4 p-5">
              {metrics.availableRooms === 0 && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                  Facility is at maximum capacity (74/74 beds). Process a discharge before
                  admitting a new patient.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Patient Full Name *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setAdmitError(null);
                  }}
                  placeholder="e.g., Jordan Vance"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Age *</label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={age}
                    onChange={(e) => {
                      setAge(e.target.value);
                      setAdmitError(null);
                    }}
                    placeholder="38"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Gender *</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'Female' | 'Male' | 'Other')}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Severity *</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as Patient['severity'])}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Stable">Stable</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Contact Phone *
                  </label>
                  <input
                    type="text"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+1 (555) 210-3344"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Emergency Contact *
                  </label>
                  <input
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="Name · Phone"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Assign Quarantine Room *
                  </label>
                  <select
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
                    required
                  >
                    {availableRoomsList.length === 0 ? (
                      <option value="">No rooms available</option>
                    ) : (
                      availableRoomsList.map((r) => (
                        <option key={r} value={r}>
                          Room {r}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Admission Date *
                  </label>
                  <input
                    type="date"
                    max={todayISO}
                    value={admissionDate}
                    onChange={(e) => setAdmissionDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Initial Diagnosis / Admission Notes *
                </label>
                <input
                  type="text"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="e.g., Symptomatic respiratory isolation"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  required
                />
              </div>

              {admitError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {admitError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setAdmitModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={metrics.availableRooms === 0}
                  className="rounded-lg bg-[#0f2342] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16335e] disabled:bg-slate-300"
                >
                  Confirm Admission
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reassign Room Modal */}
      {reassignPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Reassign Room</h3>
                <p className="text-xs text-slate-500">
                  {reassignPatient.fullName} (Current: {reassignPatient.roomNumber})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReassignPatientId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleReassignSubmit} className="space-y-4 p-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Select Target Available Room
                </label>
                <select
                  value={targetRoom}
                  onChange={(e) => {
                    setTargetRoom(e.target.value);
                    setReassignError(null);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {availableRoomsList.map((r) => (
                    <option key={r} value={r}>
                      Room {r}
                    </option>
                  ))}
                </select>
              </div>

              {reassignError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {reassignError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setReassignPatientId(null)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Transfer Bed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Discharge / Deceased Outcome Modal */}
      {outcomeModal && outcomePatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {outcomeModal.type === 'discharged'
                    ? 'Process Patient Discharge'
                    : 'Record Deceased Outcome'}
                </h3>
                <p className="text-xs text-slate-500">
                  {outcomePatient.fullName} · Room {outcomePatient.roomNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOutcomeModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleOutcomeSubmit} className="space-y-4 p-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {outcomeModal.type === 'discharged'
                    ? 'Discharge Notes'
                    : 'Clinical Cause / Mortality Notes *'}
                </label>
                <textarea
                  rows={3}
                  value={outcomeNotes}
                  onChange={(e) => {
                    setOutcomeNotes(e.target.value);
                    setOutcomeError(null);
                  }}
                  placeholder={
                    outcomeModal.type === 'discharged'
                      ? 'Discharge instructions and follow-up...'
                      : 'Document clinical cause and time of death...'
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  required={outcomeModal.type === 'deceased'}
                />
              </div>

              {outcomeError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {outcomeError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setOutcomeModal(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`rounded-lg px-4 py-2 text-xs font-semibold text-white ${
                    outcomeModal.type === 'discharged'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {outcomeModal.type === 'discharged'
                    ? 'Confirm Discharge'
                    : 'Confirm Mortality Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
