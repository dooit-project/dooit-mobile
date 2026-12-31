import { mockApiClient } from '@/services/api/mock-api-client';
import type { TaskResponse } from '@/types';
import { buildInboxTask, inboxLink } from '../inbox-capture';

const path = '/api/v1/tasks';
const address = 'https://example.org/trip?ref=notes&item=2#route';

test.each(['내일 책 빌리기', address, '주말 여행 코스 ' + address])(
  '날짜 없는 기록과 오늘 이동 후 원문 유지 %s',
  async (text) => {
    const task = await mockApiClient.post<TaskResponse>(path, buildInboxTask(text));
    expect(task).toMatchObject({
      status: 'INBOX',
      plannedDate: null,
      startAt: null,
      notificationEnabled: false,
    });
    const list = await mockApiClient.get<TaskResponse[]>(path + '/inbox');
    expect(list.filter((row) => row.id === task.id)).toHaveLength(1);
    await mockApiClient.patch(path + '/' + task.id + '/today', undefined, {
      query: { date: '2026-12-30' },
    });
    const moved = await mockApiClient.get<TaskResponse>(path + '/' + task.id);
    expect(moved.status).toBe('TODAY');
    expect(moved.description ?? moved.title).toBe(text);
    if (text.includes(address)) expect(inboxLink(moved.description)?.address).toBe(address);
  },
);
test('URL만 붙여넣어도 제목이 생기고 링크에 붙은 문자는 손실되지 않는다', () => {
  const url = 'https://example.org/a_(b)';
  expect(buildInboxTask(url)).toMatchObject({ title: 'example.org', description: url });
  expect(inboxLink(url)?.address).toBe(url);
});
test.each([
  'javascript:alert(1)',
  'file:///hidden',
  'https://a:b@example.org',
  'https://',
  'http://bad\\host',
])('잘못된 링크는 실행할 수 없다 %s', (value) => expect(inboxLink(value)).toBeNull());
test('긴 메모는 원문을 보존하고 너무 길면 저장 전에 알린다', () => {
  const text = '가'.repeat(28) + '🌿' + '나'.repeat(270);
  expect(buildInboxTask(text)).toMatchObject({ title: '가'.repeat(28) + '…', description: text });
  expect(() => buildInboxTask(text + '!')).toThrow('300자');
  expect(() => buildInboxTask(' ')).toThrow();
});
