import {
  AuditLogEntry,
  CareTrackState,
  DEFAULT_FEVER_THRESHOLD_C,
  DoctorVisit,
  Gender,
  Patient,
  TemperatureRecord,
  TreatmentNote,
} from '../types/caretrack';
import { ALL_FACILITY_ROOMS } from '../utils/clinicalRules';
import { addDaysISO, toLocalDateISO } from '../utils/dateUtils';

export function createInitialSeedData(todayISO: string = toLocalDateISO()): CareTrackState {
  const d = (offsetDays: number) => addDaysISO(todayISO, offsetDays);
  const ts = (offsetDays: number, hour: number, min = 0) => {
    const dateStr = d(offsetDays);
    const hh = String(hour).padStart(2, '0');
    const mm = String(min).padStart(2, '0');
    return `${dateStr}T${hh}:${mm}:00`;
  };

  const patients: Patient[] = [
    // === 18 ACTIVE ADMITTED PATIENTS ===
    {
      id: 'pat-101',
      mrn: 'CT-2026-0101',
      fullName: 'Evelyn Vance',
      age: 42,
      gender: 'Female',
      contactPhone: '+1 (555) 234-8910',
      emergencyContact: 'Arthur Vance · +1 (555) 234-8911',
      roomNumber: 'A-102',
      lastAssignedRoom: 'A-102',
      admissionDate: d(-6),
      admissionTimestamp: ts(-6, 9, 20),
      diagnosis: 'Acute respiratory quarantine · Phase II recovery',
      severity: 'Stable',
      status: 'admitted',
    },
    {
      id: 'pat-102',
      mrn: 'CT-2026-0102',
      fullName: 'Rajesh Kulkarni',
      age: 51,
      gender: 'Male',
      contactPhone: '+1 (555) 391-4420',
      emergencyContact: 'Priya Kulkarni · +1 (555) 391-4421',
      roomNumber: 'A-105',
      lastAssignedRoom: 'A-105',
      admissionDate: d(-7),
      admissionTimestamp: ts(-7, 11, 15),
      diagnosis: 'Post-exposure viral fever monitoring',
      severity: 'Stable',
      status: 'admitted',
    },
    {
      id: 'pat-103',
      mrn: 'CT-2026-0103',
      fullName: "Liam O'Connor",
      age: 29,
      gender: 'Male',
      contactPhone: '+1 (555) 418-7731',
      emergencyContact: "Nora O'Connor · +1 (555) 418-7732",
      roomNumber: 'B-203',
      lastAssignedRoom: 'B-203',
      admissionDate: d(-5),
      admissionTimestamp: ts(-5, 14, 40),
      diagnosis: 'Travel-related febrile illness',
      severity: 'Stable',
      status: 'admitted',
    },
    {
      id: 'pat-104',
      mrn: 'CT-2026-0104',
      fullName: 'Mei-Ling Zhou',
      age: 36,
      gender: 'Female',
      contactPhone: '+1 (555) 602-1189',
      emergencyContact: 'Wei Zhou · +1 (555) 602-1190',
      roomNumber: 'B-208',
      lastAssignedRoom: 'B-208',
      admissionDate: d(-4),
      admissionTimestamp: ts(-4, 8, 50),
      diagnosis: 'Mild upper respiratory quarantine',
      severity: 'Stable',
      status: 'admitted',
    },
    {
      id: 'pat-105',
      mrn: 'CT-2026-0105',
      fullName: 'Carlos Mendez',
      age: 47,
      gender: 'Male',
      contactPhone: '+1 (555) 784-3092',
      emergencyContact: 'Lucia Mendez · +1 (555) 784-3093',
      roomNumber: 'C-304',
      lastAssignedRoom: 'C-304',
      admissionDate: d(-5),
      admissionTimestamp: ts(-5, 16, 10),
      diagnosis: 'Bronchial inflammation · Quarantine observation',
      severity: 'Stable',
      status: 'admitted',
    },
    {
      id: 'pat-106',
      mrn: 'CT-2026-0106',
      fullName: 'Tariq Al-Mansoor',
      age: 38,
      gender: 'Male',
      contactPhone: '+1 (555) 842-6511',
      emergencyContact: 'Layla Al-Mansoor · +1 (555) 842-6512',
      roomNumber: 'A-112',
      lastAssignedRoom: 'A-112',
      admissionDate: d(-5),
      admissionTimestamp: ts(-5, 10, 5),
      diagnosis: 'Suspected viral syndrome (missed Day -3 reading)',
      severity: 'Stable',
      status: 'admitted',
    },
    {
      id: 'pat-107',
      mrn: 'CT-2026-0107',
      fullName: 'Amara Okafor',
      age: 33,
      gender: 'Female',
      contactPhone: '+1 (555) 912-3344',
      emergencyContact: 'Chidi Okafor · +1 (555) 912-3345',
      roomNumber: 'C-311',
      lastAssignedRoom: 'C-311',
      admissionDate: d(-4),
      admissionTimestamp: ts(-4, 13, 25),
      diagnosis: 'Relapsing fever spike under observation',
      severity: 'Moderate',
      status: 'admitted',
    },
    {
      id: 'pat-108',
      mrn: 'CT-2026-0108',
      fullName: 'Sofia Lindqvist',
      age: 64,
      gender: 'Female',
      contactPhone: '+1 (555) 209-4481',
      emergencyContact: 'Henrik Lindqvist · +1 (555) 209-4482',
      roomNumber: 'D-402',
      lastAssignedRoom: 'D-402',
      admissionDate: d(-3),
      admissionTimestamp: ts(-3, 20, 15),
      diagnosis: 'High-grade viral pneumonia · High-acuity isolation',
      severity: 'Critical',
      status: 'admitted',
    },
    {
      id: 'pat-109',
      mrn: 'CT-2026-0109',
      fullName: 'Vikram Deshmukh',
      age: 58,
      gender: 'Male',
      contactPhone: '+1 (555) 377-9201',
      emergencyContact: 'Ananya Deshmukh · +1 (555) 377-9202',
      roomNumber: 'D-405',
      lastAssignedRoom: 'D-405',
      admissionDate: d(-4),
      admissionTimestamp: ts(-4, 18, 45),
      diagnosis: 'Hypoxemic respiratory isolation',
      severity: 'Critical',
      status: 'admitted',
    },
    {
      id: 'pat-110',
      mrn: 'CT-2026-0110',
      fullName: 'Hannah Kowalski',
      age: 26,
      gender: 'Female',
      contactPhone: '+1 (555) 615-2280',
      emergencyContact: 'Piotr Kowalski · +1 (555) 615-2281',
      roomNumber: 'A-108',
      lastAssignedRoom: 'A-108',
      admissionDate: d(-3),
      admissionTimestamp: ts(-3, 9, 40),
      diagnosis: 'Contact-traced exposure quarantine',
      severity: 'Stable',
      status: 'admitted',
    },
    {
      id: 'pat-111',
      mrn: 'CT-2026-0111',
      fullName: 'Daniel Kim',
      age: 45,
      gender: 'Male',
      contactPhone: '+1 (555) 488-9012',
      emergencyContact: 'Grace Kim · +1 (555) 488-9013',
      roomNumber: 'B-211',
      lastAssignedRoom: 'B-211',
      admissionDate: d(-3),
      admissionTimestamp: ts(-3, 15, 0),
      diagnosis: 'Moderate febrile respiratory syndrome',
      severity: 'Moderate',
      status: 'admitted',
    },
    {
      id: 'pat-112',
      mrn: 'CT-2026-0112',
      fullName: 'Fatima Zahra',
      age: 31,
      gender: 'Female',
      contactPhone: '+1 (555) 733-5120',
      emergencyContact: 'Youssef Zahra · +1 (555) 733-5121',
      roomNumber: 'C-307',
      lastAssignedRoom: 'C-307',
      admissionDate: d(-2),
      admissionTimestamp: ts(-2, 11, 30),
      diagnosis: 'Acute fever & malaise quarantine',
      severity: 'Moderate',
      status: 'admitted',
    },
    {
      id: 'pat-113',
      mrn: 'CT-2026-0113',
      fullName: 'Noah Takahashi',
      age: 54,
      gender: 'Male',
      contactPhone: '+1 (555) 521-8840',
      emergencyContact: 'Yuki Takahashi · +1 (555) 521-8841',
      roomNumber: 'D-408',
      lastAssignedRoom: 'D-408',
      admissionDate: d(-2),
      admissionTimestamp: ts(-2, 17, 5),
      diagnosis: 'Bilateral infiltrates · High-acuity monitoring',
      severity: 'Critical',
      status: 'admitted',
    },
    {
      id: 'pat-114',
      mrn: 'CT-2026-0114',
      fullName: 'Beatriz Oliveira',
      age: 40,
      gender: 'Female',
      contactPhone: '+1 (555) 694-1102',
      emergencyContact: 'Mateus Oliveira · +1 (555) 694-1103',
      roomNumber: 'A-115',
      lastAssignedRoom: 'A-115',
      admissionDate: d(-2),
      admissionTimestamp: ts(-2, 19, 15),
      diagnosis: 'Symptomatic contact isolation',
      severity: 'Stable',
      status: 'admitted',
    },
    {
      id: 'pat-115',
      mrn: 'CT-2026-0115',
      fullName: 'Samuel Boateng',
      age: 61,
      gender: 'Male',
      contactPhone: '+1 (555) 831-7650',
      emergencyContact: 'Efua Boateng · +1 (555) 831-7651',
      roomNumber: 'B-216',
      lastAssignedRoom: 'B-216',
      admissionDate: d(-1),
      admissionTimestamp: ts(-1, 10, 20),
      diagnosis: 'High-risk elderly quarantine observation',
      severity: 'Moderate',
      status: 'admitted',
    },
    {
      id: 'pat-116',
      mrn: 'CT-2026-0116',
      fullName: 'Chloe Moreau',
      age: 24,
      gender: 'Female',
      contactPhone: '+1 (555) 904-2391',
      emergencyContact: 'Jean Moreau · +1 (555) 904-2392',
      roomNumber: 'C-315',
      lastAssignedRoom: 'C-315',
      admissionDate: d(-1),
      admissionTimestamp: ts(-1, 14, 10),
      diagnosis: 'Mild febrile respiratory quarantine',
      severity: 'Stable',
      status: 'admitted',
    },
    {
      id: 'pat-117',
      mrn: 'CT-2026-0117',
      fullName: 'Ibrahim Hassan',
      age: 49,
      gender: 'Male',
      contactPhone: '+1 (555) 311-6408',
      emergencyContact: 'Amina Hassan · +1 (555) 311-6409',
      roomNumber: 'B-219',
      lastAssignedRoom: 'B-219',
      admissionDate: d(0),
      admissionTimestamp: ts(0, 7, 45),
      diagnosis: 'New intake · Suspected viral fever',
      severity: 'Moderate',
      status: 'admitted',
    },
    {
      id: 'pat-118',
      mrn: 'CT-2026-0118',
      fullName: 'Grace Alvarez',
      age: 35,
      gender: 'Female',
      contactPhone: '+1 (555) 459-8123',
      emergencyContact: 'Diego Alvarez · +1 (555) 459-8124',
      roomNumber: 'C-318',
      lastAssignedRoom: 'C-318',
      admissionDate: d(0),
      admissionTimestamp: ts(0, 8, 30),
      diagnosis: 'New intake · Close contact isolation',
      severity: 'Stable',
      status: 'admitted',
    },

    // === 16 RECOVERED / DISCHARGED PATIENTS ===
    ...[
      { name: 'Oliver Bennett', age: 34, gender: 'Male' as const, room: 'A-101', adm: -13, out: -8, streak: 3 },
      { name: 'Nadia Petrov', age: 29, gender: 'Female' as const, room: 'A-103', adm: -13, out: -7, streak: 4 },
      { name: 'Kenji Watanabe', age: 44, gender: 'Male' as const, room: 'B-201', adm: -12, out: -7, streak: 3 },
      { name: 'Maya Sharma', age: 31, gender: 'Female' as const, room: 'B-202', adm: -12, out: -6, streak: 3 },
      { name: 'Lucas Weber', age: 52, gender: 'Male' as const, room: 'C-301', adm: -11, out: -6, streak: 4 },
      { name: 'Zainab Ali', age: 27, gender: 'Female' as const, room: 'A-104', adm: -11, out: -5, streak: 3 },
      { name: 'Ethan Brooks', age: 39, gender: 'Male' as const, room: 'B-204', adm: -10, out: -5, streak: 3 },
      { name: 'Camila Rojas', age: 46, gender: 'Female' as const, room: 'C-302', adm: -10, out: -4, streak: 3 },
      { name: 'Arjun Nair', age: 37, gender: 'Male' as const, room: 'A-106', adm: -9, out: -4, streak: 4 },
      { name: 'Isabella Rossi', age: 41, gender: 'Female' as const, room: 'B-205', adm: -9, out: -3, streak: 3 },
      { name: 'David Osei', age: 55, gender: 'Male' as const, room: 'C-303', adm: -8, out: -3, streak: 3 },
      { name: 'Hana Novak', age: 30, gender: 'Female' as const, room: 'A-107', adm: -8, out: -2, streak: 3 },
      { name: 'Gabriel Costa', age: 48, gender: 'Male' as const, room: 'B-206', adm: -7, out: -2, streak: 3 },
      { name: 'Sora Park', age: 25, gender: 'Female' as const, room: 'C-305', adm: -7, out: -1, streak: 4 },
      { name: 'Benjamin Hayes', age: 43, gender: 'Male' as const, room: 'A-109', adm: -6, out: -1, streak: 3 },
      { name: 'Clara Lindholm', age: 36, gender: 'Female' as const, room: 'B-207', adm: -6, out: 0, streak: 3 },
    ].map((item, idx) => ({
      id: `pat-rec-${idx + 1}`,
      mrn: `CT-2026-00${50 + idx}`,
      fullName: item.name,
      age: item.age,
      gender: item.gender,
      contactPhone: `+1 (555) 700-${String(1000 + idx).padStart(4, '0')}`,
      emergencyContact: `Next of Kin · +1 (555) 700-${String(2000 + idx).padStart(4, '0')}`,
      roomNumber: null,
      lastAssignedRoom: item.room,
      admissionDate: d(item.adm),
      admissionTimestamp: ts(item.adm, 10, 0),
      diagnosis: 'Quarantine isolation · Resolved',
      severity: 'Stable' as const,
      status: 'discharged' as const,
      outcomeDate: d(item.out),
      outcomeTimestamp: ts(item.out, 11, 30),
      outcomeProcessedBy: 'Sarah Chen (Admin)',
      outcomeNotes: `Cleared protocol after ${item.streak} consecutive fever-free days.`,
      finalFeverFreeStreak: item.streak,
    })),

    // === 3 DECEASED PATIENTS (3 / 19 resolved = 15.79% mortality -> triggers >15% alert) ===
    {
      id: 'pat-dec-1',
      mrn: 'CT-2026-0031',
      fullName: 'Harold Mercer',
      age: 78,
      gender: 'Male',
      contactPhone: '+1 (555) 810-1001',
      emergencyContact: 'Martha Mercer · +1 (555) 810-1002',
      roomNumber: null,
      lastAssignedRoom: 'D-401',
      admissionDate: d(-11),
      admissionTimestamp: ts(-11, 22, 10),
      diagnosis: 'Severe acute respiratory distress syndrome',
      severity: 'Critical',
      status: 'deceased',
      outcomeDate: d(-6),
      outcomeTimestamp: ts(-6, 4, 20),
      outcomeProcessedBy: 'Dr. Marcus Vance',
      outcomeNotes: 'Acute cardiopulmonary failure despite ICU isolation support.',
      finalFeverFreeStreak: 0,
    },
    {
      id: 'pat-dec-2',
      mrn: 'CT-2026-0032',
      fullName: 'Margaret Thorne',
      age: 82,
      gender: 'Female',
      contactPhone: '+1 (555) 810-2001',
      emergencyContact: 'Paul Thorne · +1 (555) 810-2002',
      roomNumber: null,
      lastAssignedRoom: 'D-403',
      admissionDate: d(-9),
      admissionTimestamp: ts(-9, 19, 45),
      diagnosis: 'Complicated viral sepsis · Multi-organ decline',
      severity: 'Critical',
      status: 'deceased',
      outcomeDate: d(-3),
      outcomeTimestamp: ts(-3, 2, 50),
      outcomeProcessedBy: 'Dr. Marcus Vance',
      outcomeNotes: 'Refractory septic shock in high-acuity isolation.',
      finalFeverFreeStreak: 0,
    },
    {
      id: 'pat-dec-3',
      mrn: 'CT-2026-0033',
      fullName: 'Edward Kowalczyk',
      age: 74,
      gender: 'Male',
      contactPhone: '+1 (555) 810-3001',
      emergencyContact: 'Anna Kowalczyk · +1 (555) 810-3002',
      roomNumber: null,
      lastAssignedRoom: 'D-404',
      admissionDate: d(-7),
      admissionTimestamp: ts(-7, 21, 0),
      diagnosis: 'Fulminant viral pneumonia',
      severity: 'Critical',
      status: 'deceased',
      outcomeDate: d(-1),
      outcomeTimestamp: ts(-1, 6, 15),
      outcomeProcessedBy: 'Dr. Marcus Vance',
      outcomeNotes: 'Progressive respiratory failure.',
      finalFeverFreeStreak: 0,
    },
  ];

  // Helper to build temperature entries cleanly
  const temperatureRecords: TemperatureRecord[] = [];
  const addTemps = (
    patientId: string,
    entries: Array<{ offset: number; temp: number; by?: string; notes?: string }>
  ) => {
    entries.forEach((e, idx) => {
      temperatureRecords.push({
        id: `temp-${patientId}-${idx + 1}`,
        patientId,
        date: d(e.offset),
        temperatureC: e.temp,
        recordedAt: ts(e.offset, 8, 15 + idx * 3),
        recordedBy: e.by ?? 'RN Elena Rostova',
        notes: e.notes,
      });
    });
  };

  // 1. Evelyn Vance (Eligible: 4 consecutive fever-free days ending -1, today pending)
  addTemps('pat-101', [
    { offset: -6, temp: 38.7, notes: 'Admitted with high fever' },
    { offset: -5, temp: 38.2, notes: 'Evening antipyretics given' },
    { offset: -4, temp: 37.4 },
    { offset: -3, temp: 37.1 },
    { offset: -2, temp: 36.8 },
    { offset: -1, temp: 36.7, notes: 'Afebrile, appetite improving' },
  ]);

  // 2. Rajesh Kulkarni (Eligible: 5 consecutive fever-free days ending today)
  addTemps('pat-102', [
    { offset: -7, temp: 39.0, notes: 'Initial febrile presentation' },
    { offset: -6, temp: 38.5 },
    { offset: -5, temp: 38.1 },
    { offset: -4, temp: 37.3 },
    { offset: -3, temp: 37.0 },
    { offset: -2, temp: 36.9 },
    { offset: -1, temp: 36.8 },
    { offset: 0, temp: 36.7, notes: 'Baseline normal' },
  ]);

  // 3. Liam O'Connor (Eligible: 3 consecutive fever-free days ending -1, today pending)
  addTemps('pat-103', [
    { offset: -5, temp: 38.6 },
    { offset: -4, temp: 38.3 },
    { offset: -3, temp: 37.4 },
    { offset: -2, temp: 37.1 },
    { offset: -1, temp: 36.8 },
  ]);

  // 4. Mei-Ling Zhou (Eligible: 3 consecutive fever-free days ending today)
  addTemps('pat-104', [
    { offset: -4, temp: 38.4 },
    { offset: -3, temp: 38.0, notes: 'Borderline fever at threshold' },
    { offset: -2, temp: 37.3 },
    { offset: -1, temp: 37.0 },
    { offset: 0, temp: 36.6, notes: 'Clear vitals' },
  ]);

  // 5. Carlos Mendez (Eligible: 3 consecutive fever-free days ending -1, today pending)
  addTemps('pat-105', [
    { offset: -5, temp: 38.9 },
    { offset: -4, temp: 38.2 },
    { offset: -3, temp: 37.5 },
    { offset: -2, temp: 37.2 },
    { offset: -1, temp: 36.9 },
  ]);

  // 6. Tariq Al-Mansoor (Calendar Gap at -3! Has 3 total fever-free entries, ONLY 2 consecutive!)
  addTemps('pat-106', [
    { offset: -5, temp: 38.3 },
    { offset: -4, temp: 37.1 },
    // Missing offset -3 intentionally to demonstrate date-based consecutive calculation!
    { offset: -2, temp: 36.9, notes: 'Missed yesterday check during transfer' },
    { offset: -1, temp: 36.8 },
  ]);

  // 7. Amara Okafor (Fever reset yesterday! Had 2 normal days, then 38.4°C on -1)
  addTemps('pat-107', [
    { offset: -4, temp: 38.2 },
    { offset: -3, temp: 37.2 },
    { offset: -2, temp: 37.0 },
    { offset: -1, temp: 38.4, notes: 'Recurrent fever spike; counter reset' },
  ]);

  // 8. Sofia Lindqvist (Critical, active high fever today)
  addTemps('pat-108', [
    { offset: -3, temp: 39.2, notes: 'Rigors on admission' },
    { offset: -2, temp: 38.8 },
    { offset: -1, temp: 38.7 },
    { offset: 0, temp: 39.1, notes: 'Persistent fever; notified attending' },
  ]);

  // 9. Vikram Deshmukh (Critical, fever yesterday, today recorded normal 37.6)
  addTemps('pat-109', [
    { offset: -4, temp: 39.0 },
    { offset: -3, temp: 38.9 },
    { offset: -2, temp: 38.5 },
    { offset: -1, temp: 38.1 },
    { offset: 0, temp: 37.6, notes: 'Fever subsiding after antipyretics' },
  ]);

  // 10. Hannah Kowalski (2 consecutive fever-free days ending today)
  addTemps('pat-110', [
    { offset: -3, temp: 38.2 },
    { offset: -2, temp: 38.0, notes: 'Low-grade fever at threshold' },
    { offset: -1, temp: 37.1 },
    { offset: 0, temp: 36.9 },
  ]);

  // 11. Daniel Kim (2 consecutive fever-free days ending -1, today pending)
  addTemps('pat-111', [
    { offset: -3, temp: 38.6 },
    { offset: -2, temp: 37.3 },
    { offset: -1, temp: 37.1 },
  ]);

  // 12. Fatima Zahra (1 fever-free day ending today)
  addTemps('pat-112', [
    { offset: -2, temp: 38.5 },
    { offset: -1, temp: 38.1 },
    { offset: 0, temp: 37.4 },
  ]);

  // 13. Noah Takahashi (Active fever today)
  addTemps('pat-113', [
    { offset: -2, temp: 38.9 },
    { offset: -1, temp: 38.7 },
    { offset: 0, temp: 38.3, notes: 'On oxygen supplementation' },
  ]);

  // 14. Beatriz Oliveira (2 consecutive fever-free days ending today)
  addTemps('pat-114', [
    { offset: -2, temp: 38.1 },
    { offset: -1, temp: 37.2 },
    { offset: 0, temp: 36.9 },
  ]);

  // 15. Samuel Boateng (Fever yesterday, today pending)
  addTemps('pat-115', [{ offset: -1, temp: 38.4, notes: 'Evening admission reading' }]);

  // 16. Chloe Moreau (1 fever-free day yesterday, today pending)
  addTemps('pat-116', [{ offset: -1, temp: 37.5 }]);

  // 17. Ibrahim Hassan (Admitted today, temp recorded today: 38.6°C)
  addTemps('pat-117', [{ offset: 0, temp: 38.6, notes: 'Intake vitals check' }]);

  // 18. Grace Alvarez (Admitted today, temp pending today -> Nurse workflow ready)
  // No temp records yet!

  // Doctor Visits
  const doctorVisits: DoctorVisit[] = [
    {
      id: 'visit-1',
      patientId: 'pat-102',
      date: d(0),
      visitedAt: ts(0, 9, 45),
      doctorName: 'Dr. Marcus Vance',
      visitType: 'routine',
      clinicalSummary: 'Afebrile for 5 consecutive days. Cleared medically for Admin discharge.',
    },
    {
      id: 'visit-2',
      patientId: 'pat-104',
      date: d(0),
      visitedAt: ts(0, 10, 15),
      doctorName: 'Dr. Marcus Vance',
      visitType: 'routine',
      clinicalSummary: '3 consecutive fever-free days confirmed. Recommended for discharge.',
    },
    {
      id: 'visit-3',
      patientId: 'pat-108',
      date: d(0),
      visitedAt: ts(0, 10, 40),
      doctorName: 'Dr. Marcus Vance',
      visitType: 'routine',
      clinicalSummary: 'Persistent 39.1°C fever. Adjusted antipyretic & fluid regimen.',
    },
    {
      id: 'visit-4',
      patientId: 'pat-109',
      date: d(-1),
      visitedAt: ts(-1, 21, 30),
      doctorName: 'Dr. Marcus Vance',
      visitType: 'emergency_override',
      overrideReason: 'Acute oxygen desaturation (SpO2 89%) requiring urgent bedside evaluation.',
      clinicalSummary: 'Increased O2 flow to 4L/min; stabilized overnight.',
    },
    {
      id: 'visit-5',
      patientId: 'pat-109',
      date: d(0),
      visitedAt: ts(0, 11, 5),
      doctorName: 'Dr. Marcus Vance',
      visitType: 'routine',
      clinicalSummary: 'Temp improving to 37.6°C. Continue respiratory monitoring.',
    },
    {
      id: 'visit-6',
      patientId: 'pat-110',
      date: d(0),
      visitedAt: ts(0, 11, 20),
      doctorName: 'Dr. Marcus Vance',
      visitType: 'routine',
      clinicalSummary: 'Asymptomatic and stable. One more fever-free day needed for discharge.',
    },
    {
      id: 'visit-7',
      patientId: 'pat-101',
      date: d(-1),
      visitedAt: ts(-1, 14, 0),
      doctorName: 'Dr. Marcus Vance',
      visitType: 'routine',
      clinicalSummary: 'Recovery progressing well; eligible for discharge pending final clearance.',
    },
    {
      id: 'visit-8',
      patientId: 'pat-107',
      date: d(-1),
      visitedAt: ts(-1, 16, 15),
      doctorName: 'Dr. Marcus Vance',
      visitType: 'routine',
      clinicalSummary: 'Evaluated recurrent 38.4°C fever spike; ordered blood culture.',
    },
  ];

  // Treatment Notes
  const treatmentNotes: TreatmentNote[] = [
    {
      id: 'note-1',
      patientId: 'pat-102',
      createdAt: ts(0, 9, 46),
      authorName: 'Dr. Marcus Vance',
      authorRole: 'doctor',
      category: 'Care Plan',
      note: 'Patient meets 3+ day afebrile criteria. Cleared for administrative discharge processing.',
    },
    {
      id: 'note-2',
      patientId: 'pat-104',
      createdAt: ts(0, 10, 16),
      authorName: 'Dr. Marcus Vance',
      authorRole: 'doctor',
      category: 'Care Plan',
      note: 'Symptoms resolved. Discharge education provided.',
    },
    {
      id: 'note-3',
      patientId: 'pat-108',
      createdAt: ts(0, 10, 42),
      authorName: 'Dr. Marcus Vance',
      authorRole: 'doctor',
      category: 'Medication',
      note: 'Administer IV Acetaminophen 1g q6h PRN fever >= 38.0°C. Maintain hydration.',
    },
    {
      id: 'note-4',
      patientId: 'pat-109',
      createdAt: ts(-1, 21, 35),
      authorName: 'Dr. Marcus Vance',
      authorRole: 'doctor',
      category: 'Clinical Observation',
      note: 'Emergency bedside check: SpO2 dropped to 89%. Initiated 4L nasal cannula; improved to 95%.',
    },
    {
      id: 'note-5',
      patientId: 'pat-107',
      createdAt: ts(-1, 16, 20),
      authorName: 'Dr. Marcus Vance',
      authorRole: 'doctor',
      category: 'Lab / Vitals',
      note: 'Fever counter reset due to 38.4°C reading. Continue q24h vitals and monitor WBC count.',
    },
  ];

  // Audit Log Trail
  const auditLogs: AuditLogEntry[] = [
    {
      id: 'aud-1',
      timestamp: ts(0, 10, 42),
      actorRole: 'doctor',
      actorName: 'Dr. Marcus Vance',
      action: 'TREATMENT_NOTE_ADDED',
      patientId: 'pat-108',
      patientName: 'Sofia Lindqvist',
      details: 'Added Medication note for Room D-402.',
    },
    {
      id: 'aud-2',
      timestamp: ts(0, 10, 15),
      actorRole: 'doctor',
      actorName: 'Dr. Marcus Vance',
      action: 'DOCTOR_VISIT_COMPLETED',
      patientId: 'pat-104',
      patientName: 'Mei-Ling Zhou',
      details: 'Completed daily clinical round (3 days fever-free confirmed).',
    },
    {
      id: 'aud-3',
      timestamp: ts(0, 9, 45),
      actorRole: 'doctor',
      actorName: 'Dr. Marcus Vance',
      action: 'DOCTOR_VISIT_COMPLETED',
      patientId: 'pat-102',
      patientName: 'Rajesh Kulkarni',
      details: 'Completed daily clinical round.',
    },
    {
      id: 'aud-4',
      timestamp: ts(0, 8, 30),
      actorRole: 'admin',
      actorName: 'Sarah Chen (Admin)',
      action: 'PATIENT_ADMITTED',
      patientId: 'pat-118',
      patientName: 'Grace Alvarez',
      details: 'Admitted to Room C-318 (Ward C · Observation).',
    },
    {
      id: 'aud-5',
      timestamp: ts(0, 8, 25),
      actorRole: 'nurse',
      actorName: 'RN Elena Rostova',
      action: 'TEMPERATURE_RECORDED',
      patientId: 'pat-108',
      patientName: 'Sofia Lindqvist',
      details: 'Recorded 39.1°C (FEVER ALERT >= 38.0°C).',
    },
    {
      id: 'aud-6',
      timestamp: ts(0, 7, 45),
      actorRole: 'admin',
      actorName: 'Sarah Chen (Admin)',
      action: 'PATIENT_ADMITTED',
      patientId: 'pat-117',
      patientName: 'Ibrahim Hassan',
      details: 'Admitted to Room B-219 (Ward B · General).',
    },
    {
      id: 'aud-7',
      timestamp: ts(-1, 21, 30),
      actorRole: 'doctor',
      actorName: 'Dr. Marcus Vance',
      action: 'EMERGENCY_VISIT_OVERRIDE',
      patientId: 'pat-109',
      patientName: 'Vikram Deshmukh',
      details: 'Emergency override visit in Room D-405. Reason: Acute oxygen desaturation (SpO2 89%).',
    },
    {
      id: 'aud-8',
      timestamp: ts(-1, 6, 15),
      actorRole: 'doctor',
      actorName: 'Dr. Marcus Vance',
      action: 'PATIENT_DECEASED',
      patientId: 'pat-dec-3',
      patientName: 'Edward Kowalczyk',
      details: 'Outcome recorded: Deceased in Room D-404. Room freed.',
    },
  ];

  // === FILL REMAINING 56 BEDS SO ALL 74 FACILITY ROOMS ARE OCCUPIED ===
  const ADDITIONAL_PATIENT_PROFILES: Array<{
    name: string;
    age: number;
    gender: Gender;
    diagnosis: string;
  }> = [
    { name: 'Aiden Gallagher', age: 34, gender: 'Male', diagnosis: 'Viral fever observation' },
    { name: 'Priya Subramanian', age: 29, gender: 'Female', diagnosis: 'Post-travel quarantine' },
    { name: 'Mateo Silva', age: 47, gender: 'Male', diagnosis: 'Respiratory droplet isolation' },
    { name: 'Noor Al-Khaled', age: 39, gender: 'Female', diagnosis: 'Febrile upper airway syndrome' },
    { name: 'Jonas Lindberg', age: 56, gender: 'Male', diagnosis: 'Moderate viral pneumonia' },
    { name: 'Yuna Sato', age: 27, gender: 'Female', diagnosis: 'Close-contact exposure isolation' },
    { name: 'Kwame Mensah', age: 43, gender: 'Male', diagnosis: 'Quarantine fever monitoring' },
    { name: 'Elena Popescu', age: 51, gender: 'Female', diagnosis: 'Bronchial isolation observation' },
    { name: 'Rohan Deshpande', age: 32, gender: 'Male', diagnosis: 'Acute febrile illness' },
    { name: 'Claire Beaumont', age: 44, gender: 'Female', diagnosis: 'Post-exposure isolation' },
    { name: 'Tomasz Zielinski', age: 62, gender: 'Male', diagnosis: 'Hypoxemic viral observation' },
    { name: 'Leila Haddad', age: 35, gender: 'Female', diagnosis: 'Respiratory symptom watch' },
    { name: 'Sebastian Braun', age: 41, gender: 'Male', diagnosis: 'Quarantine convalescence' },
    { name: 'Anya Ivanova', age: 30, gender: 'Female', diagnosis: 'Contact-traced viral isolation' },
    { name: 'Diego Morales', age: 53, gender: 'Male', diagnosis: 'Febrile respiratory syndrome' },
    { name: 'Mina Cho', age: 28, gender: 'Female', diagnosis: 'Mild viral quarantine' },
    { name: 'Chukwuemeka Obi', age: 46, gender: 'Male', diagnosis: 'Post-travel fever monitoring' },
    { name: 'Freja Holm', age: 37, gender: 'Female', diagnosis: 'Observation quarantine' },
    { name: 'Hassan Darwish', age: 59, gender: 'Male', diagnosis: 'High-risk febrile monitoring' },
    { name: 'Giulia Conti', age: 33, gender: 'Female', diagnosis: 'Upper respiratory isolation' },
    { name: 'Victor Alvarez', age: 48, gender: 'Male', diagnosis: 'Viral pneumonia recovery' },
    { name: 'Sana Mirza', age: 25, gender: 'Female', diagnosis: 'Exposure quarantine' },
    { name: 'Patrick Byrne', age: 65, gender: 'Male', diagnosis: 'Moderate respiratory distress' },
    { name: 'Klara Horvat', age: 40, gender: 'Female', diagnosis: 'Febrile quarantine observation' },
    { name: 'Haruto Nakamura', age: 36, gender: 'Male', diagnosis: 'Symptomatic isolation' },
    { name: 'Zoe Papadopoulos', age: 31, gender: 'Female', diagnosis: 'Mild viral syndrome' },
    { name: 'Emeka Nwosu', age: 50, gender: 'Male', diagnosis: 'Acute cough & fever watch' },
    { name: 'Ingrid Solberg', age: 45, gender: 'Female', diagnosis: 'Post-exposure monitoring' },
    { name: 'Rafael Santos', age: 38, gender: 'Male', diagnosis: 'Quarantine isolation protocol' },
    { name: 'Dalia Cohen', age: 42, gender: 'Female', diagnosis: 'Viral fever recovery' },
    { name: 'Bram Van Dijk', age: 57, gender: 'Male', diagnosis: 'Pulmonary isolation watch' },
    { name: 'Nadia Benali', age: 29, gender: 'Female', diagnosis: 'Travel-related quarantine' },
    { name: 'Gavin MacLeod', age: 52, gender: 'Male', diagnosis: 'Moderate febrile illness' },
    { name: 'Linnea Bergstrom', age: 34, gender: 'Female', diagnosis: 'Respiratory observation' },
    { name: 'Kofi Annan-Boadu', age: 44, gender: 'Male', diagnosis: 'Suspected viral fever' },
    { name: 'Marta Kowal', age: 60, gender: 'Female', diagnosis: 'High-risk isolation care' },
    { name: 'Arnav Mehta', age: 27, gender: 'Male', diagnosis: 'Contact isolation' },
    { name: 'Helena Almeida', age: 49, gender: 'Female', diagnosis: 'Acute febrile monitoring' },
    { name: 'Marek Dvorak', age: 55, gender: 'Male', diagnosis: 'Viral bronchitis quarantine' },
    { name: 'Tessa Van Der Berg', age: 32, gender: 'Female', diagnosis: 'Mild respiratory isolation' },
    { name: 'Sami Khoury', age: 46, gender: 'Male', diagnosis: 'Post-exposure febrile care' },
    { name: 'Valeria Cruz', age: 38, gender: 'Female', diagnosis: 'Quarantine recovery phase' },
    { name: 'Nikolaos Georgiou', age: 63, gender: 'Male', diagnosis: 'High-acuity viral watch' },
    { name: 'Amina Diallo', age: 35, gender: 'Female', diagnosis: 'Symptomatic quarantine' },
    { name: 'Felix Weber', age: 41, gender: 'Male', diagnosis: 'Upper airway isolation' },
    { name: 'Celine Tremblay', age: 28, gender: 'Female', diagnosis: 'Exposure observation' },
    { name: 'Yusuf Demir', age: 54, gender: 'Male', diagnosis: 'Persistent fever monitoring' },
    { name: 'Esme Campbell', age: 36, gender: 'Female', diagnosis: 'Quarantine isolation' },
    { name: 'Riku Virtanen', age: 47, gender: 'Male', diagnosis: 'Moderate viral illness' },
    { name: 'Paloma Navarro', age: 33, gender: 'Female', diagnosis: 'Respiratory isolation' },
    { name: 'Darius Stone', age: 66, gender: 'Male', diagnosis: 'High-acuity respiratory isolation' },
    { name: 'Katarina Novakova', age: 58, gender: 'Female', diagnosis: 'Severe febrile monitoring' },
    { name: 'Oskar Lindholm', age: 61, gender: 'Male', diagnosis: 'High-acuity oxygen observation' },
    { name: 'Malika Farah', age: 52, gender: 'Female', diagnosis: 'Acute viral pneumonia watch' },
    { name: 'Henrik Rasmussen', age: 68, gender: 'Male', diagnosis: 'High-acuity respiratory support' },
    { name: 'Camille Laurent', age: 43, gender: 'Female', diagnosis: 'High-acuity isolation watch' },
  ];

  const occupiedAlready = new Set(
    patients.filter((p) => p.status === 'admitted' && p.roomNumber).map((p) => p.roomNumber as string)
  );
  const remainingRooms = ALL_FACILITY_ROOMS.filter((r) => !occupiedAlready.has(r.roomNumber));

  remainingRooms.forEach((room, idx) => {
    const profile = ADDITIONAL_PATIENT_PROFILES[idx];
    const patientId = `pat-${119 + idx}`;
    const mrn = `CT-2026-${String(119 + idx).padStart(4, '0')}`;
    const isWardD = room.roomNumber.startsWith('D-');
    const pattern = idx % 7;

    const severity: Patient['severity'] = isWardD
      ? idx % 2 === 0
        ? 'Critical'
        : 'Moderate'
      : pattern === 4 || pattern === 3
        ? 'Moderate'
        : 'Stable';

    // Determine admission offset so every temperature record is >= admissionDate
    const admOffset =
      pattern === 0 ? -5 : pattern === 1 || pattern === 2 || pattern === 3 ? -3 : pattern === 4 ? -2 : pattern === 5 ? -1 : 0;

    patients.push({
      id: patientId,
      mrn,
      fullName: profile.name,
      age: profile.age,
      gender: profile.gender,
      contactPhone: `+1 (555) ${String(200 + idx).padStart(3, '0')}-${String(4100 + idx).padStart(4, '0')}`,
      emergencyContact: `Family Contact · +1 (555) ${String(300 + idx).padStart(3, '0')}-${String(5100 + idx).padStart(4, '0')}`,
      roomNumber: room.roomNumber,
      lastAssignedRoom: room.roomNumber,
      admissionDate: d(admOffset),
      admissionTimestamp: ts(admOffset, 9 + (idx % 8), 10),
      diagnosis: profile.diagnosis,
      severity,
      status: 'admitted',
    });

    if (pattern === 0) {
      // 3-4 consecutive fever-free days -> Discharge Eligible
      addTemps(patientId, [
        { offset: -5, temp: 38.4 },
        { offset: -4, temp: 38.1 },
        { offset: -3, temp: 37.3 },
        { offset: -2, temp: 37.0 },
        { offset: -1, temp: 36.8 },
        ...(idx % 2 === 0 ? [{ offset: 0, temp: 36.7 }] : []),
      ]);
      if (idx % 2 === 0) {
        doctorVisits.push({
          id: `visit-gen-${idx}`,
          patientId,
          date: d(0),
          visitedAt: ts(0, 10, 10 + (idx % 40)),
          doctorName: 'Dr. Marcus Vance',
          visitType: 'routine',
          clinicalSummary: 'Afebrile >= 3 consecutive days. Cleared for Admin discharge.',
        });
      }
    } else if (pattern === 1) {
      // 2 consecutive fever-free days ending today
      addTemps(patientId, [
        { offset: -3, temp: 38.5 },
        { offset: -2, temp: 38.1 },
        { offset: -1, temp: 37.3 },
        { offset: 0, temp: 37.0 },
      ]);
      doctorVisits.push({
        id: `visit-gen-${idx}`,
        patientId,
        date: d(0),
        visitedAt: ts(0, 11, 5 + (idx % 45)),
        doctorName: 'Dr. Marcus Vance',
        visitType: 'routine',
        clinicalSummary: 'Improving steadily; 1 more fever-free day needed.',
      });
    } else if (pattern === 2) {
      // 2 consecutive fever-free days ending yesterday, today pending
      addTemps(patientId, [
        { offset: -3, temp: 38.3 },
        { offset: -2, temp: 37.4 },
        { offset: -1, temp: 37.1 },
      ]);
    } else if (pattern === 3) {
      // Fever yesterday reset counter, today pending
      addTemps(patientId, [
        { offset: -3, temp: 37.5 },
        { offset: -2, temp: 37.3 },
        { offset: -1, temp: 38.3, notes: 'Evening fever spike reset counter' },
      ]);
    } else if (pattern === 4) {
      // Active fever today
      addTemps(patientId, [
        { offset: -2, temp: 38.8 },
        { offset: -1, temp: 38.6 },
        { offset: 0, temp: 38.4, notes: 'Active fever >= threshold' },
      ]);
      doctorVisits.push({
        id: `visit-gen-${idx}`,
        patientId,
        date: d(0),
        visitedAt: ts(0, 12, 5 + (idx % 40)),
        doctorName: 'Dr. Marcus Vance',
        visitType: 'routine',
        clinicalSummary: 'Continued antipyretic therapy and close vitals monitoring.',
      });
    } else if (pattern === 5) {
      // 1 fever-free day yesterday, today pending
      addTemps(patientId, [{ offset: -1, temp: 37.4 }]);
    }
    // pattern === 6: admitted today, temp & visit pending today
  });

  return {
    patients,
    temperatureRecords,
    doctorVisits,
    treatmentNotes,
    auditLogs,
    settings: {
      feverThresholdC: DEFAULT_FEVER_THRESHOLD_C,
      facilityName: 'CareTrack Quarantine Center',
    },
  };
}
