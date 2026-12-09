import {
  DoctorVisit,
  EXPECTED_MORTALITY_RATE,
  FACILITY_CAPACITY,
  FacilityMetrics,
  FacilitySettings,
  FeverStreakResult,
  Patient,
  REQUIRED_FEVER_FREE_DAYS,
  RoomDefinition,
  TemperatureRecord,
  WardName,
} from '../types/caretrack';
import { daysBetweenISO, toLocalDateISO } from './dateUtils';

/**
 * Generates the exact 74 rooms in the quarantine facility across 4 wards:
 * - Ward A: A-101 to A-120 (20 beds)
 * - Ward B: B-201 to B-220 (20 beds)
 * - Ward C: C-301 to C-320 (20 beds)
 * - Ward D: D-401 to D-414 (14 beds)
 * Total = 74 beds matching FACILITY_CAPACITY.
 */
export function generateAllRooms(): RoomDefinition[] {
  const wards: Array<{ prefix: string; start: number; count: number; ward: WardName }> = [
    { prefix: 'A', start: 101, count: 20, ward: 'Ward A · General' },
    { prefix: 'B', start: 201, count: 20, ward: 'Ward B · General' },
    { prefix: 'C', start: 301, count: 20, ward: 'Ward C · Observation' },
    { prefix: 'D', start: 401, count: 14, ward: 'Ward D · High-Acuity' },
  ];

  const rooms: RoomDefinition[] = [];
  for (const w of wards) {
    for (let i = 0; i < w.count; i++) {
      const num = w.start + i;
      rooms.push({
        roomNumber: `${w.prefix}-${num}`,
        ward: w.ward,
        bedLabel: `Room ${w.prefix}-${num}`,
      });
    }
  }
  return rooms;
}

export const ALL_FACILITY_ROOMS: RoomDefinition[] = generateAllRooms();

/**
 * Determines if a temperature reading in Celsius qualifies as a fever
 * using the configurable threshold (default 38.0°C).
 */
export function isFeverTemperature(tempC: number, feverThresholdC: number): boolean {
  return tempC >= feverThresholdC;
}

/**
 * Calculates consecutive fever-free calendar days from recorded temperature dates
 * (not simply entry count).
 *
 * Rules enforced:
 * 1. Entries are ordered chronologically by recorded calendar date (YYYY-MM-DD).
 * 2. A fever reading (>= feverThresholdC) resets the consecutive counter to 0.
 * 3. A missing calendar day between readings (daysBetween !== 1) breaks the consecutive streak.
 * 4. If the most recent reading is older than yesterday relative to `referenceDate`
 *    (gap > 1 day with unrecorded temperature), the active consecutive streak is stale/broken (0)
 *    for discharge eligibility, ensuring missed daily checks cannot preserve eligibility.
 * 5. Eligibility requires >= 3 complete consecutive fever-free calendar days.
 */
export function calculateFeverFreeStreak(
  patientRecords: TemperatureRecord[],
  feverThresholdC: number,
  referenceDate: string = toLocalDateISO()
): FeverStreakResult {
  if (patientRecords.length === 0) {
    return {
      consecutiveDays: 0,
      isEligible: false,
      hasFeverToday: false,
      lastRecordedDate: null,
      lastTemperatureC: null,
      hasGapBreakingStreak: false,
      streakDates: [],
      reason: 'No temperature recordings yet',
    };
  }

  // Deduplicate by date keeping the latest timestamp if any legacy duplicate existed, then sort ascending
  const byDate = new Map<string, TemperatureRecord>();
  for (const rec of patientRecords) {
    if (rec.date > referenceDate) continue;
    const existing = byDate.get(rec.date);
    if (!existing || rec.recordedAt > existing.recordedAt) {
      byDate.set(rec.date, rec);
    }
  }

  const sorted = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  if (sorted.length === 0) {
    return {
      consecutiveDays: 0,
      isEligible: false,
      hasFeverToday: false,
      lastRecordedDate: null,
      lastTemperatureC: null,
      hasGapBreakingStreak: false,
      streakDates: [],
      reason: 'No temperature recordings up to today',
    };
  }
  const latest = sorted[sorted.length - 1];
  const todayRecord = byDate.get(referenceDate);
  const hasFeverToday = todayRecord
    ? isFeverTemperature(todayRecord.temperatureC, feverThresholdC)
    : false;

  // Walk backwards from the most recent recorded date to find the trailing consecutive fever-free days
  const daysSinceLatest = daysBetweenISO(latest.date, referenceDate);

  // If the latest reading is more than 1 day behind referenceDate (e.g. missed yesterday AND today),
  // there is an unrecorded gap before today.
  if (daysSinceLatest > 1) {
    return {
      consecutiveDays: 0,
      isEligible: false,
      hasFeverToday: false,
      lastRecordedDate: latest.date,
      lastTemperatureC: latest.temperatureC,
      hasGapBreakingStreak: true,
      streakDates: [],
      reason: `Missed daily temperature checks since ${latest.date} (${daysSinceLatest} days gap)`,
    };
  }

  if (isFeverTemperature(latest.temperatureC, feverThresholdC)) {
    return {
      consecutiveDays: 0,
      isEligible: false,
      hasFeverToday,
      lastRecordedDate: latest.date,
      lastTemperatureC: latest.temperatureC,
      hasGapBreakingStreak: false,
      streakDates: [],
      reason: `Fever (${latest.temperatureC.toFixed(1)}°C) on ${latest.date} reset counter`,
    };
  }

  const streakDates: string[] = [latest.date];
  let hasGapBreakingStreak = false;

  for (let i = sorted.length - 2; i >= 0; i--) {
    const newer = sorted[i + 1];
    const older = sorted[i];
    const diff = daysBetweenISO(older.date, newer.date);

    if (diff !== 1) {
      hasGapBreakingStreak = true;
      break;
    }

    if (isFeverTemperature(older.temperatureC, feverThresholdC)) {
      break;
    }

    streakDates.unshift(older.date);
  }

  const consecutiveDays = streakDates.length;
  const isEligible = consecutiveDays >= REQUIRED_FEVER_FREE_DAYS;

  let reason = '';
  const dayUnit = consecutiveDays === 1 ? 'day' : 'days';
  if (isEligible) {
    reason = `${consecutiveDays} consecutive fever-free days (${streakDates[0]} to ${streakDates[streakDates.length - 1]})`;
  } else if (hasGapBreakingStreak) {
    reason = `${consecutiveDays} consecutive ${dayUnit} (earlier missed date broke streak; ${REQUIRED_FEVER_FREE_DAYS} required)`;
  } else {
    reason = `${consecutiveDays} consecutive fever-free ${dayUnit} (${REQUIRED_FEVER_FREE_DAYS} required)`;
  }

  return {
    consecutiveDays,
    isEligible,
    hasFeverToday,
    lastRecordedDate: latest.date,
    lastTemperatureC: latest.temperatureC,
    hasGapBreakingStreak,
    streakDates,
    reason,
  };
}

export function getTemperatureForDate(
  records: TemperatureRecord[],
  patientId: string,
  date: string
): TemperatureRecord | undefined {
  return records.find((r) => r.patientId === patientId && r.date === date);
}

export function getDoctorVisitsForDate(
  visits: DoctorVisit[],
  patientId: string,
  date: string
): DoctorVisit[] {
  return visits.filter((v) => v.patientId === patientId && v.date === date);
}

export function hasRoutineVisitForDate(
  visits: DoctorVisit[],
  patientId: string,
  date: string
): boolean {
  return visits.some((v) => v.patientId === patientId && v.date === date);
}

export function validateTemperatureInput(
  rawTemp: string,
  date: string,
  existingRecordsForPatient: TemperatureRecord[],
  admissionDate: string
): { valid: boolean; value?: number; error?: string } {
  const trimmed = rawTemp.trim();
  if (!trimmed) {
    return { valid: false, error: 'Temperature reading is required.' };
  }
  const value = Number(trimmed);
  if (Number.isNaN(value) || !Number.isFinite(value)) {
    return { valid: false, error: 'Temperature must be a valid number in Celsius.' };
  }
  if (value < 33.0 || value > 43.5) {
    return {
      valid: false,
      error: 'Temperature must be between 33.0°C and 43.5°C for clinical validity.',
    };
  }
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { valid: false, error: 'Valid recording date (YYYY-MM-DD) is required.' };
  }
  if (date < admissionDate) {
    return {
      valid: false,
      error: `Recording date cannot precede patient admission date (${admissionDate}).`,
    };
  }
  const duplicate = existingRecordsForPatient.find((r) => r.date === date);
  if (duplicate) {
    return {
      valid: false,
      error: `Duplicate entry blocked: temperature for ${date} was already recorded (${duplicate.temperatureC.toFixed(1)}°C by ${duplicate.recordedBy}).`,
    };
  }
  return { valid: true, value: Math.round(value * 10) / 10 };
}

export interface AdmissionInput {
  fullName: string;
  age: string;
  gender: string;
  contactPhone: string;
  emergencyContact: string;
  roomNumber: string;
  diagnosis: string;
  admissionDate: string;
}

export function validatePatientAdmission(
  input: AdmissionInput,
  currentPatients: Patient[]
): { valid: boolean; ageNum?: number; error?: string } {
  const activePatients = currentPatients.filter((p) => p.status === 'admitted');
  if (activePatients.length >= FACILITY_CAPACITY) {
    return {
      valid: false,
      error: `Facility at maximum capacity (${FACILITY_CAPACITY}/${FACILITY_CAPACITY} beds occupied). Discharge or transfer a patient before admitting.`,
    };
  }
  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    return { valid: false, error: 'Patient full name is required (at least 2 characters).' };
  }
  const ageNum = Number(input.age);
  if (!input.age.trim() || Number.isNaN(ageNum) || !Number.isInteger(ageNum) || ageNum < 0 || ageNum > 120) {
    return { valid: false, error: 'Age must be a whole number between 0 and 120.' };
  }
  if (!input.contactPhone.trim()) {
    return { valid: false, error: 'Patient contact phone number is required.' };
  }
  if (!input.emergencyContact.trim()) {
    return { valid: false, error: 'Emergency contact details are required.' };
  }
  if (!input.diagnosis.trim()) {
    return { valid: false, error: 'Initial clinical diagnosis / admission reason is required.' };
  }
  if (!input.roomNumber) {
    return { valid: false, error: 'Please assign an available quarantine room.' };
  }
  const roomExists = ALL_FACILITY_ROOMS.some((r) => r.roomNumber === input.roomNumber);
  if (!roomExists) {
    return { valid: false, error: `Room ${input.roomNumber} does not exist in facility inventory.` };
  }
  const roomOccupied = activePatients.some((p) => p.roomNumber === input.roomNumber);
  if (roomOccupied) {
    return {
      valid: false,
      error: `Room ${input.roomNumber} is currently occupied. Select an available room.`,
    };
  }
  if (!input.admissionDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.admissionDate)) {
    return { valid: false, error: 'Valid admission date is required.' };
  }
  return { valid: true, ageNum };
}

/**
 * Computes all facility-wide KPIs, mortality/survival percentages, and daily compliance stats.
 */
export function calculateFacilityMetrics(
  patients: Patient[],
  temperatureRecords: TemperatureRecord[],
  doctorVisits: DoctorVisit[],
  settings: FacilitySettings,
  todayISO: string = toLocalDateISO()
): FacilityMetrics {
  const activePatientsList = patients.filter((p) => p.status === 'admitted');
  const recoveredCount = patients.filter((p) => p.status === 'discharged').length;
  const deceasedCount = patients.filter((p) => p.status === 'deceased').length;
  const totalAdmissions = patients.length;
  const activePatients = activePatientsList.length;
  const availableRooms = Math.max(0, FACILITY_CAPACITY - activePatients);
  const occupancyRate = (activePatients / FACILITY_CAPACITY) * 100;

  const resolvedCount = recoveredCount + deceasedCount;
  const mortalityRate = resolvedCount > 0 ? (deceasedCount / resolvedCount) * 100 : 0;
  const survivalRate = resolvedCount > 0 ? (recoveredCount / resolvedCount) * 100 : 100;
  const overallCaseFatalityRate = totalAdmissions > 0 ? (deceasedCount / totalAdmissions) * 100 : 0;
  const isMortalityAlertActive = resolvedCount > 0 && mortalityRate > EXPECTED_MORTALITY_RATE;

  let dischargeEligibleCount = 0;
  let completedTempCount = 0;
  let completedVisitCount = 0;
  let feverCasesTodayCount = 0;

  for (const patient of activePatientsList) {
    const pTemps = temperatureRecords.filter((t) => t.patientId === patient.id);
    const streak = calculateFeverFreeStreak(pTemps, settings.feverThresholdC, todayISO);
    if (streak.isEligible) {
      dischargeEligibleCount += 1;
    }

    const todayTemp = pTemps.find((t) => t.date === todayISO);
    if (todayTemp) {
      completedTempCount += 1;
      if (isFeverTemperature(todayTemp.temperatureC, settings.feverThresholdC)) {
        feverCasesTodayCount += 1;
      }
    }

    const hasVisitToday = doctorVisits.some(
      (v) => v.patientId === patient.id && v.date === todayISO
    );
    if (hasVisitToday) {
      completedVisitCount += 1;
    }
  }

  return {
    capacity: FACILITY_CAPACITY,
    totalAdmissions,
    activePatients,
    availableRooms,
    occupancyRate,
    recoveredCount,
    deceasedCount,
    resolvedCount,
    mortalityRate,
    survivalRate,
    overallCaseFatalityRate,
    isMortalityAlertActive,
    dischargeEligibleCount,
    pendingTempCount: activePatients - completedTempCount,
    completedTempCount,
    pendingVisitCount: activePatients - completedVisitCount,
    completedVisitCount,
    feverCasesTodayCount,
  };
}
