import { describe, expect, it } from 'vitest';
import {
  ALL_FACILITY_ROOMS,
  calculateFacilityMetrics,
  calculateFeverFreeStreak,
  validatePatientAdmission,
  validateTemperatureInput,
} from './clinicalRules';
import {
  DoctorVisit,
  FACILITY_CAPACITY,
  FacilitySettings,
  Patient,
  TemperatureRecord,
} from '../types/caretrack';
import { createInitialSeedData } from '../data/seedData';

const DEFAULT_SETTINGS: FacilitySettings = {
  feverThresholdC: 38.0,
  facilityName: 'CareTrack Quarantine Center',
};

function makeTemp(patientId: string, date: string, temperatureC: number): TemperatureRecord {
  return {
    id: `${patientId}-${date}`,
    patientId,
    date,
    temperatureC,
    recordedAt: `${date}T09:00:00.000Z`,
    recordedBy: 'RN Test',
  };
}

describe('Facility Room Inventory', () => {
  it('contains exactly 74 unique rooms matching maximum capacity', () => {
    expect(ALL_FACILITY_ROOMS).toHaveLength(FACILITY_CAPACITY);
    const unique = new Set(ALL_FACILITY_ROOMS.map((r) => r.roomNumber));
    expect(unique.size).toBe(74);
  });
});

describe('calculateFeverFreeStreak (date-based consecutive days)', () => {
  const today = '2026-12-09';

  it('marks patient eligible after 3 consecutive fever-free calendar days ending today', () => {
    const records = [
      makeTemp('p1', '2026-12-07', 37.1),
      makeTemp('p1', '2026-12-08', 36.9),
      makeTemp('p1', '2026-12-09', 36.7),
    ];
    const res = calculateFeverFreeStreak(records, 38.0, today);
    expect(res.consecutiveDays).toBe(3);
    expect(res.isEligible).toBe(true);
  });

  it('marks patient eligible if 3 consecutive fever-free days ended yesterday and today is still pending', () => {
    const records = [
      makeTemp('p1', '2026-12-06', 37.2),
      makeTemp('p1', '2026-12-07', 36.8),
      makeTemp('p1', '2026-12-08', 36.9),
    ];
    const res = calculateFeverFreeStreak(records, 38.0, today);
    expect(res.consecutiveDays).toBe(3);
    expect(res.isEligible).toBe(true);
  });

  it('resets counter to 0 when a fever occurs at or above threshold', () => {
    const records = [
      makeTemp('p1', '2026-12-06', 36.8),
      makeTemp('p1', '2026-12-07', 36.9),
      makeTemp('p1', '2026-12-08', 37.0),
      makeTemp('p1', '2026-12-09', 38.0), // exact threshold = fever
    ];
    const res = calculateFeverFreeStreak(records, 38.0, today);
    expect(res.consecutiveDays).toBe(0);
    expect(res.isEligible).toBe(false);
    expect(res.hasFeverToday).toBe(true);
  });

  it('counts only consecutive calendar dates after a fever reset', () => {
    const records = [
      makeTemp('p1', '2026-12-05', 38.4), // fever
      makeTemp('p1', '2026-12-06', 37.2),
      makeTemp('p1', '2026-12-07', 36.9),
      makeTemp('p1', '2026-12-08', 36.8),
      makeTemp('p1', '2026-12-09', 36.7),
    ];
    const res = calculateFeverFreeStreak(records, 38.0, today);
    expect(res.consecutiveDays).toBe(4);
    expect(res.isEligible).toBe(true);
  });

  it('does NOT mark eligible when 3 fever-free entries have a calendar gap', () => {
    // 3 entries total, but Dec 7 was missed -> only 2 consecutive days (Dec 8, Dec 9)
    const records = [
      makeTemp('p1', '2026-12-06', 36.8),
      makeTemp('p1', '2026-12-08', 36.9),
      makeTemp('p1', '2026-12-09', 36.7),
    ];
    const res = calculateFeverFreeStreak(records, 38.0, today);
    expect(res.consecutiveDays).toBe(2);
    expect(res.isEligible).toBe(false);
    expect(res.hasGapBreakingStreak).toBe(true);
  });

  it('treats stale streaks (>1 day gap before today) as ineligible', () => {
    const records = [
      makeTemp('p1', '2026-12-03', 36.8),
      makeTemp('p1', '2026-12-04', 36.9),
      makeTemp('p1', '2026-12-05', 36.7),
    ];
    const res = calculateFeverFreeStreak(records, 38.0, today);
    expect(res.consecutiveDays).toBe(0);
    expect(res.isEligible).toBe(false);
    expect(res.hasGapBreakingStreak).toBe(true);
  });

  it('respects configurable fever threshold dynamically', () => {
    const records = [
      makeTemp('p1', '2026-12-07', 37.6),
      makeTemp('p1', '2026-12-08', 37.4),
      makeTemp('p1', '2026-12-09', 37.2),
    ];
    // At 38.0 threshold -> eligible (3 days)
    expect(calculateFeverFreeStreak(records, 38.0, today).isEligible).toBe(true);
    // At 37.5 threshold -> Dec 7 (37.6) is fever, so only 2 days (Dec 8, Dec 9) -> NOT eligible
    const stricter = calculateFeverFreeStreak(records, 37.5, today);
    expect(stricter.consecutiveDays).toBe(2);
    expect(stricter.isEligible).toBe(false);
  });
});

describe('Temperature and Admission Validation', () => {
  it('blocks duplicate daily temperature entries for the same date', () => {
    const existing = [makeTemp('p1', '2026-12-09', 37.1)];
    const check = validateTemperatureInput('36.9', '2026-12-09', existing, '2026-12-05');
    expect(check.valid).toBe(false);
    expect(check.error).toContain('Duplicate entry blocked');
  });

  it('rejects out-of-range temperatures', () => {
    expect(validateTemperatureInput('46.0', '2026-12-09', [], '2026-12-05').valid).toBe(false);
    expect(validateTemperatureInput('29.0', '2026-12-09', [], '2026-12-05').valid).toBe(false);
  });

  it('enforces 74-patient maximum facility capacity on admission', () => {
    const fullPatients: Patient[] = ALL_FACILITY_ROOMS.map((room, idx) => ({
      id: `p-${idx}`,
      mrn: `CT-${idx}`,
      fullName: `Patient ${idx}`,
      age: 40,
      gender: 'Female',
      contactPhone: '555-0100',
      emergencyContact: 'Relative 555-0101',
      roomNumber: room.roomNumber,
      lastAssignedRoom: room.roomNumber,
      admissionDate: '2026-12-01',
      admissionTimestamp: '2026-12-01T10:00:00Z',
      diagnosis: 'Viral isolation',
      severity: 'Stable',
      status: 'admitted',
    }));

    const res = validatePatientAdmission(
      {
        fullName: 'Extra Patient',
        age: '35',
        gender: 'Male',
        contactPhone: '555-0199',
        emergencyContact: 'Relative 555-0198',
        roomNumber: 'A-101',
        diagnosis: 'Observation',
        admissionDate: '2026-12-09',
      },
      fullPatients
    );
    expect(res.valid).toBe(false);
    expect(res.error).toContain('maximum capacity (74/74');
  });
});

describe('Facility Metrics & Mortality Alert', () => {
  it('triggers mortality alert when mortality exceeds 15%', () => {
    const patients: Patient[] = [
      // 1 active
      {
        id: 'a1',
        mrn: 'CT-1',
        fullName: 'Active One',
        age: 30,
        gender: 'Male',
        contactPhone: '111',
        emergencyContact: '222',
        roomNumber: 'A-101',
        lastAssignedRoom: 'A-101',
        admissionDate: '2026-12-07',
        admissionTimestamp: '2026-12-07T08:00:00Z',
        diagnosis: 'Fever',
        severity: 'Stable',
        status: 'admitted',
      },
      // 16 recovered + 3 deceased => 3 / 19 = 15.79% (> 15%)
      ...Array.from({ length: 16 }, (_, i) => ({
        id: `rec-${i}`,
        mrn: `CT-R-${i}`,
        fullName: `Recovered ${i}`,
        age: 35,
        gender: 'Female' as const,
        contactPhone: '111',
        emergencyContact: '222',
        roomNumber: null,
        lastAssignedRoom: 'B-201',
        admissionDate: '2026-12-01',
        admissionTimestamp: '2026-12-01T08:00:00Z',
        diagnosis: 'Isolation',
        severity: 'Stable' as const,
        status: 'discharged' as const,
      })),
      ...Array.from({ length: 3 }, (_, i) => ({
        id: `dec-${i}`,
        mrn: `CT-D-${i}`,
        fullName: `Deceased ${i}`,
        age: 72,
        gender: 'Male' as const,
        contactPhone: '111',
        emergencyContact: '222',
        roomNumber: null,
        lastAssignedRoom: 'D-401',
        admissionDate: '2026-12-01',
        admissionTimestamp: '2026-12-01T08:00:00Z',
        diagnosis: 'Severe respiratory',
        severity: 'Critical' as const,
        status: 'deceased' as const,
      })),
    ];

    const visits: DoctorVisit[] = [];
    const metrics = calculateFacilityMetrics(patients, [], visits, DEFAULT_SETTINGS, '2026-12-09');
    expect(metrics.totalAdmissions).toBe(20);
    expect(metrics.activePatients).toBe(1);
    expect(metrics.availableRooms).toBe(73);
    expect(metrics.mortalityRate).toBeCloseTo((3 / 19) * 100, 2);
    expect(metrics.survivalRate).toBeCloseTo((16 / 19) * 100, 2);
    expect(metrics.isMortalityAlertActive).toBe(true);
  });
});

describe('Initial Seed Data Integrity', () => {
  it('verifies seed data metrics, unique rooms, gap edge case, and mortality alert', () => {
    const today = '2026-12-09';
    const seed = createInitialSeedData(today);
    const metrics = calculateFacilityMetrics(
      seed.patients,
      seed.temperatureRecords,
      seed.doctorVisits,
      seed.settings,
      today
    );

    expect(metrics.activePatients).toBe(18);
    expect(metrics.availableRooms).toBe(74 - 18);
    expect(metrics.recoveredCount).toBe(16);
    expect(metrics.deceasedCount).toBe(3);
    expect(metrics.dischargeEligibleCount).toBe(5);
    expect(metrics.isMortalityAlertActive).toBe(true);

    // Ensure no duplicate rooms among admitted patients
    const activeRooms = seed.patients
      .filter((p) => p.status === 'admitted')
      .map((p) => p.roomNumber);
    expect(new Set(activeRooms).size).toBe(activeRooms.length);

    // Ensure Tariq Al-Mansoor (pat-106) has 3 fever-free entries but only 2 consecutive days due to gap
    const tariqTemps = seed.temperatureRecords.filter((t) => t.patientId === 'pat-106');
    const tariqStreak = calculateFeverFreeStreak(tariqTemps, seed.settings.feverThresholdC, today);
    expect(tariqStreak.consecutiveDays).toBe(2);
    expect(tariqStreak.isEligible).toBe(false);
    expect(tariqStreak.hasGapBreakingStreak).toBe(true);

    // Ensure Amara Okafor (pat-107) had fever reset counter to 0
    const amaraTemps = seed.temperatureRecords.filter((t) => t.patientId === 'pat-107');
    const amaraStreak = calculateFeverFreeStreak(amaraTemps, seed.settings.feverThresholdC, today);
    expect(amaraStreak.consecutiveDays).toBe(0);
    expect(amaraStreak.isEligible).toBe(false);
  });
});
