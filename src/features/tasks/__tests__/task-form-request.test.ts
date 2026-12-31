import { buildTaskFormRequest, type TaskFormValues } from '../task-form-request';

const values: TaskFormValues = {
  title: '  일정  ',
  description: '  ',
  category: '',
  estimatedDurationMinutes: '',
  type: 'SCHEDULE',
  allDay: false,
  scheduleDate: '2026-12-30',
  startTime: '09:00',
  endTime: '',
  recurrenceMode: 'NONE',
  recurrenceFrequency: 'WEEKLY',
  recurrenceInterval: '2',
  notificationTiming: 'AT_START',
};

test('첫 오류는 제목·일정·반복·예상 시간 순서와 원래 문구를 보존한다', () => {
  let input: TaskFormValues = {
    ...values,
    title: ' ',
    scheduleDate: '2026-02-30',
    startTime: '25:00',
    endTime: '08:00',
    recurrenceMode: 'CUSTOM',
    recurrenceInterval: '100',
    estimatedDurationMinutes: '4',
  };
  const check = (field: string, message: string) =>
    expect(buildTaskFormRequest(input, values, false)).toStrictEqual({ ok: false, field, message });
  check('title', '제목을 입력해 주세요.');
  input = { ...input, title: '일정' };
  check('scheduleDate', '존재하지 않는 날짜예요. 일정 날짜를 다시 확인해 주세요.');
  input = { ...input, scheduleDate: '2026-12-30' };
  check('startTime', '시작 시간을 HH:mm 형식으로 입력해 주세요.');
  input = { ...input, startTime: '09:00' };
  check('endTime', '종료 시간은 시작 시간 이후여야 합니다.');
  input = { ...input, endTime: '' };
  check('recurrenceMode', '반복 간격은 1부터 99 사이의 숫자로 입력해 주세요.');
  input = { ...input, recurrenceInterval: '99' };
  check('estimatedDurationMinutes', '예상 시간은 5분 이상 1440분 이하로 입력해 주세요.');
});

test.each([
  ['1', '5', 1, 5, 'FREQ=WEEKLY;BYDAY=WE'],
  ['99', '1440', 99, 1440, 'FREQ=WEEKLY;INTERVAL=99;BYDAY=WE'],
  ['1e0', ' 00005 ', 1, 5, 'FREQ=WEEKLY;BYDAY=WE'],
] as const)(
  '기존 숫자 해석과 허용 경계를 그대로 사용한다 (%s / %s)',
  (interval, duration, expectedInterval, expectedDuration, expectedRule) => {
    const result = buildTaskFormRequest(
      {
        ...values,
        recurrenceMode: 'CUSTOM',
        recurrenceInterval: interval,
        estimatedDurationMinutes: duration,
      },
      values,
      false,
    );
    expect(result).toStrictEqual({
      ok: true,
      request: {
        title: '일정',
        description: null,
        category: null,
        estimatedDurationMinutes: expectedDuration,
        type: 'SCHEDULE',
        allDay: false,
        startAt: '2026-12-30T09:00:00',
        endAt: null,
        recurrence: {
          frequency: 'WEEKLY',
          interval: expectedInterval,
          recurrenceRule: expectedRule,
          timeZone: 'Asia/Seoul',
          byDays: ['WE'],
          byMonthDays: null,
        },
        notificationEnabled: true,
        notifyAt: null,
      },
    });
  },
);

test('종일은 숨겨진 시각을 검사하지 않고 새 월간 반복·알림 off의 전체 객체를 구성한다', () => {
  const input = Object.freeze({
    ...values,
    allDay: true,
    startTime: '25:00',
    endTime: '08:00',
    recurrenceMode: 'MONTHLY' as const,
    notificationTiming: 'OFF' as const,
  });
  expect(buildTaskFormRequest(input, Object.freeze({ ...values }), false)).toStrictEqual({
    ok: true,
    request: {
      title: '일정',
      description: null,
      category: null,
      estimatedDurationMinutes: null,
      type: 'SCHEDULE',
      allDay: true,
      startAt: '2026-12-30T00:00:00',
      endAt: '2026-12-31T00:00:00',
      recurrence: {
        frequency: 'MONTHLY',
        interval: 1,
        recurrenceRule: 'FREQ=MONTHLY;BYMONTHDAY=30',
        timeZone: 'Asia/Seoul',
        byDays: null,
        byMonthDays: [30],
      },
      notificationEnabled: false,
      notifyAt: null,
    },
  });
});

test('편집 중 날짜만 변경하면 반복 키는 undefined이고 간격 문자열 변경은 같은 숫자여도 재전송한다', () => {
  const initial: TaskFormValues = { ...values, recurrenceMode: 'CUSTOM' };
  const moved = { ...initial, scheduleDate: '2027-01-01' };
  const unchanged = buildTaskFormRequest(moved, initial, true);
  expect(unchanged.ok).toBe(true);
  if (!unchanged.ok) throw new Error(unchanged.message);
  expect(unchanged.request).toHaveProperty('recurrence', undefined);
  const changed = buildTaskFormRequest({ ...moved, recurrenceInterval: '02' }, initial, true);
  expect(changed.ok).toBe(true);
  if (!changed.ok) throw new Error(changed.message);
  expect(changed.request.recurrence).toStrictEqual({
    frequency: 'WEEKLY',
    interval: 2,
    recurrenceRule: 'FREQ=WEEKLY;INTERVAL=2;BYDAY=FR',
    timeZone: 'Asia/Seoul',
    byDays: ['FR'],
    byMonthDays: null,
  });
});
