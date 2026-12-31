import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { ActivityIndicator, Pressable, TextInput } from 'react-native';
import {
  AppText,
  Button,
  ConfirmDialog,
  DetailSheet,
  IconButton,
  InlineNotice,
  TextField,
} from '@/components/ui';
import { ApiClientError } from '@/services/api/api-error';
import { WorkspaceNoteSheet } from '../workspace-note-sheet';
import { WorkspaceNotesSection } from '../workspace-notes-section';
import { WorkspaceNoteCheckbox } from '../workspace-note-checkbox';
import type { WorkspaceNotesController } from '../use-workspace-notes';
import type { WorkspaceNote } from '@/types/workspace-note';

jest.mock('expo-symbols', () => ({ SymbolView: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/theme', () => {
  const actual = jest.requireActual('@/theme');
  return { ...actual, useAppTheme: () => actual.lightTheme };
});
const note: WorkspaceNote = {
  id: 7,
  workspaceId: 10,
  title: '장보기',
  body: '장을 볼 때 같이 확인해요.',
  version: 4,
  createdAt: '2026-12-14T00:00:00',
  updatedAt: '2026-12-14T00:00:00',
  items: [
    {
      id: 71,
      title: '우유',
      checked: true,
      sortOrder: 0,
      createdAt: '2026-12-14T00:00:00',
      updatedAt: '2026-12-14T00:00:00',
    },
  ],
};
let screen: ReactTestRenderer;
const write = jest.fn();
const close = jest.fn();
function controller(patch: Partial<WorkspaceNotesController> = {}) {
  return {
    notes: [note],
    canRead: true,
    canWrite: true,
    busy: false,
    issue: null,
    error: null,
    isPending: false,
    write,
    ...patch,
  } as unknown as WorkspaceNotesController;
}
const button = (text: string) =>
  screen.root.findAllByType(Button).find((node) => node.props.children === text)!;
const input = (label: string) =>
  screen.root.findAllByType(TextInput).find((node) => node.props.accessibilityLabel === label)!;
const edit = (label: string, text: string) => act(() => input(label).props.onChangeText(text));
const press = (text: string) => act(() => button(text).props.onPress());
function mount(
  source: WorkspaceNote | null,
  editing = true,
  patch: Partial<WorkspaceNotesController> = {},
) {
  act(() => {
    screen = create(
      <WorkspaceNoteSheet
        initialNote={source}
        startEditing={editing}
        controller={controller(patch)}
        onClose={close}
      />,
    );
  });
}
beforeEach(() => {
  write.mockReset().mockResolvedValue({ ok: false });
  close.mockClear();
});
afterEach(() => act(() => screen?.unmount()));

test('title-only creation discloses optional fields and keeps backend creation checklist false', async () => {
  mount(null);
  expect(screen.root.findAllByType(TextInput).map((node) => node.props.accessibilityLabel)).toEqual(
    ['노트 제목'],
  );
  edit('노트 제목', '약속');
  await act(async () => button('저장').props.onPress());
  expect(write).toHaveBeenCalledWith({
    kind: 'create',
    input: { title: '약속', body: null, items: [] },
  });
  press('본문 추가');
  edit('본문', '전체\n본문');
  press('체크 항목 추가');
  edit('항목 1', '항목');
  await act(async () => button('저장').props.onPress());
  expect(write).toHaveBeenLastCalledWith({
    kind: 'create',
    input: { title: '약속', body: '전체\n본문', items: [{ title: '항목' }] },
  });
  expect(input('본문').props.value).toBe('전체\n본문');
});
test('edit preserves seen version, stable item IDs and full body, and can remove body/all items', async () => {
  mount(note);
  edit('노트 제목', '수정');
  await act(async () => button('저장').props.onPress());
  expect(write).toHaveBeenLastCalledWith({
    kind: 'replace',
    noteId: 7,
    input: {
      title: '수정',
      body: note.body,
      expectedVersion: 4,
      items: [{ id: 71, title: '우유', checked: true }],
    },
  });
  press('본문 제거');
  press('제거');
  await act(async () => button('저장').props.onPress());
  expect(write).toHaveBeenLastCalledWith({
    kind: 'replace',
    noteId: 7,
    input: { title: '수정', body: null, expectedVersion: 4, items: [] },
  });
});
test('unchanged/restored text closes directly, dirty close keeps draft until explicit discard', () => {
  mount(note);
  act(() => screen.root.findByType(DetailSheet).props.onClose());
  expect(close).toHaveBeenCalledTimes(1);
  edit('노트 제목', '바뀐 내용');
  act(() => screen.root.findByType(DetailSheet).props.onClose());
  expect(screen.root.findAllByType(ConfirmDialog)).toHaveLength(1);
  act(() => screen.root.findByType(ConfirmDialog).props.onCancel());
  expect(input('노트 제목').props.value).toBe('바뀐 내용');
  edit('노트 제목', note.title);
  act(() => screen.root.findByType(DetailSheet).props.onClose());
  expect(close).toHaveBeenCalledTimes(2);
  edit('노트 제목', '다시 변경');
  act(() => screen.root.findByType(DetailSheet).props.onClose());
  act(() => screen.root.findByType(ConfirmDialog).props.onConfirm());
  expect(close).toHaveBeenCalledTimes(3);
});
test('field-linked validation preserves text and only clears the edited field error', async () => {
  mount(null);
  press('체크 항목 추가');
  await act(async () => button('저장').props.onPress());
  expect(write).not.toHaveBeenCalled();
  expect(input('노트 제목').props['aria-invalid']).toBe(true);
  expect(input('항목 1').props['aria-invalid']).toBe(true);
  edit('노트 제목', '복구');
  expect(input('노트 제목').props['aria-invalid']).toBeUndefined();
  expect(input('항목 1').props['aria-invalid']).toBe(true);
  edit('항목 1', '우유');
  await act(async () => button('저장').props.onPress());
  expect(write).toHaveBeenCalledTimes(1);
});
test('conflict preserves draft and seen version, requires explicit discard to start fresh editing', () => {
  mount(note);
  edit('노트 제목', '보존 초안');
  const issue = {
    kind: 'conflict',
    ready: true,
    recovering: false,
    latest: { ...note, version: 5, title: '현재 서버' },
    message: '최신 내용 확인',
    operation: {
      kind: 'replace',
      noteId: 7,
      input: { title: '보존 초안', expectedVersion: 4, items: [] },
    },
  } satisfies NonNullable<WorkspaceNotesController['issue']>;
  const acknowledge = jest.fn();
  act(() =>
    screen.update(
      <WorkspaceNoteSheet
        initialNote={note}
        startEditing
        controller={controller({ issue, acknowledge })}
        onClose={close}
      />,
    ),
  );
  expect(input('노트 제목').props.value).toBe('보존 초안');
  expect(button('저장').props.disabled).toBe(true);
  press('최신 내용으로 새 편집');
  expect(acknowledge).not.toHaveBeenCalled();
  act(() => screen.root.findByType(ConfirmDialog).props.onConfirm());
  expect(input('노트 제목').props.value).toBe('현재 서버');
  expect(acknowledge).toHaveBeenCalledTimes(1);
  expect(write).not.toHaveBeenCalled();
});
test('flat list exposes separate detail/expansion controls, one checklist, explicit checkbox state and pure memo no arrow', () => {
  const trip = {
    ...note,
    id: 8,
    title: '여행',
    items: [{ ...note.items[0], id: 81, checked: false }],
  };
  const memo = { ...note, id: 9, title: '약속', items: [] };
  act(() => {
    screen = create(
      <WorkspaceNotesSection controller={controller({ notes: [note, trip, memo] })} />,
    );
  });
  const expand = (title: string) =>
    screen.root
      .findAllByType(IconButton)
      .find((node) => node.props.accessibilityLabel === `${title} 체크 항목 펼치기`)!;
  act(() => expand('장보기').props.onPress());
  expect(
    screen.root.findAllByType(WorkspaceNoteCheckbox).map((node) => node.props.checked),
  ).toEqual([true]);
  act(() => expand('여행').props.onPress());
  expect(
    screen.root.findAllByType(WorkspaceNoteCheckbox).map((node) => node.props.checked),
  ).toEqual([false]);
  expect(
    screen.root
      .findAllByType(Pressable)
      .some((node) => node.props.accessibilityLabel === '약속 체크 항목 펼치기'),
  ).toBe(false);
  const checkbox = screen.root.findAll((node) => node.props.accessibilityRole === 'checkbox')[0];
  expect(checkbox.props.accessibilityState).toEqual({ checked: false, disabled: false });
  expect(checkbox.props['aria-checked']).toBe(false);
  expect(checkbox.props['aria-disabled']).toBe(false);
  act(() => checkbox.props.onPress());
  expect(write).toHaveBeenCalledWith(
    expect.objectContaining({
      kind: 'check',
      noteId: 8,
      itemId: 81,
      checked: true,
      expectedVersion: 4,
    }),
  );
});
test('viewer detail exposes full text and checked but disables writing', () => {
  mount(note, false, { canWrite: false });
  expect(screen.root.findByType(WorkspaceNoteCheckbox).props.disabled).toBe(true);
  expect(screen.root.findAllByType(Button)).toHaveLength(0);
});

test('delete retains the version seen at confirmation and uses the deleted-trigger fallback', async () => {
  const deleted = jest.fn();
  act(() => {
    screen = create(
      <WorkspaceNoteSheet
        initialNote={note}
        startEditing={false}
        controller={controller()}
        onClose={close}
        onDeleted={deleted}
      />,
    );
  });
  press('삭제');
  act(() =>
    screen.update(
      <WorkspaceNoteSheet
        initialNote={note}
        startEditing={false}
        controller={controller({ notes: [{ ...note, version: 5 }] })}
        onClose={close}
        onDeleted={deleted}
      />,
    ),
  );
  write.mockResolvedValueOnce({ ok: true, note: null });
  await act(async () => screen.root.findByType(ConfirmDialog).props.onConfirm());
  expect(write).toHaveBeenCalledWith({ kind: 'delete', noteId: 7, expectedVersion: 4 });
  expect(deleted).toHaveBeenCalledTimes(1);
  expect(close).not.toHaveBeenCalled();
});

test('다른 노트의 충돌을 열어 둔 상세에서 복구하거나 저장할 수 없다', async () => {
  const other = { ...note, id: 8, title: '여행', body: '다른 메모', items: [] };
  const readDetail = jest.fn().mockResolvedValue(other);
  const issue: NonNullable<WorkspaceNotesController['issue']> = {
    kind: 'conflict',
    operation: {
      kind: 'check',
      noteId: 7,
      itemId: 71,
      itemTitle: '우유',
      expectedVersion: 3,
      checked: false,
    },
    latest: note,
    recovering: false,
    ready: true,
    message: '다른 수정이 먼저 저장됐어요.',
  };
  const patch = { notes: [note, other], readDetail, issue, acknowledge: jest.fn() };
  act(() => {
    screen = create(<WorkspaceNotesSection controller={controller(patch)} />);
  });
  const open = screen.root.findAll(
    (n) => n.props.accessibilityLabel === '여행 상세 보기' && typeof n.props.onPress === 'function',
  )[0];
  expect(open).toBeDefined();
  expect(open.props.disabled).not.toBe(true);
  await act(async () => {
    open.props.onPress();
    await Promise.resolve();
  });
  expect(readDetail).toHaveBeenCalledWith(8);
  expect(screen.root.findByType(WorkspaceNoteSheet).props.initialNote.id).toBe(8);
  expect(Boolean(button('최신 내용으로 새 편집'))).toBe(false);
  expect(button('편집').props.disabled).toBe(true);
  expect(write).not.toHaveBeenCalled();
});
test('저장 대기 중 본문 제거로 초안을 잃지 않는다', () => {
  mount(note, true, { busy: true });
  expect(input('본문').props.value).toBe(note.body);
  const remove = button('본문 제거');
  expect(remove).toBeDefined();
  if (!remove.props.disabled) press('본문 제거');
  act(() =>
    screen.update(
      <WorkspaceNoteSheet
        initialNote={note}
        startEditing
        controller={controller({ busy: false })}
        onClose={close}
      />,
    ),
  );
  if (button('본문 추가')) press('본문 추가');
  expect(input('본문')?.props.value).toBe(note.body);
  expect(button('본문 제거').props.disabled).toBeFalsy();
});

test('다른 노트의 응답 불명은 현재 초안에 노출하지 않으면서 전체 저장 잠금을 유지한다', () => {
  const other = { ...note, id: 8, title: '여행', body: '여행 초안', items: [] };
  const acknowledge = jest.fn();
  mount(other, true, {
    notes: [note, other],
    acknowledge,
    issue: {
      kind: 'uncertain',
      operation: { kind: 'delete', noteId: note.id, expectedVersion: note.version },
      ready: true,
      recovering: false,
      latest: note,
      message: '다른 노트 저장 여부를 알 수 없어요.',
    },
  });
  expect(Boolean(button('최신 내용으로 새 편집'))).toBe(false);
  expect(input('노트 제목').props['aria-invalid']).toBeUndefined();
  expect(button('저장').props.disabled).toBe(true);
  press('저장');
  expect(write).not.toHaveBeenCalled();
  expect(acknowledge).not.toHaveBeenCalled();
  expect(input('본문').props.value).toBe(other.body);
});

test('저장 대기 중 제목만 있는 초안에 본문을 추가할 수 없다', () => {
  mount(null, true, { busy: true });
  expect(button('본문 추가').props.disabled).toBe(true);
  expect(input('노트 제목').props.editable).toBe(false);
  press('저장');
  expect(write).not.toHaveBeenCalled();
});

test('불러오는 중 이름을 실제 progress indicator에 전달한다', () => {
  act(() => {
    screen = create(<WorkspaceNotesSection controller={controller({ isPending: true })} />);
  });
  expect(screen.root.findByType(ActivityIndicator).props.accessibilityLabel).toBe(
    '공유 노트 불러오는 중',
  );
});

function generalIssue(kind: 'error' | 'conflict' | 'uncertain') {
  return {
    kind,
    message: '저장 실패는 제목 오류가 아니에요.',
    operation: {
      kind: 'replace',
      noteId: note.id,
      input: {
        title: note.title,
        body: note.body,
        expectedVersion: note.version,
        items: note.items.map(({ id, title, checked }) => ({ id, title, checked })),
      },
    },
    ready: kind === 'error',
    recovering: false,
  } satisfies NonNullable<WorkspaceNotesController['issue']>;
}

test.each([
  { error: new ApiClientError('서버 오류', { kind: 'http', status: 503 }) },
  { issue: generalIssue('conflict') },
])('V1 recovery notice gives copy the full row before its action: %p', (patch) => {
  act(() => {
    screen = create(<WorkspaceNotesSection controller={controller(patch)} />);
  });
  expect(screen.root.findByType(InlineNotice).props.actionPosition).toBe('bottom');
});

test('V1 normal populated notes do not gain a recovery notice', () => {
  act(() => {
    screen = create(<WorkspaceNotesSection controller={controller()} />);
  });
  expect(screen.root.findAllByType(InlineNotice)).toHaveLength(0);
  expect(Boolean(button('노트 추가'))).toBe(true);
});

test.each(['error', 'conflict', 'uncertain'] as const)(
  'V2 general %s issue is announced once and does not invalidate a valid title',
  (kind) => {
    const issue = generalIssue(kind);
    mount(note, true, { issue });
    expect(input('노트 제목').props['aria-invalid']).toBeUndefined();
    expect(input('노트 제목').props['aria-describedby']).toBeUndefined();
    expect(input('노트 제목').props.value).toBe(note.title);
    expect(
      screen.root.findAllByType(AppText).filter((node) => node.props.children === issue.message),
    ).toHaveLength(1);
    expect(write).not.toHaveBeenCalled();
  },
);

test('V2 actual field errors remain linked only to invalid fields with a general issue', async () => {
  mount(note, true, { issue: generalIssue('error') });
  edit('항목 1', '');
  await act(async () => button('저장').props.onPress());
  expect(input('항목 1').props['aria-invalid']).toBe(true);
  expect(input('항목 1').props.accessibilityHint).toBe('항목을 1~120자 안으로 입력해 주세요.');
  const itemField = screen.root
    .findAllByType(TextField)
    .find((node) => node.props.accessibilityLabel === '항목 1')!;
  expect(
    screen.root
      .findAllByType(AppText)
      .find((node) => node.props.nativeID === itemField.props.errorMessageId)?.props.children,
  ).toBe('항목을 1~120자 안으로 입력해 주세요.');
  expect(input('노트 제목').props['aria-invalid']).toBeUndefined();
  edit('노트 제목', '');
  await act(async () => button('저장').props.onPress());
  expect(input('노트 제목').props['aria-invalid']).toBe(true);
  expect(
    screen.root
      .findAllByType(TextField)
      .find((node) => node.props.accessibilityLabel === '노트 제목')?.props.errorMessageId,
  ).toBeTruthy();
  expect(input('노트 제목').props.accessibilityHint).toBe('제목을 1~100자 안으로 입력해 주세요.');
  expect(write).not.toHaveBeenCalled();
});

test('V2 failed writes preserve the draft and retry only after another explicit save', async () => {
  mount(note);
  edit('노트 제목', '보존할 제목');
  edit('본문', '보존할 본문');
  await act(async () => button('저장').props.onPress());
  act(() => {
    screen.update(
      <WorkspaceNoteSheet
        initialNote={note}
        startEditing
        controller={controller({ issue: generalIssue('error') })}
        onClose={close}
      />,
    );
  });
  expect(input('노트 제목').props.value).toBe('보존할 제목');
  expect(input('본문').props.value).toBe('보존할 본문');
  expect(button('저장').props.disabled).toBeFalsy();
  expect(write).toHaveBeenCalledTimes(1);
  await act(async () => button('저장').props.onPress());
  expect(write).toHaveBeenCalledTimes(2);
  expect(write.mock.calls.map(([operation]) => operation.input.expectedVersion)).toEqual([4, 4]);
});
