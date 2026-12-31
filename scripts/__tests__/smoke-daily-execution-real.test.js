const { assertCategorySummary, assertDailyPlanSummary } = require('../smoke-daily-execution-real');

describe('daily execution real smoke contract', () => {
  it('category summary의 표시명과 count 계약을 확인한다', () => {
    expect(() =>
      assertCategorySummary(
        [
          {
            category: '업무',
            displayName: '업무',
            taskCount: 5,
            inboxCount: 1,
            todayCount: 3,
            doneCount: 1,
          },
        ],
        '업무',
        5,
      ),
    ).not.toThrow();
  });

  it('category 누락과 잘못된 count를 실패로 판정한다', () => {
    expect(() => assertCategorySummary([], '업무', 1)).toThrow('category summary missing');
    expect(() =>
      assertCategorySummary(
        [
          {
            category: '업무',
            displayName: '업무',
            taskCount: 0,
            inboxCount: 0,
            todayCount: 0,
            doneCount: 0,
          },
        ],
        '업무',
        1,
      ),
    ).toThrow('taskCount');
  });

  it('daily plan summary의 정확한 집계를 확인한다', () => {
    const expected = {
      date: '2026-09-06',
      status: 'CONFIRMED',
      plannedFocusCount: 3,
      completedCount: 1,
      movedToOtherDateCount: 1,
      movedToInboxCount: 1,
      undecidedCount: 0,
    };

    expect(() => assertDailyPlanSummary(expected, expected)).not.toThrow();
    expect(() => assertDailyPlanSummary({ ...expected, undecidedCount: 1 }, expected)).toThrow(
      'undecidedCount',
    );
  });
});

describe('guest renewal uses the existing access-token contract', () => {
  const { main } = require('../smoke-daily-execution-real');
  let originalFetch;
  const guest = {
    tokenType: 'Bearer',
    accessToken: 'synthetic-old',
    expiresAt: '2030-01-01T00:00:00',
    user: { id: 42, accountType: 'GUEST' },
  };
  const renewed = { ...guest, accessToken: 'synthetic-new' };
  const response = (data, status = 200) => ({
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify({ status: status < 300 ? 'success' : 'fail', data }),
  });

  beforeEach(() => {
    originalFetch = global.fetch;
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  function arrange(refreshResponse = response(renewed)) {
    global.fetch = jest.fn(async (url) => {
      if (url.endsWith('/auth/guest')) return response(guest, 201);
      if (url.endsWith('/auth/guest/refresh')) return refreshResponse;
      throw new Error('stop-after-renewal');
    });
  }

  it('continues without a guest refreshToken and uses the renewed bearer for tasks', async () => {
    arrange();
    await expect(main()).rejects.toThrow('stop-after-renewal');
    expect(global.fetch.mock.calls.map(([url]) => new URL(url).pathname)).toEqual([
      '/api/v1/auth/guest',
      '/api/v1/auth/guest/refresh',
      '/api/v1/tasks/quick-capture',
    ]);
    expect(global.fetch.mock.calls[1][1].headers.Authorization).toBe('Bearer synthetic-old');
    expect(global.fetch.mock.calls[2][1].headers.Authorization).toBe('Bearer synthetic-new');
    expect(global.fetch.mock.calls[1][1].body).toBeUndefined();
  });

  it.each([
    ['different identity', { ...renewed, user: { id: 43, accountType: 'GUEST' } }, 'identity'],
    ['registered account', { ...renewed, user: { id: 42, accountType: 'USER' } }, 'identity'],
    ['missing token', { ...renewed, accessToken: '' }, 'access token'],
  ])('does not reach tasks after %s', async (_, token, message) => {
    arrange(response(token));
    await expect(main()).rejects.toThrow(message);
    expect(global.fetch.mock.calls).toHaveLength(2);
  });

  it('propagates failed renewal before any task write', async () => {
    arrange(response(null, 401));
    await expect(main()).rejects.toThrow('/api/v1/auth/guest/refresh failed');
    expect(global.fetch.mock.calls).toHaveLength(2);
  });
});
