export const FACILITY_CAPACITY = 74;
export const DEFAULT_FEVER_THRESHOLD_C = 38.0;
export const REQUIRED_FEVER_FREE_DAYS = 3;
export const EXPECTED_MORTALITY_RATE = 15;
export const EXPECTED_SURVIVAL_RATE = 85;

export type UserRole = 'nurse' | 'doctor' | 'admin' | 'management';

export type PatientStatus = 'admitted' | 'discharged' | 'deceased';

export type Gender = 'Female' | 'Male' | 'Other';

export type WardName =
  | 'Ward A · General'
  | 'Ward B · General'
  | 'Ward C · Observation'
  | 'Ward D · High-Acuity';

export interface RoomDefinition {
  roomNumber: string;
  ward: WardName;
  bedLabel: string;
}

export interface TemperatureRecord {
  id: string;
  patientId: string;
  date: string; // YYYY-MM-DD local calendar date
  temperatureC: number;
  recordedAt: string; // ISO timestamp
  recordedBy: string;
  notes?: string;
}

export interface DoctorVisit {
  id: string;
  patientId: string;
  date: string; // YYYY-MM-DD local calendar date
  visitedAt: string; // ISO timestamp
  doctorName: string;
  visitType: 'routine' | 'emergency_override';
  overrideReason?: string;
  clinicalSummary?: string;
}

export interface TreatmentNote {
  id: string;
  patientId: string;
  createdAt: string; // ISO timestamp
  authorName: string;
  authorRole: UserRole;
  category: 'Clinical Observation' | 'Medication' | 'Lab / Vitals' | 'Care Plan';
  note: string;
}

export interface Patient {
  id: string;
  mrn: string; // Medical Record Number e.g. CT-2026-001
  fullName: string;
  age: number;
  gender: Gender;
  contactPhone: string;
  emergencyContact: string;
  roomNumber: string | null; // null once discharged or deceased
  lastAssignedRoom: string;
  admissionDate: string; // YYYY-MM-DD
  admissionTimestamp: string; // ISO timestamp
  diagnosis: string;
  severity: 'Stable' | 'Moderate' | 'Critical';
  status: PatientStatus;
  outcomeDate?: string; // YYYY-MM-DD when discharged or deceased
  outcomeTimestamp?: string; // ISO timestamp
  outcomeProcessedBy?: string;
  outcomeNotes?: string;
  finalFeverFreeStreak?: number;
}

export type AuditActionType =
  | 'PATIENT_ADMITTED'
  | 'ROOM_ASSIGNED'
  | 'TEMPERATURE_RECORDED'
  | 'DOCTOR_VISIT_COMPLETED'
  | 'EMERGENCY_VISIT_OVERRIDE'
  | 'TREATMENT_NOTE_ADDED'
  | 'PATIENT_DISCHARGED'
  | 'PATIENT_DECEASED'
  | 'SETTINGS_UPDATED'
  | 'DEMO_DATA_RESET';

export interface AuditLogEntry {
  id: string;
  timestamp: string; // ISO timestamp
  actorRole: UserRole;
  actorName: string;
  action: AuditActionType;
  patientId?: string;
  patientName?: string;
  details: string;
}

export interface FacilitySettings {
  feverThresholdC: number;
  facilityName: string;
}

export interface CareTrackState {
  patients: Patient[];
  temperatureRecords: TemperatureRecord[];
  doctorVisits: DoctorVisit[];
  treatmentNotes: TreatmentNote[];
  auditLogs: AuditLogEntry[];
  settings: FacilitySettings;
}

export interface FeverStreakResult {
  consecutiveDays: number;
  isEligible: boolean;
  hasFeverToday: boolean;
  lastRecordedDate: string | null;
  lastTemperatureC: number | null;
  hasGapBreakingStreak: boolean;
  streakDates: string[];
  reason: string;
}

export interface FacilityMetrics {
  capacity: number;
  totalAdmissions: number;
  activePatients: number;
  availableRooms: number;
  occupancyRate: number;
  recoveredCount: number;
  deceasedCount: number;
  resolvedCount: number;
  mortalityRate: number;
  survivalRate: number;
  overallCaseFatalityRate: number;
  isMortalityAlertActive: boolean;
  dischargeEligibleCount: number;
  pendingTempCount: number;
  completedTempCount: number;
  pendingVisitCount: number;
  completedVisitCount: number;
  feverCasesTodayCount: number;
}

export const ROLE_META: Record<
  UserRole,
  {
    label: string;
    shortTitle: string;
    defaultUser: string;
    description: string;
  }
> = {
  nurse: {
    label: 'Nurse',
    shortTitle: 'Nursing Station',
    defaultUser: 'RN Elena Rostova',
    description: 'Daily temperature checks, fever monitoring & history',
  },
  doctor: {
    label: 'Doctor',
    shortTitle: 'Attending Physician',
    defaultUser: 'Dr. Marcus Vance',
    description: 'Daily clinical rounds, treatment notes & emergency overrides',
  },
  admin: {
    label: 'Admin',
    shortTitle: 'Admissions & Bed Control',
    defaultUser: 'Sarah Chen (Admin)',
    description: 'Patient registration, 74-bed assignment & eligible discharges',
  },
  management: {
    label: 'Management',
    shortTitle: 'Facility Director',
    defaultUser: 'Director David Park',
    description: 'Capacity KPIs, survival/mortality analytics & alerts',
  },
};
