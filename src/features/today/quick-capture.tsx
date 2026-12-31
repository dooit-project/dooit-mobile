import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { Keyboard, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AppIcon,
  AppText,
  Button,
  Card,
  IconButton,
  InlineNotice,
  uiAuditProps,
} from '@/components/ui';
import { getQuickCaptureResultMessage } from '@/features/tasks';
import { suggestSchedule, type QuickSchedule } from '@/features/tasks/quick-schedule';
import { radii, sizes, spacing, useAppTheme, useMobileLayout } from '@/theme';
import type { TaskQuickCaptureResponse } from '@/types';

import { useQuickCaptureState } from './use-quick-capture-state';

type QuickCaptureProps = {
  isExpanded: boolean;
  showCollapsedTrigger?: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  onCreateIdea?: () => void;
  onCreateSchedule?: () => void;
  onConvert?: (schedule: QuickSchedule) => void;
  onCaptured?: (response: TaskQuickCaptureResponse) => void;
};

export function QuickCapture({
  isExpanded,
  showCollapsedTrigger = true,
  onCaptured,
  onCreateIdea,
  onCreateSchedule,
  onConvert,
  onExpandedChange,
}: QuickCaptureProps) {
  const theme = useAppTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { screenPadding } = useMobileLayout();
  const containerInsets = {
    paddingBottom: spacing[4],
    paddingLeft: Math.max(screenPadding, insets.left),
    paddingRight: Math.max(screenPadding, insets.right),
    paddingTop: spacing[2],
  };
  const inputRef = useRef<TextInput>(null);
  const composerRef = useRef<View>(null);
  const {
    today,
    title,
    error,
    failure,
    moveFailure,
    result,
    isBusy,
    canSubmit,
    isCapturing,
    isMoving,
    canOpenForm,
    handleChange: changeTitle,
    handleSubmit: submit,
    closeComposer,
    handleMoveToToday,
    clearResult,
  } = useQuickCaptureState({ isExpanded, onExpandedChange, onCaptured });
  const [isInputFocused, setIsInputFocused] = useState(false);
  const errorId = useId();

  useEffect(() => {
    if (!failure || isBusy || !isExpanded) return;
    const input = inputRef.current;
    // Wait for the editable field to commit. A tab or account change unmounts it.
    const frame = requestAnimationFrame(() => {
      if (!input || input !== inputRef.current) return;
      if (Platform.OS === 'web') {
        const field = input as unknown as HTMLElement;
        const composer = composerRef.current as unknown as HTMLElement | null;
        if (!field.isConnected || field.closest('[inert], [aria-hidden="true"]')) return;
        if (document.activeElement !== document.body && !composer?.contains(document.activeElement))
          return;
      }
      input.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [failure, isBusy, isExpanded]);

  const suggestion = onConvert ? suggestSchedule(title, today) : null;
  const [suggestionFocused, setSuggestionFocused] = useState(false);
  const openForm = (navigate: () => void) => {
    if (!canOpenForm()) return;
    setSuggestionFocused(false);
    Keyboard.dismiss();
    navigate();
  };

  const handleChange = (value: string) => {
    if (!changeTitle(value)) return;
    setSuggestionFocused(false);
  };

  const handleSubmit = () => {
    if (submit() === 'invalid') inputRef.current?.focus();
  };

  const openComposer = () => {
    onExpandedChange(true);
  };
  useEffect(() => {
    if (Platform.OS !== 'web' || !isExpanded || isBusy) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        event.isComposing ||
        event.keyCode === 229
      )
        return;

      const container = composerRef.current as unknown as HTMLElement | null;
      if (!container?.contains(event.target as Node)) return;
      event.preventDefault();
      closeComposer();
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [closeComposer, isExpanded, isBusy]);

  return (
    <View ref={composerRef} style={[styles.container, containerInsets]}>
      {isExpanded ? (
        <>
          {suggestion && onConvert ? (
            <Pressable
              {...uiAuditProps({
                uiRow: 'schedule-suggestion',
                uiAlign: 'text-block',
                uiTouch: '44',
              })}
              accessibilityRole="button"
              accessibilityLabel={suggestion.date + ' ' + suggestion.label + ', 일정으로 전환'}
              accessibilityHint="저장하기 전에 제목과 시간을 수정할 수 있습니다."
              disabled={isBusy}
              onFocus={() => setSuggestionFocused(true)}
              onBlur={() => setSuggestionFocused(false)}
              onPress={() => openForm(() => onConvert(suggestion))}
              style={({ pressed }) => [
                styles.suggestion,
                {
                  backgroundColor: pressed ? theme.colors.border : theme.colors.primarySoft,
                  borderColor: suggestionFocused ? theme.colors.primary : 'transparent',
                },
              ]}
            >
              <AppIcon name="calendar" size="menu" color={theme.colors.textSecondary} />
              <AppText
                {...uiAuditProps({ uiText: 'block' })}
                style={styles.suggestionTime}
                variant="label"
                weight="medium"
              >
                {suggestion.label}
              </AppText>
              <View style={styles.convertAction}>
                <AppText tone="primary" variant="label" weight="bold" style={styles.convertLabel}>
                  일정으로 전환
                </AppText>
                <AppIcon name="chevron-right" size="chevron" color={theme.colors.primary} />
              </View>
            </Pressable>
          ) : onCreateSchedule && onCreateIdea && !result ? (
            <View style={styles.typeActions}>
              <Button
                variant="ghost"
                size="compact"
                focusAppearance="ring"
                accessibilityLabel="일정 추가"
                disabled={isBusy}
                leading={<AppIcon name="calendar" size="menu" color={theme.colors.textSecondary} />}
                onPress={() => openForm(onCreateSchedule)}
              >
                일정
              </Button>
              <Button
                variant="ghost"
                size="compact"
                focusAppearance="ring"
                accessibilityLabel="아이디어 추가"
                disabled={isBusy}
                leading={<AppIcon name="idea" size="menu" color={theme.colors.textSecondary} />}
                onPress={() => openForm(onCreateIdea)}
              >
                아이디어
              </Button>
            </View>
          ) : null}
          <Card
            style={[
              styles.composerCard,
              {
                borderColor: theme.colors.borderStrong,
                shadowColor: theme.colors.shadow,
              },
            ]}
          >
            <View style={styles.composerRow}>
              <IconButton
                accessibilityLabel="빠른 기록 닫기"
                disabled={isBusy}
                onPress={closeComposer}
                style={styles.closeButton}
              >
                <AppIcon name="x" color={theme.colors.textSecondary} />
              </IconButton>
              <TextInput
                {...uiAuditProps({ uiTouch: '44' })}
                autoFocus
                ref={inputRef}
                accessibilityLabel="빠르게 할 일 기록"
                accessibilityHint={
                  error ??
                  '날짜는 할 일의 계획일로 저장합니다. 시각·반복은 일정에서 직접 설정해 주세요.'
                }
                aria-invalid={error ? true : undefined}
                {...(Platform.OS === 'web' && error ? { 'aria-describedby': errorId } : {})}
                blurOnSubmit={false}
                editable={!isBusy}
                enterKeyHint="done"
                maxLength={100}
                onBlur={() => setIsInputFocused(false)}
                onChangeText={handleChange}
                onFocus={() => {
                  setSuggestionFocused(false);
                  setIsInputFocused(true);
                }}
                onSubmitEditing={handleSubmit}
                placeholder="할 일을 입력하세요"
                placeholderTextColor={theme.colors.textMuted}
                returnKeyType="done"
                style={[
                  styles.input,
                  {
                    backgroundColor:
                      error || isInputFocused ? theme.colors.surface : theme.colors.surfaceMuted,
                    borderColor: error
                      ? theme.colors.danger
                      : isInputFocused
                        ? theme.colors.primarySoft
                        : theme.colors.border,
                    borderWidth: 1,
                    outlineColor: theme.colors.primary,
                    outlineOffset: 2,
                    outlineWidth: isInputFocused ? 2 : 0,
                    color: theme.colors.text,
                  },
                ]}
                value={title}
              />
              <Button
                disabled={!canSubmit}
                loading={isCapturing}
                size="compact"
                onPress={handleSubmit}
                style={styles.submitButton}
              >
                추가
              </Button>
            </View>

            {error ? (
              <View nativeID={errorId}>
                <InlineNotice message={error} tone="danger" />
              </View>
            ) : null}

            {result ? (
              <InlineNotice
                actionPosition="bottom"
                message={getQuickCaptureResultMessage(result, today)}
                title={result.task.title}
                tone="success"
                action={
                  <View style={styles.resultActions}>
                    {result.task.status === 'INBOX' ? (
                      <Button
                        disabled={isMoving}
                        loading={isMoving}
                        size="compact"
                        variant="secondary"
                        onPress={handleMoveToToday}
                        style={styles.resultAction}
                      >
                        오늘로 옮기기
                      </Button>
                    ) : null}
                    <Button
                      disabled={isMoving}
                      size="compact"
                      variant="ghost"
                      onPress={() => {
                        const taskId = result.task.id;
                        clearResult();
                        router.push({
                          pathname: '/tasks/[taskId]',
                          params: { taskId: String(taskId) },
                        });
                      }}
                      style={styles.resultAction}
                    >
                      내용 확인
                    </Button>
                  </View>
                }
              />
            ) : null}
            {moveFailure ? <InlineNotice message={moveFailure.message} tone="danger" /> : null}
          </Card>
        </>
      ) : showCollapsedTrigger ? (
        <Pressable
          accessibilityHint="입력창을 열어 할 일을 기록합니다. 시각·반복은 일정에서 직접 설정해 주세요."
          accessibilityLabel="빠르게 기록 열기"
          accessibilityRole="button"
          accessibilityState={{ expanded: false }}
          onPress={openComposer}
          style={({ pressed }) => [
            styles.quickBar,
            {
              backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
              borderColor: theme.colors.borderStrong,
              shadowColor: theme.colors.shadow,
            },
          ]}
        >
          <AppText tone="primary" variant="bodyLarge" weight="bold">
            +
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-end',
    alignSelf: 'center',
    gap: 10,
    maxWidth: sizes.contentMaxWidth,
    width: '100%',
  },
  typeActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: spacing[1],
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: radii.lg,
    minHeight: 48,
    width: '100%',
    paddingLeft: spacing[4],
    paddingRight: spacing[2],
    paddingVertical: spacing[1],
    gap: spacing[3],
  },
  suggestionTime: { flex: 1, minWidth: 0, fontSize: 15 },
  convertAction: { flexDirection: 'row', alignItems: 'center', maxWidth: '48%' },
  convertLabel: { flexShrink: 1, fontSize: 15 },
  composerCard: {
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[2],
    borderRadius: radii.xl,
    elevation: 10,
    shadowOffset: {
      height: 8,
      width: 0,
    },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    width: '100%',
  },
  composerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing[2],
  },
  input: {
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    flex: 1,
    fontSize: 15,
    minHeight: 44,
    minWidth: 0,
    outlineColor: 'transparent',
    outlineWidth: 0,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
  },
  closeButton: {
    borderRadius: radii.full,
  },
  submitButton: {
    borderRadius: radii.full,
    minWidth: 52,
  },
  resultActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[1],
  },
  resultAction: {
    flexGrow: 1,
  },
  quickBar: {
    alignItems: 'center',
    borderRadius: radii.full,
    borderWidth: 1,
    elevation: 8,
    height: 54,
    justifyContent: 'center',
    shadowOffset: {
      height: 8,
      width: 0,
    },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    width: 54,
  },
});
