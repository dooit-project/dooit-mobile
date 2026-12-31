import { useEffect, useId, useRef, useState } from 'react';
import { Modal, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import {
  AppText,
  Button,
  ConfirmDialog,
  DetailSheet,
  IconButton,
  InlineNotice,
  TextField,
} from '@/components/ui';
import { spacing, useAppTheme } from '@/theme';
import { workspaceNoteLimits as limits, type WorkspaceNote } from '@/types/workspace-note';
import type { WorkspaceNotesController } from './use-workspace-notes';
import { noteTitle } from './workspace-note-contract';
import { WorkspaceNoteCheckbox } from './workspace-note-checkbox';

type DraftItem = { key: string; id?: number; title: string; checked: boolean };
type Draft = { title: string; body: string; items: DraftItem[]; version?: number };
const draftOf = (note: WorkspaceNote | null): Draft => ({
  title: note?.title ?? '',
  body: note?.body ?? '',
  version: note?.version,
  items:
    note?.items.map((item) => ({
      key: `saved-${item.id}`,
      id: item.id,
      title: item.title,
      checked: item.checked,
    })) ?? [],
});
const fingerprint = (draft: Draft) =>
  JSON.stringify({
    title: draft.title,
    body: draft.body,
    items: draft.items.map(({ id, title, checked }) => ({ id, title, checked })),
  });

export function WorkspaceNoteSheet({
  initialNote,
  startEditing,
  controller,
  onClose,
  onDeleted,
}: {
  initialNote: WorkspaceNote | null;
  startEditing: boolean;
  controller: WorkspaceNotesController;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const theme = useAppTheme();
  const id = useId();
  const [editing, setEditing] = useState(startEditing);
  const [draft, setDraft] = useState(() => draftOf(initialNote));
  const [baseline, setBaseline] = useState(() => fingerprint(draftOf(initialNote)));
  const [showBody, setShowBody] = useState(Boolean(initialNote?.body));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<'discard' | 'delete' | 'restart' | null>(null);
  const fields = useRef<Record<string, TextInput | null>>({});
  const scroll = useRef<ScrollView>(null);
  const locations = useRef<Record<string, number>>({});
  const nextKey = useRef(1);
  const deleteVersion = useRef<number | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const showingEditor = editing && controller.canWrite;
  const dirty = showingEditor && fingerprint(draft) !== baseline;
  const note = controller.notes?.find((row) => row.id === initialNote?.id) ?? initialNote;
  const pending = controller.issue;
  const issue =
    pending &&
    (pending.operation.kind === 'create'
      ? !initialNote
      : pending.operation.noteId === initialNote?.id)
      ? pending
      : null;
  const blocked = Boolean(pending && pending.kind !== 'error');
  const writable = controller.canWrite && !controller.busy;
  const close = () => {
    if (controller.busy || confirm) return;
    if (dirty) setConfirm('discard');
    else onClose();
  };
  useEffect(() => {
    if (Platform.OS !== 'web' || !dirty) return;
    const prevent = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', prevent);
    return () => window.removeEventListener('beforeunload', prevent);
  }, [dirty]);
  function focusField(field: string) {
    requestAnimationFrame(() => {
      scroll.current?.scrollTo({ y: locations.current[field] ?? 0, animated: false });
      fields.current[field]?.focus();
    });
  }
  function beginEdit(source: WorkspaceNote | null) {
    const next = draftOf(source);
    setDraft(next);
    setBaseline(fingerprint(next));
    setErrors({});
    setShowBody(Boolean(source?.body));
    setEditing(true);
  }
  function change(field: string, value: string) {
    setDraft((current) =>
      field === 'title' || field === 'body'
        ? { ...current, [field]: value }
        : {
            ...current,
            items: current.items.map((item) =>
              item.key === field ? { ...item, title: value } : item,
            ),
          },
    );
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  }
  async function save() {
    if (!writable || blocked) return;
    const nextErrors: Record<string, string> = {};
    try {
      noteTitle(draft.title);
    } catch {
      nextErrors.title = '제목을 1~100자 안으로 입력해 주세요.';
    }
    if (draft.body.length > limits.body) nextErrors.body = '본문은 4000자까지 입력할 수 있어요.';
    for (const item of draft.items) {
      try {
        noteTitle(item.title, limits.itemTitle);
      } catch {
        nextErrors[item.key] = '항목을 1~120자 안으로 입력해 주세요.';
      }
    }
    setErrors(nextErrors);
    const first = Object.keys(nextErrors)[0];
    if (first) {
      focusField(first);
      return;
    }
    const input = {
      title: draft.title,
      body: draft.body || null,
      items: draft.items.map(({ id: itemId, title, checked }) => ({ id: itemId, title, checked })),
    };
    const result = await controller.write(
      initialNote
        ? {
            kind: 'replace',
            noteId: initialNote.id,
            input: { ...input, expectedVersion: draft.version! },
          }
        : {
            kind: 'create',
            input: {
              title: input.title,
              body: input.body,
              items: input.items.map((item) => ({ title: item.title })),
            },
          },
    );
    if (!mounted.current) return;
    if (result.ok) {
      if (!initialNote) onClose();
      else if (result.note) {
        beginEdit(result.note);
        setEditing(false);
      }
    } else requestAnimationFrame(() => scroll.current?.scrollTo({ y: 0, animated: false }));
  }
  function addItem() {
    if (draft.items.length >= limits.items || !writable) return;
    const key = `new-${nextKey.current++}`;
    setDraft((current) => ({
      ...current,
      items: [...current.items, { key, title: '', checked: false }],
    }));
    focusField(key);
  }
  function moveItem(index: number, offset: number) {
    setDraft((current) => {
      const items = [...current.items];
      [items[index], items[index + offset]] = [items[index + offset], items[index]];
      return { ...current, items };
    });
  }
  const field = (name: string, label: string, value: string, limit: number, multiline = false) => {
    const error = errors[name];
    return (
      <View
        key={name}
        style={styles.field}
        onLayout={(event) => {
          locations.current[name] = event.nativeEvent.layout.y;
        }}
      >
        <AppText variant="label" weight="semibold">
          {label}
        </AppText>
        <TextField
          ref={(element) => {
            fields.current[name] = element;
          }}
          accessibilityLabel={label}
          autoComplete="off"
          value={value}
          onChangeText={(text) => change(name, text)}
          maxLength={limit}
          multiline={multiline}
          editable={writable}
          invalid={Boolean(error)}
          errorMessage={error}
          errorMessageId={`${id}-${name}-error`}
          style={multiline ? styles.bodyField : undefined}
        />
        {error ? (
          <AppText
            nativeID={`${id}-${name}-error`}
            accessibilityLiveRegion="polite"
            tone="danger"
            variant="caption"
          >
            {error}
          </AppText>
        ) : null}
      </View>
    );
  };
  return (
    <Modal transparent animationType="none" onRequestClose={close}>
      <DetailSheet
        height={
          showingEditor
            ? draft.items.length > 0
              ? '84%'
              : showBody
                ? 560
                : 420
            : note && (note.body?.length ?? 0) < 240 && note.title.length < 40
              ? Math.min(680, 300 + note.items.length * 44)
              : '84%'
        }
        label={
          showingEditor ? (initialNote ? '공유 노트 편집' : '공유 노트 추가') : '공유 노트 상세'
        }
        returnFocusLabel={initialNote ? `${initialNote.title} 상세 보기` : '노트 추가'}
        onClose={close}
        modalActive={Boolean(confirm)}
        scrollRef={scroll}
        header={
          <View style={styles.heading}>
            <AppText accessibilityRole="header" variant="sectionTitle" weight="bold">
              {showingEditor ? (initialNote ? '노트 편집' : '노트 추가') : '공유 노트'}
            </AppText>
            <IconButton accessibilityLabel="노트 닫기" disabled={controller.busy} onPress={close}>
              <SymbolView
                name={{ ios: 'xmark', android: 'close', web: 'close' }}
                size={20}
                tintColor={theme.colors.text}
              />
            </IconButton>
          </View>
        }
        footer={
          showingEditor ? (
            <Button
              fullWidth
              loading={controller.busy}
              disabled={!controller.canWrite || blocked}
              onPress={() => void save()}
            >
              저장
            </Button>
          ) : undefined
        }
        overlay={
          confirm ? (
            <ConfirmDialog
              title={
                confirm === 'delete' ? '이 노트를 삭제할까요?' : '변경 내용을 저장하지 않을까요?'
              }
              message={
                confirm === 'delete'
                  ? '공간 멤버 모두의 노트 목록에서 사라져요.'
                  : confirm === 'restart'
                    ? '현재 초안을 버리고, 방금 확인한 최신 내용으로 새 편집을 시작해요.'
                    : '작성한 내용을 저장하려면 계속 작성해 주세요.'
              }
              confirmLabel={confirm === 'delete' ? '노트 삭제' : '저장하지 않기'}
              cancelLabel={confirm === 'delete' ? '취소' : '계속 작성'}
              onCancel={() => setConfirm(null)}
              onConfirm={() => {
                const action = confirm;
                setConfirm(null);
                if (action === 'discard') onClose();
                else if (action === 'restart') {
                  beginEdit(issue?.latest ?? note);
                  controller.acknowledge();
                } else if (note)
                  void controller
                    .write({
                      kind: 'delete',
                      noteId: note.id,
                      expectedVersion: deleteVersion.current ?? note.version,
                    })
                    .then((result) => {
                      if (mounted.current && result.ok) (onDeleted ?? onClose)();
                    });
              }}
            />
          ) : undefined
        }
      >
        <View style={styles.content}>
          {issue ? (
            <View style={styles.content}>
              <InlineNotice message={issue.message} tone="danger" />
              {blocked && issue.ready ? (
                <>
                  <AppText variant="label" weight="bold">
                    조회한 최신 내용
                  </AppText>
                  {issue.latest ? (
                    <View style={styles.field}>
                      <AppText weight="bold">{issue.latest.title}</AppText>
                      {issue.latest.body ? <AppText>{issue.latest.body}</AppText> : null}
                      {issue.latest.items.map((item) => (
                        <WorkspaceNoteCheckbox
                          key={item.id}
                          title={item.title}
                          checked={item.checked}
                          disabled
                        />
                      ))}
                    </View>
                  ) : (
                    <AppText>
                      {initialNote
                        ? '최신 목록에 이 노트가 없어요.'
                        : controller.notes?.map((row) => row.title).join('\n') ||
                          '최신 목록에 노트가 없어요.'}
                    </AppText>
                  )}
                  {initialNote && issue.latest ? (
                    <Button variant="secondary" onPress={() => setConfirm('restart')}>
                      최신 내용으로 새 편집
                    </Button>
                  ) : !initialNote ? (
                    <Button variant="secondary" onPress={controller.acknowledge}>
                      목록 확인 후 다시 작성
                    </Button>
                  ) : (
                    <Button variant="secondary" onPress={onClose}>
                      목록으로 돌아가기
                    </Button>
                  )}
                </>
              ) : blocked ? (
                <Button
                  variant="ghost"
                  disabled={issue.recovering}
                  onPress={() => void controller.retryRecovery()}
                >
                  {issue.recovering ? '최신 내용 확인 중…' : '최신 내용 다시 불러오기'}
                </Button>
              ) : null}
            </View>
          ) : null}
          {showingEditor ? (
            <>
              {field('title', '노트 제목', draft.title, limits.title)}
              {showBody ? (
                <View style={styles.field}>
                  {field('body', '본문', draft.body, limits.body, true)}
                  <Button
                    variant="ghost"
                    size="compact"
                    disabled={!writable}
                    onPress={() => {
                      if (draft.body === '') setShowBody(false);
                      else {
                        change('body', '');
                        setShowBody(false);
                      }
                    }}
                  >
                    본문 제거
                  </Button>
                </View>
              ) : (
                <Button
                  style={styles.optionalAction}
                  variant="ghost"
                  disabled={!writable}
                  onPress={() => setShowBody(true)}
                >
                  본문 추가
                </Button>
              )}
              {draft.items.length ? (
                <View style={styles.content}>
                  <AppText variant="label" weight="bold">
                    체크 항목
                  </AppText>
                  {draft.items.map((item, index) => (
                    <View key={item.key} style={styles.field}>
                      {field(item.key, `항목 ${index + 1}`, item.title, limits.itemTitle)}
                      <View style={styles.itemActions}>
                        {initialNote ? (
                          <Button
                            variant="ghost"
                            size="compact"
                            disabled={!writable}
                            accessibilityState={{ checked: item.checked }}
                            onPress={() =>
                              setDraft((current) => ({
                                ...current,
                                items: current.items.map((row) =>
                                  row.key === item.key ? { ...row, checked: !row.checked } : row,
                                ),
                              }))
                            }
                          >
                            {item.checked ? '체크 해제' : '체크'}
                          </Button>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="compact"
                          disabled={!writable || index === 0}
                          onPress={() => moveItem(index, -1)}
                        >
                          위로
                        </Button>
                        <Button
                          variant="ghost"
                          size="compact"
                          disabled={!writable || index === draft.items.length - 1}
                          onPress={() => moveItem(index, 1)}
                        >
                          아래로
                        </Button>
                        <Button
                          accessibilityLabel={`항목 ${index + 1} 제거`}
                          variant="ghost"
                          size="compact"
                          disabled={!writable}
                          onPress={() =>
                            setDraft((current) => ({
                              ...current,
                              items: current.items.filter((row) => row.key !== item.key),
                            }))
                          }
                        >
                          제거
                        </Button>
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}
              <Button
                style={styles.optionalAction}
                variant="ghost"
                disabled={!writable || draft.items.length >= limits.items}
                onPress={addItem}
              >
                체크 항목 추가
              </Button>
            </>
          ) : note ? (
            <>
              <AppText variant="title" weight="bold">
                {note.title}
              </AppText>
              {note.body ? <AppText>{note.body}</AppText> : null}
              {note.items.map((item) => (
                <WorkspaceNoteCheckbox
                  key={item.id}
                  title={item.title}
                  checked={item.checked}
                  disabled={!writable || blocked}
                  onPress={() =>
                    void controller.write({
                      kind: 'check',
                      noteId: note.id,
                      itemId: item.id,
                      itemTitle: item.title,
                      checked: !item.checked,
                      expectedVersion: note.version,
                    })
                  }
                />
              ))}
              {controller.canWrite ? (
                <View style={styles.itemActions}>
                  <Button
                    variant="secondary"
                    disabled={!writable || blocked}
                    onPress={() => beginEdit(note)}
                  >
                    편집
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={!writable || blocked}
                    onPress={() => {
                      deleteVersion.current = note.version;
                      setConfirm('delete');
                    }}
                  >
                    삭제
                  </Button>
                </View>
              ) : (
                <AppText tone="secondary" variant="label">
                  보기 전용
                </AppText>
              )}
            </>
          ) : null}
        </View>
      </DetailSheet>
    </Modal>
  );
}
const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
    paddingBottom: spacing[3],
  },
  content: { gap: spacing[4] },
  field: { gap: spacing[2] },
  bodyField: { minHeight: 120, textAlignVertical: 'top' },
  itemActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  optionalAction: { alignSelf: 'flex-start' },
});
