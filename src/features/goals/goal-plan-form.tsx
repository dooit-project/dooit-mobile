import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AppIcon,
  AppText,
  Button,
  ConfirmDialog,
  DetailSheet,
  IconButton,
  InlineNotice,
  TextField,
  uiAuditProps,
} from '@/components/ui';
import { formatDdayTargetDateInput } from '@/features/dday/dday-validation';
import { getUserFacingApiErrorMessage } from '@/services/api';
import { useAppToday } from '@/services/time/use-app-today';
import { palette, radii, spacing, useAppTheme, useMobileLayout } from '@/theme';
import { isLocalDateString } from '@/utils';
import { TaskFormPropertyRow } from '@/features/tasks/task-form-property-row';
import type { GoalPlanResponse, GoalPlanStatus } from '@/types';

import {
  buildGoalPlanRequest,
  GoalPlanValidationError,
  goalPlanDays,
  initialGoalPlanValues,
  type GoalPlanValues,
} from './goal-plan-form-values';
import { useChangeGoalPlan } from './use-goal-plans';

const PlanErrorContext = createContext<{
  field: keyof GoalPlanValues | null;
  message: string | null;
}>({ field: null, message: null });

type Props = {
  goalId: number;
  goalTitle: string;
  goalColor: string;
  plan?: GoalPlanResponse;
  onDone: () => void;
  blocked?: boolean;
};
export function GoalPlanForm({
  goalId,
  goalTitle,
  goalColor,
  plan,
  onDone,
  blocked = false,
}: Props) {
  const daysErrorId = useId();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const secondary = theme.isDark ? theme.colors.textSecondary : palette.slate[500];
  const { isShortViewport, isLargeFont } = useMobileLayout();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [disclosureFocused, setDisclosureFocused] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const today = useAppToday();
  const mutation = useChangeGoalPlan(goalId);
  const [values, setValues] = useState(() => initialGoalPlanValues(today, plan));
  const [advanced, setAdvanced] = useState(false);
  const [setting, setSetting] = useState<'days' | 'startDate' | null>(null);
  const [discard, setDiscard] = useState(false);
  const [initial] = useState(() => initialGoalPlanValues(today, plan));
  const scrollRef = useRef<ScrollView>(null);
  const actionRef = useRef<TextInput>(null);
  const fields = useRef<Partial<Record<keyof GoalPlanValues, TextInput | null>>>({});
  const [errorField, setErrorField] = useState<keyof GoalPlanValues | null>(null);
  const settingsOriginal = useRef(values);
  function openSetting(next: 'days' | 'startDate') {
    settingsOriginal.current = values;
    setSetting(setting === next ? null : next);
  }

  const dirty =
    JSON.stringify({ ...values, days: [...values.days].sort() }) !==
    JSON.stringify({ ...initial, days: [...initial.days].sort() });
  function close() {
    if (submitting.current) return;
    if (dirty) setDiscard(true);
    else onDone();
  }
  const [validationAttempt, setValidationAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!error || !errorField) return;
    const frame = requestAnimationFrame(() => {
      const control = fields.current[errorField];
      if (Platform.OS === 'web') {
        const element = control as unknown as HTMLElement | null;
        element?.focus({ preventScroll: true });
        const id = element?.getAttribute('aria-describedby');
        const explanation = id ? document.getElementById(id) : null;
        const scroller = scrollRef.current?.getScrollableNode() as HTMLElement | undefined;
        if (element && scroller) {
          const visible = scroller.getBoundingClientRect();
          const controlBounds = element.getBoundingClientRect();
          const explanationBounds = explanation?.getBoundingClientRect();
          const top = Math.min(controlBounds.top, explanationBounds?.top ?? controlBounds.top);
          const bottom = Math.max(
            controlBounds.bottom,
            explanationBounds?.bottom ?? controlBounds.bottom,
          );
          // Scroll only the sheet body. Keep the control and its explanation together.
          const offset =
            top < visible.top ? top - visible.top : Math.max(0, bottom - visible.bottom);
          scroller.scrollTop += offset;
        }
      } else control?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [errorField, error, validationAttempt]);
  const [confirmation, setConfirmation] = useState<GoalPlanStatus | null>(null);
  const submitting = useRef(false);
  const busy = mutation.isPending;
  const locked = busy || confirmation !== null || blocked;
  const update = (field: keyof GoalPlanValues, value: string) => {
    setValues((old) => ({ ...old, [field]: value }));
    clearFieldError(field);
  };
  function clearFieldError(field: keyof GoalPlanValues) {
    if (errorField !== field) return;
    setError(null);
    setErrorField(null);
  }
  function finishSetting(field: 'days' | 'startDate', cancel = false) {
    const restored = cancel ? settingsOriginal.current[field] : values[field];
    if (cancel) setValues((old) => ({ ...old, [field]: restored }));
    if (
      field === 'days' ? (restored as string[]).length > 0 : isLocalDateString(restored as string)
    )
      clearFieldError(field);
    setSetting(null);
    actionRef.current?.focus();
  }
  async function save() {
    if (submitting.current || blocked) return;
    let request: ReturnType<typeof buildGoalPlanRequest>;
    try {
      request = buildGoalPlanRequest(values, goalId, plan);
    } catch (failure) {
      setValidationAttempt((attempt) => attempt + 1);
      setError(getUserFacingApiErrorMessage(failure));
      const field = failure instanceof GoalPlanValidationError ? failure.field : 'standard';
      if (field === 'days' || field === 'startDate') setSetting(field);
      else if (field !== 'standard') setAdvanced(true);
      setErrorField(field);
      return;
    }
    submitting.current = true;
    setError(null);
    setErrorField(null);
    try {
      await mutation.mutateAsync(
        plan ? { type: 'update', planId: plan.id, request } : { type: 'create', request },
      );
      onDone();
    } catch (failure) {
      setError(getUserFacingApiErrorMessage(failure));
      submitting.current = false;
    }
  }
  async function changeStatus() {
    if (!plan || !confirmation || submitting.current || blocked) return;
    submitting.current = true;
    setError(null);
    setErrorField(null);
    try {
      await mutation.mutateAsync({ type: 'status', planId: plan.id, status: confirmation });
      onDone();
    } catch (failure) {
      setError(getUserFacingApiErrorMessage(failure));
      submitting.current = false;
    }
  }
  return (
    <PlanErrorContext.Provider value={{ field: errorField, message: error }}>
      <Modal transparent animationType="slide" onRequestClose={close}>
        <DetailSheet
          scrollRef={scrollRef}
          collapsedHeight="70%"
          expanded={
            advanced ||
            setting !== null ||
            keyboardVisible ||
            isShortViewport ||
            isLargeFont ||
            Boolean(plan) ||
            Boolean(confirmation)
          }
          horizontalPadding={spacing[5]}
          contentContainerStyle={styles.sheetContent}
          footerStyle={[styles.sheetFooter, { paddingBottom: Math.max(insets.bottom, spacing[5]) }]}
          label={plan ? '반복할 일 수정' : '반복할 일 추가'}
          onClose={close}
          modalActive={discard}
          returnFocusLabel={
            plan
              ? `${plan.name}, ${
                  plan.schedule.days.length === 7
                    ? '매일'
                    : goalPlanDays
                        .filter((day) => plan.schedule.days.includes(day.value))
                        .map((day) => day.label)
                        .join(' · ')
                }, 수정`
              : '반복 계획 추가'
          }
          footer={
            !confirmation ? (
              <View style={styles.footer}>
                {error && !errorField ? <InlineNotice tone="danger" message={error} /> : null}
                <Button size="large" loading={busy} disabled={blocked} onPress={() => void save()}>
                  {plan ? '변경 저장' : '추가하기'}
                </Button>
                {!plan ? (
                  <AppText variant="caption" align="center" style={{ color: secondary }}>
                    반복과 시작일은 나중에도 바꿀 수 있어요.
                  </AppText>
                ) : null}
              </View>
            ) : undefined
          }
          header={
            <View style={styles.header}>
              <View style={styles.heading}>
                <AppText variant="title" weight="semibold" style={styles.title}>
                  {plan ? '반복할 일 수정' : '반복할 일 추가'}
                </AppText>
                <View style={styles.context}>
                  <View accessible={false} style={[styles.dot, { backgroundColor: goalColor }]} />
                  <AppText variant="label" style={[styles.contextText, { color: secondary }]}>
                    {goalTitle}
                  </AppText>
                </View>
              </View>
              <IconButton
                variant="plain"
                focusAppearance="ring"
                disabled={busy}
                accessibilityLabel="닫기"
                onPress={close}
                style={styles.close}
              >
                <AppIcon name="x" size="list" color={theme.colors.textSecondary} />
              </IconButton>
            </View>
          }
        >
          <View style={styles.form}>
            {blocked ? (
              <InlineNotice
                tone="warning"
                message="목표나 계획이 변경되었어요. 입력한 내용은 남겨뒀어요. 취소 후 최신 목록에서 다시 열어 주세요."
              />
            ) : null}
            <View style={styles.primaryFields}>
              <PlanField
                fieldKey="standard"
                label="할 일"
                limit={500}
                options={{ placeholder: '예: 영단어 30개 외우기', multiline: true }}
                values={values}
                locked={locked}
                onChange={update}
                inputRef={(node) => {
                  actionRef.current = node;
                  fields.current.standard = node;
                }}
              />
              <View>
                <TaskFormPropertyRow
                  appearance="sheet"
                  icon="repeat"
                  label="반복"
                  value={
                    values.days.length === 7
                      ? '매일'
                      : goalPlanDays
                          .filter((day) => values.days.includes(day.value))
                          .map((day) => day.label)
                          .join(' · ') || '요일 선택'
                  }
                  disabled={locked}
                  ref={(node) => {
                    fields.current.days = node as unknown as TextInput;
                  }}
                  aria-invalid={(errorField === 'days' && Boolean(error)) || undefined}
                  aria-describedby={errorField === 'days' && error ? daysErrorId : undefined}
                  accessibilityState={{ expanded: setting === 'days' }}
                  onPress={() => openSetting('days')}
                />
                {errorField === 'days' && error ? (
                  <AppText nativeID={daysErrorId} accessibilityRole="alert" tone="danger">
                    {error}
                  </AppText>
                ) : null}
                {setting === 'days' ? (
                  <View style={styles.setting}>
                    <View style={styles.field}>
                      <AppText variant="label" weight="semibold">
                        반복할 요일
                      </AppText>
                      <View style={styles.row}>
                        {goalPlanDays.map((day) => (
                          <Button
                            key={day.value}
                            size="compact"
                            style={{ width: '22%', minWidth: 44, minHeight: 44 }}
                            disabled={locked}
                            accessibilityLabel={`${day.label}요일`}
                            accessibilityState={{ selected: values.days.includes(day.value) }}
                            variant={values.days.includes(day.value) ? 'secondary' : 'ghost'}
                            onPress={() => {
                              clearFieldError('days');
                              setValues((old) => ({
                                ...old,
                                days: old.days.includes(day.value)
                                  ? old.days.filter((value) => value !== day.value)
                                  : [...old.days, day.value],
                              }));
                            }}
                          >
                            {day.label}
                          </Button>
                        ))}
                      </View>
                    </View>
                    <Button variant="secondary" onPress={() => finishSetting('days')}>
                      완료
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={locked}
                      onPress={() => finishSetting('days', true)}
                    >
                      설정 변경 취소
                    </Button>
                  </View>
                ) : null}
                <TaskFormPropertyRow
                  appearance="sheet"
                  divided
                  icon="calendar"
                  label="시작일"
                  value={values.startDate === today ? '오늘부터' : values.startDate}
                  disabled={locked}
                  ref={(node) => {
                    fields.current.startDate = node as unknown as TextInput;
                  }}
                  accessibilityState={{ expanded: setting === 'startDate' }}
                  onPress={() => openSetting('startDate')}
                />
                {setting === 'startDate' ? (
                  <View style={styles.setting}>
                    <PlanField
                      fieldKey={'startDate'}
                      inputRef={(node) => {
                        fields.current['startDate'] = node;
                      }}
                      label={'시작일'}
                      limit={10}
                      options={{ date: true }}
                      values={values}
                      locked={locked}
                      onChange={update}
                    />
                    <AppText variant="caption" tone="secondary">
                      반복 날짜 기준: {plan?.schedule.timeZone ?? 'Asia/Seoul'}
                    </AppText>
                    <Button variant="secondary" onPress={() => finishSetting('startDate')}>
                      완료
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={locked}
                      onPress={() => finishSetting('startDate', true)}
                    >
                      설정 변경 취소
                    </Button>
                  </View>
                ) : null}
                <Pressable
                  {...uiAuditProps({
                    uiRow: 'plan-disclosure',
                    uiAlign: 'text-block',
                    uiTouch: '44',
                  })}
                  accessibilityRole="button"
                  accessibilityLabel="추가 설정 · 선택"
                  disabled={locked}
                  accessibilityState={{ expanded: advanced, disabled: locked }}
                  onFocus={(event) => {
                    const target = event.currentTarget as unknown as {
                      matches?: (value: string) => boolean;
                    };
                    setDisclosureFocused(
                      Platform.OS !== 'web' || Boolean(target.matches?.(':focus-visible')),
                    );
                  }}
                  onBlur={() => setDisclosureFocused(false)}
                  style={({ pressed }) => [
                    styles.disclosure,
                    {
                      opacity: locked ? 0.5 : 1,
                      backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
                    },
                    disclosureFocused && {
                      outlineStyle: 'solid',
                      outlineWidth: 2,
                      outlineColor: theme.colors.primary,
                    },
                  ]}
                  onPress={() => setAdvanced(!advanced)}
                >
                  <View style={styles.disclosureIcon}>
                    <AppIcon
                      name={advanced ? 'chevron-up' : 'chevron-down'}
                      size="menu"
                      color={secondary}
                    />
                  </View>
                  <AppText
                    {...uiAuditProps({ uiText: 'block' })}
                    variant="label"
                    style={{ color: secondary }}
                  >
                    추가 설정 · 선택
                  </AppText>
                </Pressable>
              </View>
            </View>
            {advanced ? (
              <>
                {plan || values.standard.trim().length > 120 ? (
                  <PlanField
                    fieldKey="name"
                    inputRef={(node) => {
                      fields.current['name'] = node;
                    }}
                    label="별도 계획 이름 · 120자 이내"
                    limit={120}
                    options={{ placeholder: '미입력 시 반복할 일' }}
                    values={values}
                    locked={locked}
                    onChange={update}
                  />
                ) : null}
                <PlanField
                  fieldKey={'trigger'}
                  inputRef={(node) => {
                    fields.current['trigger'] = node;
                  }}
                  label={'시작할 상황 · 선택'}
                  limit={200}
                  options={{ placeholder: '예: 아침 식사를 마친 뒤' }}
                  values={values}
                  locked={locked}
                  onChange={update}
                />
                <PlanField
                  fieldKey={'minimum'}
                  inputRef={(node) => {
                    fields.current['minimum'] = node;
                  }}
                  label={'최소 실천 · 선택'}
                  limit={500}
                  options={{
                    placeholder: '예: 영단어 3개만 읽기',
                    multiline: true,
                  }}
                  values={values}
                  locked={locked}
                  onChange={update}
                />
                <PlanField
                  fieldKey={'standardAmount'}
                  inputRef={(node) => {
                    fields.current['standardAmount'] = node;
                  }}
                  label={'평소 분량 · 선택'}
                  limit={100}
                  options={{ placeholder: '예: 30개' }}
                  values={values}
                  locked={locked}
                  onChange={update}
                />
                <PlanField
                  fieldKey={'standardMinutes'}
                  inputRef={(node) => {
                    fields.current['standardMinutes'] = node;
                  }}
                  label={'평소 예상 시간(분) · 선택'}
                  limit={4}
                  options={{ numeric: true }}
                  values={values}
                  locked={locked}
                  onChange={update}
                />
                <PlanField
                  fieldKey={'minimumAmount'}
                  inputRef={(node) => {
                    fields.current['minimumAmount'] = node;
                  }}
                  label={'작은 버전의 분량 · 선택'}
                  limit={100}
                  options={{ placeholder: '예: 3개' }}
                  values={values}
                  locked={locked}
                  onChange={update}
                />
                <PlanField
                  fieldKey={'minimumMinutes'}
                  inputRef={(node) => {
                    fields.current['minimumMinutes'] = node;
                  }}
                  label={'작은 버전의 예상 시간(분) · 선택'}
                  limit={4}
                  options={{ numeric: true }}
                  values={values}
                  locked={locked}
                  onChange={update}
                />
                <PlanField
                  fieldKey={'nextAction'}
                  inputRef={(node) => {
                    fields.current['nextAction'] = node;
                  }}
                  label={'다음에 시작할 행동 · 선택'}
                  limit={300}
                  options={{
                    placeholder: '예: 어제 틀린 단어부터 펼치기',
                  }}
                  values={values}
                  locked={locked}
                  onChange={update}
                />
              </>
            ) : null}
            {plan ? (
              <>
                <PlanField
                  fieldKey={'effectiveFromDate'}
                  inputRef={(node) => {
                    fields.current['effectiveFromDate'] = node;
                  }}
                  label={'수정 적용일'}
                  limit={10}
                  options={{ date: true }}
                  values={values}
                  locked={locked}
                  onChange={update}
                />
                <AppText variant="caption" tone="secondary">
                  적용일 이후의 계획을 바꿔요. 지난 실천 기록은 그대로 남아요.
                </AppText>
              </>
            ) : null}
            {confirmation ? (
              <View style={styles.field}>
                <AppText>
                  {confirmation === 'ACTIVE'
                    ? '이 반복 계획을 다시 시작할까요?'
                    : confirmation === 'ARCHIVED'
                      ? '이 계획을 보관할까요? 앞으로의 할 일은 멈추고 지나온 기록은 남아요. 보관 후에는 다시 수정하거나 활성화할 수 없어요.'
                      : '이 계획을 잠시 멈출까요? 앞으로의 할 일은 기록함으로 옮기고 지나온 기록은 남아요.'}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  입력 중인 내용 수정은 저장하지 않고 상태만 바꿔요.
                </AppText>
                {error && !errorField ? <InlineNotice tone="danger" message={error} /> : null}
                <View style={styles.row}>
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onPress={() => {
                      setConfirmation(null);
                      setError(null);
                    }}
                  >
                    취소
                  </Button>
                  <Button loading={busy} disabled={blocked} onPress={() => void changeStatus()}>
                    확인
                  </Button>
                </View>
              </View>
            ) : (
              <>
                {plan ? (
                  <View style={styles.row}>
                    <Button
                      variant="ghost"
                      size="compact"
                      disabled={busy || blocked}
                      onPress={() =>
                        setConfirmation(plan.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE')
                      }
                    >
                      {plan.status === 'ACTIVE' ? '잠시 멈추기' : '다시 시작'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="compact"
                      disabled={busy || blocked}
                      onPress={() => setConfirmation('ARCHIVED')}
                    >
                      계획 보관
                    </Button>
                  </View>
                ) : null}
              </>
            )}
            {plan?.schedule.notifyAtTime ? (
              <AppText variant="caption" tone="secondary">
                기존 알림 시각 {plan.schedule.notifyAtTime.slice(0, 5)}을 유지해요.
              </AppText>
            ) : null}
          </View>
        </DetailSheet>
        {discard ? (
          <ConfirmDialog
            title="입력한 내용을 버릴까요?"
            message="저장하지 않은 변경이 있어요."
            confirmLabel="버리기"
            cancelLabel="계속 작성"
            onConfirm={onDone}
            onCancel={() => setDiscard(false)}
          />
        ) : null}
      </Modal>
    </PlanErrorContext.Provider>
  );
}
const styles = StyleSheet.create({
  header: { position: 'relative' },
  heading: { minWidth: 0 },
  title: { paddingRight: 44, letterSpacing: 0 },
  close: { position: 'absolute', right: -10, top: -5 },
  context: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], marginTop: 6 },
  contextText: { flex: 1, minWidth: 0 },
  dot: { width: 10, height: 10, borderRadius: radii.full },
  sheetContent: { paddingTop: spacing[6], paddingBottom: spacing[4] },
  sheetFooter: { borderTopWidth: 0, paddingTop: spacing[4] },
  footer: { gap: spacing[3] },
  primaryFields: { gap: spacing[6] },
  setting: { gap: spacing[3], paddingVertical: spacing[3] },
  disclosure: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], minHeight: 48 },
  disclosureIcon: { width: 24, alignItems: 'center' },
  form: { gap: spacing[3] },
  field: { gap: spacing[2] },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  input: {
    minHeight: 48,
    fontSize: 16,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[3],
    borderWidth: 1,
    borderRadius: radii.md,
  },
});

function PlanField({
  fieldKey,
  label,
  limit,
  options,
  values,
  locked,
  onChange,
  inputRef,
}: {
  inputRef?: React.Ref<TextInput>;
  fieldKey: Exclude<keyof GoalPlanValues, 'days'>;
  label: string;
  limit: number;
  options: { placeholder?: string; numeric?: boolean; date?: boolean; multiline?: boolean };
  values: GoalPlanValues;
  locked: boolean;
  onChange: (field: keyof GoalPlanValues, value: string) => void;
}) {
  const theme = useAppTheme();
  const validation = useContext(PlanErrorContext);
  const errorId = useId();
  const message = validation.field === fieldKey ? validation.message : null;
  return (
    <View style={styles.field}>
      <AppText variant="label" weight="semibold">
        {label}
      </AppText>
      <TextField
        ref={inputRef}
        invalid={Boolean(message)}
        errorMessage={message ?? undefined}
        errorMessageId={errorId}
        accessibilityLabel={label}
        editable={!locked}
        value={values[fieldKey]}
        maxLength={limit}
        placeholder={options.placeholder}
        placeholderTextColor={theme.colors.textMuted}
        multiline={options.multiline}
        keyboardType={options.numeric || options.date ? 'number-pad' : 'default'}
        inputMode={options.numeric || options.date ? 'numeric' : 'text'}
        onChangeText={(value) =>
          onChange(fieldKey, options.date ? formatDdayTargetDateInput(value) : value)
        }
        style={[
          styles.input,
          fieldKey === 'standard' && { height: 72, minHeight: 72, textAlignVertical: 'top' },
          {
            color: theme.colors.text,
            backgroundColor: theme.colors.surfaceMuted,
            borderColor: message ? theme.colors.danger : theme.colors.borderStrong,
          },
        ]}
      />
      {message ? (
        <AppText nativeID={errorId} accessibilityRole="alert" tone="danger" variant="caption">
          {message}
        </AppText>
      ) : null}
    </View>
  );
}
