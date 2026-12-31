import type { LocalDateString } from '@/types';

// The longest two-digit year range needs 140 points at the default label size.
const YEAR_RANGE_WIDTH = 140;

export function formatReviewWeek(
  start: LocalDateString,
  end: LocalDateString,
  today: LocalDateString,
  availableWidth: number,
) {
  const currentYear = today.slice(0, 4);
  const showYear =
    availableWidth >= YEAR_RANGE_WIDTH &&
    (!start.startsWith(currentYear) || !end.startsWith(currentYear));
  const dateLabel = (date: LocalDateString) =>
    `${showYear ? date.slice(2, 4) + '.' : ''}${Number(date.slice(5, 7))}.${Number(date.slice(8, 10))}`;
  return `${dateLabel(start)} ~ ${dateLabel(end)}`;
}
