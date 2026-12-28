// CareFlow schedules are in Bangladesh time (UTC+06:00).
// Returns the start (inclusive) and end (exclusive) of the Dhaka calendar day
// that contains `date`, as UTC Date objects ready to use in Prisma queries.
export function getDhakaDayRange(date: Date): { start: Date; end: Date } {
  // 'en-CA' formats dates as YYYY-MM-DD
  const day = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
  }).format(date);
  const start = new Date(`${day}T00:00:00+06:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}
