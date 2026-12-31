import { formatReviewWeek } from '../format-review-week';

it('shows short years on both sides of New Year when there is room', () => {
  expect(formatReviewWeek('2026-12-28', '2027-01-03', '2026-12-31', 150)).toBe('26.12.28 ~ 27.1.3');
  expect(formatReviewWeek('2026-12-28', '2027-01-03', '2027-01-02', 150)).toBe('26.12.28 ~ 27.1.3');
});

it('keeps both endpoints in narrow or enlarged text layouts', () => {
  expect(formatReviewWeek('2026-12-28', '2027-01-03', '2026-12-31', 104)).toBe('12.28 ~ 1.3');
  expect(formatReviewWeek('2026-12-28', '2027-01-03', '2026-12-31', 150 / 1.3)).toBe('12.28 ~ 1.3');
});

it('omits redundant years for this year but identifies historical weeks', () => {
  expect(formatReviewWeek('2026-12-21', '2026-12-27', '2026-12-31', 150)).toBe('12.21 ~ 12.27');
  expect(formatReviewWeek('2025-12-15', '2025-12-21', '2026-12-31', 150)).toBe(
    '25.12.15 ~ 25.12.21',
  );
});
