import React, { useMemo } from 'react';
import {
  Activity,
  BedDouble,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Phone,
  ShieldAlert,
  Stethoscope,
  Thermometer,
  X,
} from 'lucide-react';
import { useCareTrack } from '../../store/CareTrackContext';
import { calculateFeverFreeStreak, isFeverTemperature } from '../../utils/clinicalRules';
import { formatClinicalDate, formatTimestamp } from '../../utils/dateUtils';
import { StatusBadge } from './StatusBadge';
import { TemperatureChart } from './TemperatureChart';

interface PatientDetailModalProps {
  patientId: string | null;
  onClose: () => void;
}

export const PatientDetailModal: React.FC<PatientDetailModalProps> = ({
  patientId,
  onClose,
}) => {
  const { state, todayISO } = useCareTrack();

  const patient = useMemo(
    () => state.patients.find((p) => p.id === patientId) ?? null,
    [state.patients, patientId]
  );

  const temps = useMemo(
    () =>
      patient
        ? state.temperatureRecords
            .filter((t) => t.patientId === patient.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [state.temperatureRecords, patient]
  );

  const visits = useMemo(
    () =>
      patient
        ? state.doctorVisits
            .filter((v) => v.patientId === patient.id)
            .sort((a, b) => b.visitedAt.localeCompare(a.visitedAt))
        : [],
    [state.doctorVisits, patient]
  );

  const notes = useMemo(
    () =>
      patient
        ? state.treatmentNotes
            .filter((n) => n.patientId === patient.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [state.treatmentNotes, patient]
  );

  if (!patient) return null;

  const streak = calculateFeverFreeStreak(
    temps,
    state.settings.feverThresholdC,
    todayISO
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-[#0f2342] px-5 py-4 text-white">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-white/15 px-2 py-0.5 text-xs font-semibold tracking-wide text-blue-100">
                {patient.mrn}
              </span>
              <span className="rounded bg-blue-500/30 px-2 py-0.5 text-xs font-medium text-blue-100">
                Room {patient.roomNumber ?? `${patient.lastAssignedRoom} (Vacated)`}
              </span>
              <StatusBadge
                tone={
                  patient.status === 'admitted'
                    ? patient.severity === 'Critical'
                      ? 'red'
                      : patient.severity === 'Moderate'
                        ? 'amber'
                        : 'blue'
                    : patient.status === 'discharged'
                      ? 'emerald'
                      : 'red'
                }
              >
                {patient.status === 'admitted'
                  ? `Admitted · ${patient.severity}`
                  : patient.status === 'discharged'
                    ? 'Recovered / Discharged'
                    : 'Deceased'}
              </StatusBadge>
            </div>
            <h2 className="mt-2 text-xl font-bold">{patient.fullName}</h2>
            <p className="mt-0.5 text-xs text-slate-300">
              {patient.age} yrs · {patient.gender} · Admitted {formatClinicalDate(patient.admissionDate)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close patient details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* Clinical Summary Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Activity className="h-3.5 w-3.5 text-blue-600" />
                Diagnosis & Contact
              </div>
              <p className="mt-1.5 text-sm font-medium text-slate-900">{patient.diagnosis}</p>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
                <Phone className="h-3 w-3 text-slate-400" />
                {patient.contactPhone}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">ICE: {patient.emergencyContact}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Thermometer className="h-3.5 w-3.5 text-blue-600" />
                Fever-Free Streak (Date-Based)
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-2xl font-bold text-slate-900">
                  {streak.consecutiveDays}
                </span>
                <span className="text-xs font-medium text-slate-500">/ 3 consecutive days</span>
                {streak.isEligible ? (
                  <StatusBadge tone="emerald">Discharge Eligible</StatusBadge>
                ) : (
                  <StatusBadge tone={streak.hasFeverToday ? 'red' : 'amber'}>
                    Ineligible
                  </StatusBadge>
                )}
              </div>
              <p className="mt-1.5 text-xs text-slate-600">{streak.reason}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <BedDouble className="h-3.5 w-3.5 text-blue-600" />
                Room & Outcome Status
              </div>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                {patient.roomNumber ? `Assigned: ${patient.roomNumber}` : `Last Room: ${patient.lastAssignedRoom}`}
              </p>
              {patient.outcomeDate ? (
                <p className="mt-1 text-xs text-slate-600">
                  Outcome on {formatClinicalDate(patient.outcomeDate)}: {patient.outcomeNotes}
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  Daily requirement: 1 temp check + 1 doctor visit.
                </p>
              )}
            </div>
          </div>

          {/* Temperature Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Thermometer className="h-4 w-4 text-blue-700" />
                Temperature Trend (°C)
              </h3>
              <span className="text-xs text-slate-500">
                Fever threshold: {state.settings.feverThresholdC.toFixed(1)}°C
              </span>
            </div>
            <TemperatureChart
              records={temps}
              feverThresholdC={state.settings.feverThresholdC}
            />
          </div>

          {/* Temperature Log + Doctor Visits */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Calendar className="h-4 w-4 text-blue-700" />
                Temperature History ({temps.length})
              </h3>
              {temps.length === 0 ? (
                <p className="text-xs text-slate-500">No temperature recordings yet.</p>
              ) : (
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                  {temps.map((rec) => {
                    const fever = isFeverTemperature(
                      rec.temperatureC,
                      state.settings.feverThresholdC
                    );
                    return (
                      <div key={rec.id} className="flex items-start justify-between gap-2 py-2.5">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-900">
                              {formatClinicalDate(rec.date)}
                            </span>
                            <StatusBadge tone={fever ? 'red' : 'emerald'}>
                              {rec.temperatureC.toFixed(1)}°C · {fever ? 'Fever' : 'Normal'}
                            </StatusBadge>
                          </div>
                          {rec.notes && (
                            <p className="mt-1 text-xs text-slate-600">{rec.notes}</p>
                          )}
                        </div>
                        <div className="text-right text-[11px] text-slate-400">
                          <div>{rec.recordedBy}</div>
                          <div>{formatTimestamp(rec.recordedAt)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Stethoscope className="h-4 w-4 text-blue-700" />
                Doctor Visits ({visits.length})
              </h3>
              {visits.length === 0 ? (
                <p className="text-xs text-slate-500">No doctor visits logged yet.</p>
              ) : (
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                  {visits.map((v) => (
                    <div key={v.id} className="py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {v.visitType === 'emergency_override' ? (
                            <StatusBadge tone="amber">
                              <ShieldAlert className="h-3 w-3" />
                              Emergency Override
                            </StatusBadge>
                          ) : (
                            <StatusBadge tone="blue">
                              <CheckCircle2 className="h-3 w-3" />
                              Routine Visit
                            </StatusBadge>
                          )}
                          <span className="text-xs font-medium text-slate-700">
                            {formatClinicalDate(v.date)}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {formatTimestamp(v.visitedAt)}
                        </span>
                      </div>
                      {v.overrideReason && (
                        <p className="mt-1 rounded bg-amber-50 px-2 py-1 text-xs text-amber-900">
                          <span className="font-semibold">Override Reason:</span> {v.overrideReason}
                        </p>
                      )}
                      {v.clinicalSummary && (
                        <p className="mt-1 text-xs text-slate-600">{v.clinicalSummary}</p>
                      )}
                      <p className="mt-0.5 text-[11px] text-slate-400">{v.doctorName}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Treatment Notes */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ClipboardList className="h-4 w-4 text-blue-700" />
              Treatment Notes ({notes.length})
            </h3>
            {notes.length === 0 ? (
              <p className="text-xs text-slate-500">No treatment notes recorded for this patient.</p>
            ) : (
              <div className="space-y-2.5">
                {notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge tone="navy">{n.category}</StatusBadge>
                      <span className="text-[11px] text-slate-500">
                        {n.authorName} · {formatTimestamp(n.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">{n.note}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
