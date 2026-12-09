/**
 * Formats a Date object as a local calendar date string YYYY-MM-DD.
 */
export function toLocalDateISO(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string into a UTC midnight timestamp to compute exact
 * calendar-day differences immune to daylight saving shifts.
 */
function parseDateUTC(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Returns a new YYYY-MM-DD date string shifted by `deltaDays`.
 */
export function addDaysISO(dateStr: string, deltaDays: number): string {
  const utcMs = parseDateUTC(dateStr) + deltaDays * 86_400_000;
  const dt = new Date(utcMs);
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns the exact signed number of calendar days from `startDateStr` to `endDateStr`.
 * Example: daysBetween('2026-12-06', '2026-12-09') === 3.
 */
export function daysBetweenISO(startDateStr: string, endDateStr: string): number {
  const ms = parseDateUTC(endDateStr) - parseDateUTC(startDateStr);
  return Math.round(ms / 86_400_000);
}

/**
 * Formats a YYYY-MM-DD date into a readable clinical date, e.g., "Dec 9, 2026".
 */
export function formatClinicalDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Formats an ISO timestamp into a concise date & time string.
 */
export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
