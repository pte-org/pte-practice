const UNITS: ReadonlyArray<[Intl.RelativeTimeFormatUnit, number]> = [["day", 86_400], ["hour", 3_600], ["minute", 60]];
/** Older than this shows the date, as "45 days ago" is harder to place than a date. */
const MAX_RELATIVE_SECONDS = 7 * 86_400;

/** "2 hours ago" for the last week, the plain date before that; null when there is no usable time. */
export function formatRelativeTime(value: string | null, locale: string, now = new Date()): string | null {
  const date = new Date(value ?? "");
  if (Number.isNaN(date.getTime())) return null;
  const seconds = Math.max(0, (now.getTime() - date.getTime()) / 1000);
  if (seconds >= MAX_RELATIVE_SECONDS) return date.toLocaleDateString(locale);
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const [unit, size] = UNITS.find(([, length]) => seconds >= length) ?? ["second", Infinity];
  return format.format(size === Infinity ? 0 : -Math.floor(seconds / size), unit);
}
