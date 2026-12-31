import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useIsFocused, useNavigation, useRouter } from 'expo-router';
import { usePreventRemove, type NavigationAction } from 'expo-router/react-navigation';
import { type ComponentRef, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type ScrollView,
  type ScrollViewProps,
  type TextInput,
} from 'react-native';

import {
  AppIcon,
  AppText,
  Button,
  ConfirmDialog,
  DetailSheet,
  IconButton,
  TextField,
  uiAuditProps,
  focusControl,
} from '@/components/ui';
import { useAuthState } from '@/features/auth';
import { taskApi, taskQueryKeys, useCreateInboxTask, useMoveTaskToToday } from '@/features/tasks';
import { useTaskUnloadProtection } from '@/features/tasks/use-task-unload-protection';
import { buildInboxTask, inboxLink } from '@/features/today/inbox-capture';
import { useInboxPhoto } from '@/features/today/use-inbox-photo';
import {
  getSession,
  matchesOwner,
  subscribeSessionChange,
  type AuthSession,
} from '@/services/api/auth-session';
import { photoNoteError } from '@/services/api/task-photo';
import { getUserFacingApiErrorMessage } from '@/services/api';
import { radii, spacing, useAppTheme } from '@/theme';
import type { TaskResponse } from '@/types';
import { getScreenBackAction } from '@/utils';

// Similar notes can be identical after line clamping. Keep their distinguishing
// text separate from the preview, including when a refresh removes a neighbour.
function photoCues(tasks: TaskResponse[], previous: Map<number, string>) {
  const cues = new Map<number, string>();
  const photos = tasks.filter((task) => task.hasImage);
  const prefix = (task: TaskResponse) =>
    (task.description ?? '').replace(/\s/g, '').normalize().slice(0, 6);
  const counts = new Map<string, number>();
  for (const task of photos) {
    const key = prefix(task);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const stamps = new Map<string, number[]>();
  for (const task of photos) {
    const key = prefix(task);
    const stamp = task.createdAt?.slice(0, 19).replace('T', ' ') || '사진';
    if (counts.get(key) === 1) {
      const prior = previous.get(task.id);
      if (prior) cues.set(task.id, prior);
      else if (!key) cues.set(task.id, stamp.slice(0, 16));
      continue;
    }
    const ids = stamps.get(stamp) ?? [];
    ids.push(task.id);
    stamps.set(stamp, ids);
  }

  // Use the same order on re-entry. Reserve existing numbers for surviving
  // records while this sheet is open, even if an earlier record was moved.
  for (const [stamp, ids] of stamps) {
    const used = new Set(ids.map((id) => previous.get(id)));
    const numbered = (n: number) => stamp + ' · ' + n + '번';
    let ordinal = 1;
    for (const id of ids.sort((a, b) => a - b)) {
      const prior = previous.get(id);
      if (prior?.startsWith(stamp + ' · ')) cues.set(id, prior);
      else if (ids.length === 1) cues.set(id, stamp);
      else {
        while (used.has(numbered(ordinal))) ordinal++;
        cues.set(id, numbered(ordinal++));
      }
    }
  }
  return cues;
}

function useRowReturn(active: boolean) {
  const scroll = useRef<ScrollView>(null);
  const close = useRef<ComponentRef<typeof Pressable>>(null);
  const rows = useRef(new Map<number, ComponentRef<typeof Pressable>>());
  const offset = useRef(0);
  const origin = useRef<{ id: number; y: number } | null>(null);
  useEffect(() => {
    if (!active || !origin.current) return;
    const { id, y } = origin.current;
    origin.current = null;
    // The newly mounted sheet focuses its reading position on the first frame.
    const frame = requestAnimationFrame(() => {
      const target = rows.current.get(id) ?? close.current;
      if (Platform.OS === 'web') {
        const focused = document.activeElement;
        const dialog = (target as unknown as HTMLElement | null)?.closest('[role="dialog"]');
        if (!dialog || (focused !== dialog && focused !== document.body)) return;
      }
      scroll.current?.scrollTo({ y, animated: false });
      focusControl(target);
    });
    return () => cancelAnimationFrame(frame);
  }, [active]);
  const onScroll: ScrollViewProps['onScroll'] = (event) => {
    offset.current = event.nativeEvent.contentOffset.y;
  };
  const rememberRow = (id: number) => {
    origin.current = { id, y: offset.current };
  };
  const registerRow = (id: number, node: ComponentRef<typeof Pressable> | null) => {
    if (node) rows.current.set(id, node);
    else rows.current.delete(id);
  };
  return { scrollRef: scroll, closeRef: close, onScroll, rememberRow, registerRow };
}

export default function InboxRoute() {
  const auth = useAuthState();
  const session = useSyncExternalStore(subscribeSessionChange, getSession, getSession);
  return 'user' in auth && matchesOwner(session, auth.user) ? (
    <InboxSheet key={session.generation} session={session} />
  ) : null;
}

function InboxSheet({ session }: { session: AuthSession }) {
  const theme = useAppTheme();
  const router = useRouter();
  const navigation = useNavigation();
  const active = useIsFocused();
  const { scrollRef, closeRef, onScroll, rememberRow, registerRow } = useRowReturn(active);
  const { height, fontScale } = useWindowDimensions();
  const input = useRef<TextInput>(null);
  const picker = useRef<ComponentRef<typeof Pressable>>(null);
  const todayLink = useRef<ComponentRef<typeof Pressable>>(null);
  const attachment = useInboxPhoto(session);
  const canAttach = session.owner?.accountType === 'REGISTERED';
  const [invalid, setInvalid] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [moved, setMoved] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [closing, setClosing] = useState(false);
  const pendingAction = useRef<NavigationAction | null>(null);
  const locked = useRef(false);
  const create = useCreateInboxTask();
  const move = useMoveTaskToToday();
  // Unlike the day-planning summary, this list includes recommended records too.
  const inbox = useQuery({
    queryKey: taskQueryKeys.inbox(),
    enabled: active,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    queryFn: ({ signal }) => taskApi.getInbox(signal),
  });
  const tasks = (inbox.data ?? []).filter((task) => !task.hasImage || canAttach);
  const [photos, setPhotos] = useState(() => ({
    source: inbox.data,
    cues: photoCues(tasks, new Map()),
  }));
  if (photos.source !== inbox.data) {
    setPhotos({ source: inbox.data, cues: photoCues(tasks, photos.cues) });
  }
  const busy = create.isPending || move.isPending || !!attachment.pending;
  const dirty = Boolean(attachment.photo || draft.trim());
  const back = () => getScreenBackAction(router).onPress();
  const close = () => {
    if (locked.current || busy) return;
    if (dirty) setDiscard(true);
    else back();
  };
  useTaskUnloadProtection(busy || dirty);
  usePreventRemove(!closing && (dirty || busy), ({ data }) => {
    if (locked.current || busy) return;
    pendingAction.current = data.action;
    setDiscard(true);
  });
  useEffect(() => {
    if (!closing) return;
    if (pendingAction.current) navigation.dispatch(pendingAction.current);
    else getScreenBackAction(router).onPress();
  }, [closing, navigation, router]);

  const start = () => {
    locked.current = true;
    setFeedback('');
    setInvalid(false);
    setError('');
    setMoved(false);
  };
  const onError = (reason: unknown) => setError(getUserFacingApiErrorMessage(reason));
  const onSettled = () => {
    locked.current = false;
  };
  const save = (confirmNew = false) => {
    if (locked.current || busy || !dirty || attachment.selectionFailed) return;
    if (attachment.photo) {
      const problem = photoNoteError(draft);
      if (problem) {
        setInvalid(true);
        setError(problem);
        input.current?.focus();
        return;
      }
      if (attachment.conflict && !confirmNew) return;
      start();
      void attachment
        .save(
          draft,
          (task) => {
            setDraft('');
            setFeedback(
              task.status === 'INBOX'
                ? '사진을 기록함에 담았어요.'
                : '이미 저장된 사진을 확인했어요.',
            );
            Keyboard.dismiss();
            requestAnimationFrame(() => focusControl(picker.current));
          },
          setError,
        )
        .finally(onSettled);
      return;
    }
    let request;
    try {
      request = buildInboxTask(draft);
    } catch (reason) {
      setInvalid(true);
      setError((reason as Error).message);
      input.current?.focus();
      return;
    }
    start();
    create.mutate(request, {
      onSuccess: () => {
        setDraft('');
        setFeedback('기록함에 담았어요.');
        Keyboard.dismiss();
      },
      onError,
      onSettled,
    });
  };
  const send = (id: number) => {
    if (locked.current || busy) return;
    start();
    move.mutate(id, {
      onSuccess: () => {
        setFeedback('오늘로 옮겼어요.');
        setMoved(true);
        // A successful move removes the focused button. Do not override a
        // different control the user reached while the request was in flight.
        requestAnimationFrame(() => {
          if (Platform.OS === 'web' && document.activeElement === document.body)
            focusControl(todayLink.current);
        });
      },
      onError,
      onSettled,
    });
  };
  const pick = () => {
    if (locked.current || busy || !canAttach) return;
    start();
    void attachment.pick(setError).finally(() => {
      onSettled();
      requestAnimationFrame(() => focusControl(picker.current));
    });
  };
  if (!active) return null;
  return (
    <>
      <DetailSheet
        label="기록함"
        scrollRef={scrollRef}
        onScroll={onScroll}
        returnFocusLabel="기록함"
        onClose={close}
        modalActive={discard}
        collapsedHeight={height < 650 || fontScale > 1.2 ? '94%' : '71%'}
        header={
          <>
            <View
              {...uiAuditProps({ uiRow: 'inbox-header', uiAlign: 'text-block' })}
              style={styles.row}
            >
              <AppText
                {...uiAuditProps({ uiText: 'block' })}
                accessibilityRole="header"
                variant="title"
                weight="bold"
              >
                기록함
              </AppText>
              {inbox.data ? (
                <AppText variant="sectionTitle" tone="secondary" weight="semibold">
                  {tasks.length}
                </AppText>
              ) : null}
              <IconButton
                ref={closeRef}
                variant="plain"
                accessibilityLabel="기록함 닫기"
                style={{ marginLeft: 'auto' }}
                disabled={busy}
                onPress={close}
              >
                <AppIcon name="x" color={theme.colors.text} size="list" />
              </IconButton>
            </View>
            <AppText tone="secondary">
              {tasks.length ? '오늘 할 일만 골라 옮겨요.' : '날짜 없이 생각난 일을 담아 두세요.'}
            </AppText>
          </>
        }
        notice={
          feedback ? (
            <View style={[styles.row, styles.message]}>
              <AppText accessibilityLiveRegion="polite" tone="success" style={styles.flex}>
                {feedback}
              </AppText>
              {moved && !dirty ? (
                <Button
                  ref={todayLink}
                  focusAppearance="ring"
                  variant="ghost"
                  onPress={() => router.dismissTo('/')}
                >
                  오늘에서 보기
                </Button>
              ) : null}
            </View>
          ) : null
        }
        footerStyle={{ borderTopWidth: 0 }}
        footer={
          <>
            {attachment.photo ? (
              <View style={[styles.row, styles.message]}>
                <Image
                  accessible
                  accessibilityLabel="선택한 사진 미리보기"
                  source={{
                    uri: `data:${attachment.photo.mediaType};base64,${attachment.photo.imageBase64}`,
                  }}
                  cachePolicy="none"
                  contentFit="contain"
                  style={styles.preview}
                />
                <AppText style={styles.flex} variant="label" tone="secondary">
                  메모 없이도 담을 수 있어요.
                </AppText>
                <Button
                  variant="ghost"
                  size="compact"
                  disabled={busy}
                  onPress={() => {
                    attachment.remove();
                    setError('');
                    setInvalid(false);
                    requestAnimationFrame(() => focusControl(picker.current));
                  }}
                >
                  사진 빼기
                </Button>
              </View>
            ) : null}
            {attachment.selectionFailed ? (
              <Button
                variant="ghost"
                size="compact"
                disabled={busy}
                onPress={() => {
                  attachment.remove();
                  setError('');
                  input.current?.focus();
                }}
              >
                사진 없이 계속
              </Button>
            ) : null}
            {error ? (
              <AppText
                nativeID="inbox-error"
                accessibilityRole="alert"
                tone="danger"
                style={styles.message}
              >
                {error}
              </AppText>
            ) : null}
            <View style={styles.row}>
              {canAttach ? (
                <IconButton
                  ref={picker}
                  focusAppearance="ring"
                  variant="plain"
                  accessibilityLabel={attachment.photo ? '사진 다시 선택' : '사진 첨부'}
                  accessibilityHint="PNG 또는 JPEG 사진 한 장"
                  disabled={busy}
                  onPress={pick}
                >
                  {attachment.pending === 'pick' ? (
                    <ActivityIndicator accessibilityLabel="사진 읽는 중" />
                  ) : (
                    <AppIcon name="image" size="list" color={theme.colors.textSecondary} />
                  )}
                </IconButton>
              ) : null}
              <TextField
                ref={input}
                invalid={invalid}
                errorMessage={error}
                errorMessageId="inbox-error"
                accessibilityLabel="날짜 없이 기록하기"
                placeholder={attachment.photo ? '메모 추가 (선택)' : '메모나 링크 붙여넣기'}
                value={draft}
                multiline={!!attachment.photo}
                numberOfLines={
                  attachment.photo ? (draft.length > 24 || draft.includes('\n') ? 2 : 1) : undefined
                }
                editable={!busy}
                onChangeText={(text) => {
                  if (locked.current) return;
                  if (text !== draft) attachment.resetIntent();
                  setDraft(text);
                  setInvalid(false);
                  setError('');
                  setFeedback('');
                  setMoved(false);
                }}
                style={[styles.input, attachment.photo && invalid && styles.invalidNote]}
                onSubmitEditing={attachment.photo ? undefined : () => save()}
                returnKeyType={attachment.photo ? 'default' : 'done'}
              />
              <Button
                onPress={() => save(attachment.conflict)}
                loading={create.isPending || attachment.pending === 'save'}
                disabled={!dirty || busy || attachment.selectionFailed}
              >
                {attachment.conflict ? '새로 담기' : attachment.retry ? '재시도' : '담기'}
              </Button>
            </View>
          </>
        }
      >
        {inbox.isPending ? <ActivityIndicator accessibilityLabel="기록함 불러오는 중" /> : null}
        {inbox.isError ? (
          <Button variant="outline" onPress={() => void inbox.refetch()}>
            기록함 다시 불러오기
          </Button>
        ) : null}
        {!tasks.length && inbox.isSuccess && !feedback ? (
          <View style={styles.empty}>
            <AppIcon name="inbox" size="list" color={theme.colors.textSecondary} />
            <AppText weight="semibold">기록함이 비어 있어요</AppText>
            <Button variant="ghost" onPress={() => input.current?.focus()}>
              첫 기록 적기
            </Button>
          </View>
        ) : null}
        {tasks.map((task) => {
          const link = task.hasImage ? null : inboxLink(task.description);
          const note = task.hasImage ? task.description?.trim() : null;
          const cue = photos.cues.get(task.id);
          const label = [task.title, cue, note].filter(Boolean).join(', ');
          return (
            <View
              key={task.id}
              style={[styles.row, styles.item, { borderBottomColor: theme.colors.border }]}
            >
              <Pressable
                ref={(node) => registerRow(task.id, node)}
                {...uiAuditProps({ uiTouch: '44' })}
                style={styles.open}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel={label + ' 상세 보기'}
                onPress={() => {
                  rememberRow(task.id);
                  router.push({ pathname: '/tasks/[taskId]', params: { taskId: String(task.id) } });
                }}
              >
                {task.hasImage ? (
                  <View
                    {...uiAuditProps({ uiRow: 'inbox-image', uiAlign: 'text-block' })}
                    style={styles.row}
                  >
                    <View style={[styles.photoCue, { backgroundColor: theme.colors.primarySoft }]}>
                      <AppIcon name="image" size="list" color={theme.colors.primary} />
                    </View>
                    <View style={styles.flex} {...uiAuditProps({ uiText: 'block' })}>
                      <AppText variant="bodyLarge" weight="semibold">
                        {task.title}
                      </AppText>
                      {note ? (
                        <AppText tone="secondary" numberOfLines={2}>
                          {note}
                        </AppText>
                      ) : null}
                      {cue ? (
                        <AppText tone="secondary" variant={cue.length > 16 ? 'label' : 'body'}>
                          {cue}
                        </AppText>
                      ) : null}
                    </View>
                  </View>
                ) : (
                  <AppText variant="bodyLarge" weight="semibold">
                    {task.title}
                  </AppText>
                )}
                {link ? (
                  <View
                    {...uiAuditProps({ uiRow: 'inbox-link', uiAlign: 'text-block' })}
                    style={styles.row}
                  >
                    <AppIcon name="link" size="meta" color={theme.colors.textSecondary} />
                    <AppText
                      {...uiAuditProps({ uiText: 'block' })}
                      style={styles.flex}
                      tone="secondary"
                      numberOfLines={1}
                    >
                      {task.title === link.host ? '저장한 링크' : link.host}
                    </AppText>
                  </View>
                ) : null}
              </Pressable>
              <Button
                variant="secondary"
                size="compact"
                style={styles.move}
                disabled={busy}
                loading={move.isPending && move.variables === task.id}
                accessibilityLabel={label + ', 오늘 할 일에 추가'}
                onPress={() => send(task.id)}
              >
                오늘로
              </Button>
            </View>
          );
        })}
      </DetailSheet>
      {discard ? (
        <ConfirmDialog
          title="작성 중인 기록을 버릴까요?"
          message="아직 담지 않은 내용이 사라져요."
          confirmLabel="버리기"
          cancelLabel="계속 쓰기"
          onCancel={() => {
            pendingAction.current = null;
            setDiscard(false);
          }}
          onConfirm={() => {
            setDiscard(false);
            setClosing(true);
          }}
        />
      ) : null}
    </>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  flex: { flex: 1, minWidth: 0 },
  preview: { width: 64, height: 64, borderRadius: radii.md },
  photoCue: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: { marginBottom: spacing[2] },
  item: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: spacing[2], minHeight: 64 },
  input: { flex: 1, minWidth: 0, minHeight: 48, maxHeight: 92 },
  invalidNote: { minHeight: 66 },
  open: { flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'center', gap: spacing[1] },
  move: { minHeight: 44, borderRadius: radii.full, paddingHorizontal: spacing[3] },
  empty: { alignItems: 'center', gap: spacing[3], paddingVertical: spacing[8] },
});
