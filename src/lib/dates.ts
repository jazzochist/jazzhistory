const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export type Certainty = 'firm' | 'about' | 'disputed';

/** '1922-07-08' reads "8 July 1922"; '1922-07' reads "July 1922"; '1922' stays as it is. */
export function readable(date: string): string {
  const [y, m, d] = date.split('-');
  if (!m) return y;
  const month = MONTHS[Number(m) - 1];
  return d ? `${Number(d)} ${month} ${y}` : `${month} ${y}`;
}

export const year = (date: string): number => Number(date.slice(0, 4));

/** '1926 to 2024', or 'born 1937' for someone living. Empty when neither date is known. */
export function lifespan(born?: string, died?: string): string {
  if (!born) return died ? `died ${year(died)}` : '';
  return died ? `${year(born)} to ${year(died)}` : `born ${year(born)}`;
}

export function withDoubt(date: string, certainty: Certainty): string {
  if (certainty === 'about') return `about ${readable(date)}`;
  if (certainty === 'disputed') return `${readable(date)} (disputed)`;
  return readable(date);
}

/** Compares only as far as both dates are known, so 1922 and 1922-07 are not out of order. */
export function isAfter(a: string, b: string): boolean {
  const n = Math.min(a.length, b.length);
  return a.slice(0, n) > b.slice(0, n);
}

/** The end date of a stay, unless it says no more than the date it began: "1965, until 1965". */
export function endOf(start: string, until?: string): string | undefined {
  return until && !start.startsWith(until) ? readable(until) : undefined;
}
