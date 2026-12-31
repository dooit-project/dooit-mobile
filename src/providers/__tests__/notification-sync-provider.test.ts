import { createNotificationSyncRunner } from '../notification-sync-provider';

describe('notification sync runner', () => {
  it('겹친 활성화 요청은 진행 중인 동기화를 공유한다', async () => {
    let resolveSync: (() => void) | undefined;
    const sync = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSync = resolve;
        }),
    );
    const runSync = createNotificationSyncRunner(sync);

    const first = runSync();
    const second = runSync();

    expect(first).toBe(second);
    expect(sync).toHaveBeenCalledTimes(1);

    resolveSync?.();
    await first;
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it('삭제가 겹치면 진행 중인 예약이 끝난 뒤 최신 후보를 다시 읽고 연속 변경도 놓치지 않는다', async () => {
    let release!: () => void;
    let started!: () => void;
    const second = new Promise<void>((resolve) => {
      started = resolve;
    });
    const scheduled = new Set<number>();
    let candidates = [1];
    const sync = jest.fn(async () => {
      const snapshot = candidates;
      if (snapshot.length) {
        if (snapshot.includes(2)) started();
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      }
      scheduled.clear();
      snapshot.forEach((id) => scheduled.add(id));
    });
    const run = createNotificationSyncRunner(sync);
    const first = run();
    candidates = [2];
    expect(run('change')).toBe(first);
    expect(run('change')).toBe(first);
    expect(sync).toHaveBeenCalledTimes(1);
    release();
    await Promise.race([first, second]);
    expect(sync).toHaveBeenCalledTimes(2);
    candidates = [];
    expect(run('change')).toBe(first);
    release();
    await first;
    expect(sync).toHaveBeenCalledTimes(3);
    expect(scheduled.size).toBe(0);
  });

  it('실패 도중 들어온 변경은 활성화 없이 다시 처리한다', async () => {
    const sync = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    const run = createNotificationSyncRunner(sync);
    const pending = run();
    void run('change');
    await pending;
    expect(sync).toHaveBeenCalledTimes(2);
  });

  it('실패를 앱 흐름으로 전파하지 않고 다음 동기화를 허용한다', async () => {
    const sync = jest
      .fn<Promise<void>, []>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(undefined);
    const runSync = createNotificationSyncRunner(sync);

    await expect(runSync()).resolves.toBeUndefined();
    await expect(runSync()).resolves.toBeUndefined();
    expect(sync).toHaveBeenCalledTimes(2);
  });
});
