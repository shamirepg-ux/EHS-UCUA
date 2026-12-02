import { ObservationRecord, ReportPeriod } from '../types/safety';

export interface DateRangeResult {
  startDate: string;
  endDate: string;
  label: string;
}

function toYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayLocalDate(): string {
  return toYmd(new Date());
}

export function getPeriodDateRange(
  period: ReportPeriod,
  anchorDateStr: string,
  customStart?: string,
  customEnd?: string
): DateRangeResult {
  const safeAnchor = anchorDateStr || toYmd(new Date());
  const [y, m, d] = safeAnchor.split('-').map((n) => parseInt(n, 10));
  const anchor = new Date(y, (m || 1) - 1, d || 1);

  if (period === 'Daily') {
    return {
      startDate: safeAnchor,
      endDate: safeAnchor,
      label: `Daily Report (${safeAnchor})`,
    };
  }

  if (period === 'Weekly') {
    // Monday to Sunday week containing anchor date
    const dayOfWeek = anchor.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(anchor);
    monday.setDate(anchor.getDate() + diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const startDate = toYmd(monday);
    const endDate = toYmd(sunday);
    return {
      startDate,
      endDate,
      label: `Weekly Report (${startDate} to ${endDate})`,
    };
  }

  if (period === 'Monthly') {
    const firstDay = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const lastDay = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
    const monthName = firstDay.toLocaleDateString('en-MY', { month: 'long', year: 'numeric' });
    return {
      startDate: toYmd(firstDay),
      endDate: toYmd(lastDay),
      label: `Monthly Report (${monthName})`,
    };
  }

  const start = customStart || safeAnchor;
  const end = customEnd || safeAnchor;
  return {
    startDate: start <= end ? start : end,
    endDate: start <= end ? end : start,
    label: `Custom Report (${start <= end ? start : end} to ${start <= end ? end : start})`,
  };
}

export function filterObservationsByDateRange(
  records: ObservationRecord[],
  startDate: string,
  endDate: string
): ObservationRecord[] {
  return records.filter((rec) => rec.date >= startDate && rec.date <= endDate);
}
