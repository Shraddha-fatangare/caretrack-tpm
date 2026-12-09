import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AuditActionType,
  AuditLogEntry,
  CareTrackState,
  DoctorVisit,
  FACILITY_CAPACITY,
  FacilityMetrics,
  Gender,
  Patient,
  ROLE_META,
  TemperatureRecord,
  TreatmentNote,
  UserRole,
} from '../types/caretrack';
import { createInitialSeedData } from '../data/seedData';
import {
  AdmissionInput,
  ALL_FACILITY_ROOMS,
  calculateFacilityMetrics,
  calculateFeverFreeStreak,
  isFeverTemperature,
  validatePatientAdmission,
  validateTemperatureInput,
} from '../utils/clinicalRules';
import { toLocalDateISO } from '../utils/dateUtils';

const STORAGE_KEY = 'caretrack_tpm_state_v2';
const ROLE_STORAGE_KEY = 'caretrack_tpm_active_role_v1';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

interface CareTrackContextValue {
  state: CareTrackState;
  activeRole: UserRole;
  setActiveRole: (role: UserRole) => void;
  todayISO: string;
  metrics: FacilityMetrics;
  availableRoomsList: string[];
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (toast: Omit<ToastMessage, 'id'>) => void;

  // Clinical & Administrative Actions
  recordTemperature: (params: {
    patientId: string;
    rawTemp: string;
    date: string;
    notes?: string;
  }) => ActionResult;

  completeDoctorVisit: (params: {
    patientId: string;
    date: string;
    visitType: 'routine' | 'emergency_override';
    overrideReason?: string;
    clinicalSummary?: string;
  }) => ActionResult;

  addTreatmentNote: (params: {
    patientId: string;
    category: TreatmentNote['category'];
    note: string;
  }) => ActionResult;

  admitPatient: (input: AdmissionInput & { severity: Patient['severity'] }) => ActionResult;

  reassignRoom: (params: { patientId: string; newRoomNumber: string }) => ActionResult;

  processDischarge: (params: { patientId: string; notes?: string }) => ActionResult;

  recordDeceased: (params: { patientId: string; notes: string }) => ActionResult;

  updateFeverThreshold: (newThresholdC: number) => ActionResult;

  resetDemoData: () => void;
}

const CareTrackContext = createContext<CareTrackContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function loadInitialState(): CareTrackState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CareTrackState;
      if (
        parsed &&
        Array.isArray(parsed.patients) &&
        Array.isArray(parsed.temperatureRecords) &&
        Array.isArray(parsed.doctorVisits) &&
        parsed.settings &&
        typeof parsed.settings.feverThresholdC === 'number'
      ) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed data if storage is unavailable or corrupted
  }
  return createInitialSeedData();
}

function loadInitialRole(): UserRole {
  try {
    const saved = localStorage.getItem(ROLE_STORAGE_KEY);
    if (saved === 'nurse' || saved === 'doctor' || saved === 'admin' || saved === 'management') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'nurse';
}

export const CareTrackProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<CareTrackState>(loadInitialState);
  const [activeRole, setActiveRoleState] = useState<UserRole>(loadInitialRole);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const todayISO = toLocalDateISO();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const setActiveRole = useCallback((role: UserRole) => {
    setActiveRoleState(role);
    try {
      localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {
      // ignore
    }
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const createAuditEntry = useCallback(
    (
      action: AuditActionType,
      details: string,
      patient?: { id: string; fullName: string }
    ): AuditLogEntry => ({
      id: makeId('aud'),
      timestamp: new Date().toISOString(),
      actorRole: activeRole,
      actorName: ROLE_META[activeRole].defaultUser,
      action,
      patientId: patient?.id,
      patientName: patient?.fullName,
      details,
    }),
    [activeRole]
  );

  const metrics = useMemo(
    () =>
      calculateFacilityMetrics(
        state.patients,
        state.temperatureRecords,
        state.doctorVisits,
        state.settings,
        todayISO
      ),
    [state.patients, state.temperatureRecords, state.doctorVisits, state.settings, todayISO]
  );

  const availableRoomsList = useMemo(() => {
    const occupied = new Set(
      state.patients
        .filter((p) => p.status === 'admitted' && p.roomNumber)
        .map((p) => p.roomNumber as string)
    );
    return ALL_FACILITY_ROOMS.map((r) => r.roomNumber).filter((room) => !occupied.has(room));
  }, [state.patients]);

  const recordTemperature = useCallback(
    ({
      patientId,
      rawTemp,
      date,
      notes,
    }: {
      patientId: string;
      rawTemp: string;
      date: string;
      notes?: string;
    }): ActionResult => {
      const patient = state.patients.find((p) => p.id === patientId && p.status === 'admitted');
      if (!patient) {
        return { ok: false, error: 'Only currently admitted patients can receive temperature readings.' };
      }

      const existing = state.temperatureRecords.filter((r) => r.patientId === patientId);
      const validation = validateTemperatureInput(rawTemp, date, existing, patient.admissionDate);
      if (!validation.valid || validation.value === undefined) {
        return { ok: false, error: validation.error || 'Invalid temperature input.' };
      }

      const tempC = validation.value;
      const isFever = isFeverTemperature(tempC, state.settings.feverThresholdC);
      const newRecord: TemperatureRecord = {
        id: makeId('temp'),
        patientId,
        date,
        temperatureC: tempC,
        recordedAt: new Date().toISOString(),
        recordedBy: ROLE_META[activeRole].defaultUser,
        notes: notes?.trim() || undefined,
      };

      const audit = createAuditEntry(
        'TEMPERATURE_RECORDED',
        `Recorded ${tempC.toFixed(1)}°C for ${date} (${isFever ? `FEVER >= ${state.settings.feverThresholdC.toFixed(1)}°C` : 'Normal / Afebrile'}).`,
        patient
      );

      setState((prev) => ({
        ...prev,
        temperatureRecords: [...prev.temperatureRecords, newRecord],
        auditLogs: [audit, ...prev.auditLogs],
      }));

      notify({
        type: isFever ? 'warning' : 'success',
        title: `Temperature recorded: ${tempC.toFixed(1)}°C`,
        description: isFever
          ? `${patient.fullName} flagged with fever (>= ${state.settings.feverThresholdC.toFixed(1)}°C). Fever-free counter reset.`
          : `${patient.fullName} recorded afebrile for ${date}.`,
      });

      return { ok: true };
    },
    [state.patients, state.temperatureRecords, state.settings.feverThresholdC, activeRole, createAuditEntry, notify]
  );

  const completeDoctorVisit = useCallback(
    ({
      patientId,
      date,
      visitType,
      overrideReason,
      clinicalSummary,
    }: {
      patientId: string;
      date: string;
      visitType: 'routine' | 'emergency_override';
      overrideReason?: string;
      clinicalSummary?: string;
    }): ActionResult => {
      const patient = state.patients.find((p) => p.id === patientId && p.status === 'admitted');
      if (!patient) {
        return { ok: false, error: 'Patient is not currently admitted.' };
      }

      const existingToday = state.doctorVisits.filter(
        (v) => v.patientId === patientId && v.date === date
      );

      if (visitType === 'routine' && existingToday.length > 0) {
        return {
          ok: false,
          error: `Daily doctor visit already completed on ${date}. Use Emergency Visit Override with a reason if an urgent repeat evaluation is needed.`,
        };
      }

      if (visitType === 'emergency_override' && (!overrideReason || overrideReason.trim().length < 5)) {
        return {
          ok: false,
          error: 'An emergency visit override requires a clear clinical reason (at least 5 characters).',
        };
      }

      const newVisit: DoctorVisit = {
        id: makeId('visit'),
        patientId,
        date,
        visitedAt: new Date().toISOString(),
        doctorName: ROLE_META[activeRole].defaultUser,
        visitType,
        overrideReason: visitType === 'emergency_override' ? overrideReason?.trim() : undefined,
        clinicalSummary: clinicalSummary?.trim() || undefined,
      };

      const audit = createAuditEntry(
        visitType === 'emergency_override' ? 'EMERGENCY_VISIT_OVERRIDE' : 'DOCTOR_VISIT_COMPLETED',
        visitType === 'emergency_override'
          ? `Emergency visit override in Room ${patient.roomNumber}. Reason: ${overrideReason?.trim()}`
          : `Completed routine daily doctor visit in Room ${patient.roomNumber}.`,
        patient
      );

      setState((prev) => ({
        ...prev,
        doctorVisits: [...prev.doctorVisits, newVisit],
        auditLogs: [audit, ...prev.auditLogs],
      }));

      notify({
        type: visitType === 'emergency_override' ? 'warning' : 'success',
        title:
          visitType === 'emergency_override'
            ? 'Emergency Override Logged'
            : 'Daily Doctor Visit Completed',
        description: `${patient.fullName} (Room ${patient.roomNumber})`,
      });

      return { ok: true };
    },
    [state.patients, state.doctorVisits, activeRole, createAuditEntry, notify]
  );

  const addTreatmentNote = useCallback(
    ({
      patientId,
      category,
      note,
    }: {
      patientId: string;
      category: TreatmentNote['category'];
      note: string;
    }): ActionResult => {
      const patient = state.patients.find((p) => p.id === patientId);
      if (!patient) {
        return { ok: false, error: 'Patient record not found.' };
      }
      if (!note.trim() || note.trim().length < 4) {
        return { ok: false, error: 'Treatment note must be at least 4 characters long.' };
      }

      const newNote: TreatmentNote = {
        id: makeId('note'),
        patientId,
        createdAt: new Date().toISOString(),
        authorName: ROLE_META[activeRole].defaultUser,
        authorRole: activeRole,
        category,
        note: note.trim(),
      };

      const audit = createAuditEntry(
        'TREATMENT_NOTE_ADDED',
        `Added ${category} note: "${note.trim().slice(0, 80)}${note.trim().length > 80 ? '...' : ''}"`,
        patient
      );

      setState((prev) => ({
        ...prev,
        treatmentNotes: [newNote, ...prev.treatmentNotes],
        auditLogs: [audit, ...prev.auditLogs],
      }));

      notify({
        type: 'success',
        title: 'Treatment note saved',
        description: `${category} added for ${patient.fullName}.`,
      });

      return { ok: true };
    },
    [state.patients, activeRole, createAuditEntry, notify]
  );

  const admitPatient = useCallback(
    (input: AdmissionInput & { severity: Patient['severity'] }): ActionResult => {
      const validation = validatePatientAdmission(input, state.patients);
      if (!validation.valid || validation.ageNum === undefined) {
        return { ok: false, error: validation.error || 'Invalid admission details.' };
      }

      const nextSeq = state.patients.length + 101;
      const newPatient: Patient = {
        id: makeId('pat'),
        mrn: `CT-2026-${String(nextSeq).padStart(4, '0')}`,
        fullName: input.fullName.trim(),
        age: validation.ageNum,
        gender: input.gender as Gender,
        contactPhone: input.contactPhone.trim(),
        emergencyContact: input.emergencyContact.trim(),
        roomNumber: input.roomNumber,
        lastAssignedRoom: input.roomNumber,
        admissionDate: input.admissionDate,
        admissionTimestamp: new Date().toISOString(),
        diagnosis: input.diagnosis.trim(),
        severity: input.severity,
        status: 'admitted',
      };

      const audit = createAuditEntry(
        'PATIENT_ADMITTED',
        `Admitted to Room ${input.roomNumber} (${newPatient.mrn}). Diagnosis: ${newPatient.diagnosis}`,
        newPatient
      );

      setState((prev) => ({
        ...prev,
        patients: [newPatient, ...prev.patients],
        auditLogs: [audit, ...prev.auditLogs],
      }));

      notify({
        type: 'success',
        title: 'Patient admitted',
        description: `${newPatient.fullName} assigned to Room ${newPatient.roomNumber}.`,
      });

      return { ok: true };
    },
    [state.patients, createAuditEntry, notify]
  );

  const reassignRoom = useCallback(
    ({ patientId, newRoomNumber }: { patientId: string; newRoomNumber: string }): ActionResult => {
      const patient = state.patients.find((p) => p.id === patientId && p.status === 'admitted');
      if (!patient) {
        return { ok: false, error: 'Only admitted patients can be reassigned to another room.' };
      }
      if (!newRoomNumber) {
        return { ok: false, error: 'Select a target room.' };
      }
      if (patient.roomNumber === newRoomNumber) {
        return { ok: false, error: `Patient is already assigned to Room ${newRoomNumber}.` };
      }
      const roomValid = ALL_FACILITY_ROOMS.some((r) => r.roomNumber === newRoomNumber);
      if (!roomValid) {
        return { ok: false, error: `Room ${newRoomNumber} is invalid.` };
      }
      const roomTaken = state.patients.some(
        (p) => p.status === 'admitted' && p.roomNumber === newRoomNumber
      );
      if (roomTaken) {
        return { ok: false, error: `Room ${newRoomNumber} is already occupied.` };
      }

      const oldRoom = patient.roomNumber;
      const audit = createAuditEntry(
        'ROOM_ASSIGNED',
        `Transferred from Room ${oldRoom ?? 'Unassigned'} to Room ${newRoomNumber}.`,
        patient
      );

      setState((prev) => ({
        ...prev,
        patients: prev.patients.map((p) =>
          p.id === patientId
            ? { ...p, roomNumber: newRoomNumber, lastAssignedRoom: newRoomNumber }
            : p
        ),
        auditLogs: [audit, ...prev.auditLogs],
      }));

      notify({
        type: 'info',
        title: 'Room reassigned',
        description: `${patient.fullName} moved from ${oldRoom} to ${newRoomNumber}.`,
      });

      return { ok: true };
    },
    [state.patients, createAuditEntry, notify]
  );

  const processDischarge = useCallback(
    ({ patientId, notes }: { patientId: string; notes?: string }): ActionResult => {
      const patient = state.patients.find((p) => p.id === patientId && p.status === 'admitted');
      if (!patient) {
        return { ok: false, error: 'Only currently admitted patients can be discharged.' };
      }

      const pTemps = state.temperatureRecords.filter((t) => t.patientId === patientId);
      const streak = calculateFeverFreeStreak(pTemps, state.settings.feverThresholdC, todayISO);
      if (!streak.isEligible) {
        return {
          ok: false,
          error: `Discharge blocked: ${patient.fullName} has ${streak.consecutiveDays} consecutive fever-free ${streak.consecutiveDays === 1 ? 'day' : 'days'} — 3 complete consecutive days required (${streak.reason}).`,
        };
      }

      const freedRoom = patient.roomNumber ?? patient.lastAssignedRoom;
      const audit = createAuditEntry(
        'PATIENT_DISCHARGED',
        `Discharged (Recovered) from Room ${freedRoom} after ${streak.consecutiveDays} consecutive fever-free days.`,
        patient
      );

      setState((prev) => ({
        ...prev,
        patients: prev.patients.map((p) =>
          p.id === patientId
            ? {
                ...p,
                status: 'discharged',
                roomNumber: null,
                outcomeDate: todayISO,
                outcomeTimestamp: new Date().toISOString(),
                outcomeProcessedBy: ROLE_META[activeRole].defaultUser,
                outcomeNotes:
                  notes?.trim() ||
                  `Cleared protocol after ${streak.consecutiveDays} consecutive fever-free days.`,
                finalFeverFreeStreak: streak.consecutiveDays,
              }
            : p
        ),
        auditLogs: [audit, ...prev.auditLogs],
      }));

      notify({
        type: 'success',
        title: 'Patient discharged (Recovered)',
        description: `${patient.fullName} discharged. Room ${freedRoom} is now available.`,
      });

      return { ok: true };
    },
    [state.patients, state.temperatureRecords, state.settings.feverThresholdC, todayISO, activeRole, createAuditEntry, notify]
  );

  const recordDeceased = useCallback(
    ({ patientId, notes }: { patientId: string; notes: string }): ActionResult => {
      const patient = state.patients.find((p) => p.id === patientId && p.status === 'admitted');
      if (!patient) {
        return { ok: false, error: 'Patient is not currently admitted.' };
      }
      if (!notes.trim() || notes.trim().length < 5) {
        return { ok: false, error: 'Please provide clinical cause / mortality documentation (min 5 chars).' };
      }

      const freedRoom = patient.roomNumber ?? patient.lastAssignedRoom;
      const pTemps = state.temperatureRecords.filter((t) => t.patientId === patientId);
      const streak = calculateFeverFreeStreak(pTemps, state.settings.feverThresholdC, todayISO);

      const audit = createAuditEntry(
        'PATIENT_DECEASED',
        `Mortality outcome recorded in Room ${freedRoom}. Notes: ${notes.trim()}`,
        patient
      );

      setState((prev) => ({
        ...prev,
        patients: prev.patients.map((p) =>
          p.id === patientId
            ? {
                ...p,
                status: 'deceased',
                roomNumber: null,
                outcomeDate: todayISO,
                outcomeTimestamp: new Date().toISOString(),
                outcomeProcessedBy: ROLE_META[activeRole].defaultUser,
                outcomeNotes: notes.trim(),
                finalFeverFreeStreak: streak.consecutiveDays,
              }
            : p
        ),
        auditLogs: [audit, ...prev.auditLogs],
      }));

      notify({
        type: 'warning',
        title: 'Patient outcome recorded (Deceased)',
        description: `${patient.fullName} recorded deceased. Room ${freedRoom} freed.`,
      });

      return { ok: true };
    },
    [state.patients, state.temperatureRecords, state.settings.feverThresholdC, todayISO, activeRole, createAuditEntry, notify]
  );

  const updateFeverThreshold = useCallback(
    (newThresholdC: number): ActionResult => {
      if (Number.isNaN(newThresholdC) || newThresholdC < 36.5 || newThresholdC > 40.5) {
        return {
          ok: false,
          error: 'Fever threshold must be between 36.5°C and 40.5°C.',
        };
      }
      const rounded = Math.round(newThresholdC * 10) / 10;
      const prevThreshold = state.settings.feverThresholdC;
      const audit = createAuditEntry(
        'SETTINGS_UPDATED',
        `Updated facility fever threshold from ${prevThreshold.toFixed(1)}°C to ${rounded.toFixed(1)}°C.`
      );

      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          feverThresholdC: rounded,
        },
        auditLogs: [audit, ...prev.auditLogs],
      }));

      notify({
        type: 'info',
        title: `Fever threshold updated to ${rounded.toFixed(1)}°C`,
        description: 'All patient fever-free streaks and discharge eligibility recalculated.',
      });

      return { ok: true };
    },
    [state.settings.feverThresholdC, createAuditEntry, notify]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialSeedData(todayISO);
    const audit = createAuditEntry(
      'DEMO_DATA_RESET',
      `Reset facility dataset to clean sample state (${FACILITY_CAPACITY}-bed capacity).`
    );
    setState({
      ...fresh,
      auditLogs: [audit, ...fresh.auditLogs],
    });
    notify({
      type: 'info',
      title: 'Demo dataset restored',
      description: 'Sample patients, vitals, visits, and audit history reset.',
    });
  }, [todayISO, createAuditEntry, notify]);

  const value: CareTrackContextValue = {
    state,
    activeRole,
    setActiveRole,
    todayISO,
    metrics,
    availableRoomsList,
    toasts,
    dismissToast,
    notify,
    recordTemperature,
    completeDoctorVisit,
    addTreatmentNote,
    admitPatient,
    reassignRoom,
    processDischarge,
    recordDeceased,
    updateFeverThreshold,
    resetDemoData,
  };

  return <CareTrackContext.Provider value={value}>{children}</CareTrackContext.Provider>;
};

export function useCareTrack(): CareTrackContextValue {
  const ctx = useContext(CareTrackContext);
  if (!ctx) {
    throw new Error('useCareTrack must be used inside CareTrackProvider');
  }
  return ctx;
}
