import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import {
  AppText,
  Button,
  EmptyState,
  focusControl,
  IconButton,
  InlineNotice,
  uiAuditProps,
  useDetailSheetTriggerTracking,
} from '@/components/ui';
import { getUserFacingApiErrorMessage } from '@/services/api';
import { sizes, spacing, useAppTheme } from '@/theme';
import type { WorkspaceNote } from '@/types/workspace-note';
import type { WorkspaceNotesController } from './use-workspace-notes';
import { WorkspaceNoteCheckbox } from './workspace-note-checkbox';
import { WorkspaceNoteSheet } from './workspace-note-sheet';

export function WorkspaceNotesSection({ controller }: { controller: WorkspaceNotesController }) {
  const theme = useAppTheme();
  const [expanded, setExpanded] = useState<number | null>(null);
  const [selection, setSelection] = useState<{ note: WorkspaceNote | null; edit: boolean } | null>(
    null,
  );
  const addRef = useRef<ComponentRef<typeof Pressable>>(null);
  useDetailSheetTriggerTracking();
  if (controller.isPending)
    return (
      <View style={styles.loading}>
        <ActivityIndicator
          accessibilityLabel="공유 노트 불러오는 중"
          color={theme.colors.primary}
        />
      </View>
    );
  if (controller.error)
    return (
      <InlineNotice
        title="공유 노트를 불러올 수 없어요"
        message={getUserFacingApiErrorMessage(controller.error)}
        tone="danger"
        actionPosition="bottom"
        action={
          <Button variant="ghost" onPress={() => void controller.retry()}>
            다시 확인
          </Button>
        }
      />
    );
  if (!controller.canRead)
    return <InlineNotice message="등록 계정과 현재 공간 멤버 권한을 확인해 주세요." />;
  const notes = controller.notes ?? [];
  const issue = controller.issue;
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <AppText accessibilityRole="header" variant="title" weight="bold">
          공유 노트
        </AppText>
        {controller.canWrite ? (
          <Button
            ref={addRef}
            size="compact"
            onPress={() => setSelection({ note: null, edit: true })}
          >
            노트 추가
          </Button>
        ) : null}
      </View>
      {issue && !selection ? (
        <InlineNotice
          message={`${issue.message}${issue.operation.kind === 'check' ? ` 의도: “${issue.operation.itemTitle}” ${issue.operation.checked ? '체크' : '체크 해제'}.` : ''}`}
          tone="danger"
          actionPosition="bottom"
          action={
            <Button
              variant="ghost"
              disabled={issue.recovering}
              onPress={() =>
                issue.ready ? controller.acknowledge() : void controller.retryRecovery()
              }
            >
              {issue.recovering
                ? '최신 내용 확인 중…'
                : issue.ready
                  ? '최신 내용 확인했어요'
                  : '최신 내용 다시 불러오기'}
            </Button>
          }
        />
      ) : null}
      {notes.length === 0 ? (
        <EmptyState
          title="아직 공유 노트가 없어요"
          description={
            controller.canWrite
              ? '함께 기억할 내용을 노트로 남겨보세요.'
              : '멤버가 남긴 노트를 여기서 볼 수 있어요.'
          }
        />
      ) : (
        <View>
          {notes.map((note) => {
            const hasItems = note.items.length > 0;
            const open = expanded === note.id;
            return (
              <View key={note.id} style={[styles.note, { borderTopColor: theme.colors.border }]}>
                <View
                  {...(hasItems
                    ? uiAuditProps({ uiRow: 'note-heading', uiAlign: 'title-line' })
                    : {})}
                  style={styles.noteHeading}
                >
                  <View style={styles.copy}>
                    <Pressable
                      accessibilityLabel={`${note.title} 상세 보기`}
                      accessibilityRole="button"
                      onPress={() =>
                        void controller.readDetail(note.id).then((current) => {
                          if (current) setSelection({ note: current, edit: false });
                        })
                      }
                      {...uiAuditProps({ uiTouch: '44' })}
                      style={({ pressed }) => [styles.titleTarget, { opacity: pressed ? 0.65 : 1 }]}
                    >
                      <AppText
                        {...uiAuditProps({ uiText: 'title' })}
                        variant="sectionTitle"
                        weight="bold"
                      >
                        {note.title}
                      </AppText>
                    </Pressable>
                    {note.body ? (
                      <AppText tone="secondary" numberOfLines={2}>
                        {note.body}
                      </AppText>
                    ) : null}
                  </View>
                  {hasItems ? (
                    <>
                      <AppText
                        accessibilityLabel={`${note.items.filter((item) => item.checked).length}/${note.items.length}개 체크됨`}
                        tone="secondary"
                        variant="label"
                        weight="semibold"
                        style={styles.progress}
                      >
                        {note.items.filter((item) => item.checked).length}/{note.items.length}
                      </AppText>
                      <View {...uiAuditProps({ uiIcon: 'control' })}>
                        <IconButton
                          accessibilityLabel={`${note.title} 체크 항목 ${open ? '접기' : '펼치기'}`}
                          expanded={open}
                          onPress={() => setExpanded(open ? null : note.id)}
                        >
                          <SymbolView
                            name={
                              open
                                ? { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' }
                                : {
                                    ios: 'chevron.down',
                                    android: 'expand_more',
                                    web: 'expand_more',
                                  }
                            }
                            size={20}
                            tintColor={theme.colors.textSecondary}
                          />
                        </IconButton>
                      </View>
                    </>
                  ) : null}
                </View>
                {open && hasItems ? (
                  <View style={styles.items}>
                    {note.items.map((item) => (
                      <WorkspaceNoteCheckbox
                        key={item.id}
                        title={item.title}
                        checked={item.checked}
                        disabled={
                          !controller.canWrite ||
                          controller.busy ||
                          Boolean(issue && issue.kind !== 'error')
                        }
                        onPress={() =>
                          void controller.write({
                            kind: 'check',
                            noteId: note.id,
                            itemId: item.id,
                            itemTitle: item.title,
                            expectedVersion: note.version,
                            checked: !item.checked,
                          })
                        }
                      />
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
      {selection ? (
        <WorkspaceNoteSheet
          key={selection.note?.id ?? 'create'}
          initialNote={selection.note}
          startEditing={selection.edit}
          controller={controller}
          onClose={() => setSelection(null)}
          onDeleted={() => {
            setSelection(null);
            requestAnimationFrame(() => focusControl(addRef.current));
          }}
        />
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  section: { gap: spacing[3], paddingTop: spacing[2] },
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
    paddingBottom: spacing[1],
  },
  loading: { paddingVertical: spacing[6], alignItems: 'center' },
  note: { borderTopWidth: 1, paddingVertical: spacing[4], gap: spacing[3] },
  noteHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[2] },
  copy: { flex: 1, minWidth: 0, gap: spacing[1] },
  titleTarget: {
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    paddingVertical: spacing[2],
  },
  progress: { paddingTop: spacing[3], fontVariant: ['tabular-nums'] },
  items: { gap: spacing[0] },
});
