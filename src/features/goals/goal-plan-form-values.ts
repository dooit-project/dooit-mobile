import type {
  GoalPlanCreateRequest,
  GoalPlanResponse,
  GoalPlanUpdateRequest,
  GoalScheduleDay,
} from '@/types';
import { goalPlanLimits } from '@/types';
import { isLocalDateString } from '@/utils';

export const goalPlanDays: { value: GoalScheduleDay; label: string }[] = [
  { value: 'MO', label: '월' },
  { value: 'TU', label: '화' },
  { value: 'WE', label: '수' },
  { value: 'TH', label: '목' },
  { value: 'FR', label: '금' },
  { value: 'SA', label: '토' },
  { value: 'SU', label: '일' },
];
export type GoalPlanValues = {
  name: string;
  trigger: string;
  startDate: string;
  days: GoalScheduleDay[];
  standard: string;
  minimum: string;
  standardAmount: string;
  minimumAmount: string;
  standardMinutes: string;
  minimumMinutes: string;
  nextAction: string;
  effectiveFromDate: string;
};
export function initialGoalPlanValues(today: string, plan?: GoalPlanResponse): GoalPlanValues {
  return {
    name: plan?.name ?? '',
    trigger: plan?.triggerText ?? '',
    startDate: plan?.schedule.startDate ?? today,
    days: plan ? [...plan.schedule.days] : goalPlanDays.map((day) => day.value),
    standard: plan?.standardAction.text ?? '',
    minimum: plan?.minimumAction?.text ?? '',
    standardAmount: plan?.standardAction.targetAmount ?? '',
    minimumAmount: plan?.minimumAction?.targetAmount ?? '',
    standardMinutes: plan?.standardAction.estimatedMinutes?.toString() ?? '',
    minimumMinutes: plan?.minimumAction?.estimatedMinutes?.toString() ?? '',
    nextAction: plan?.nextAction ?? '',
    effectiveFromDate: today,
  };
}
export class GoalPlanValidationError extends Error {
  constructor(
    public field: keyof GoalPlanValues,
    message: string,
  ) {
    super(message);
    this.name = 'GoalPlanValidationError';
  }
}

export function buildGoalPlanRequest(
  values: GoalPlanValues,
  goalId: number,
  plan?: GoalPlanResponse,
): GoalPlanCreateRequest & GoalPlanUpdateRequest {
  const name =
      values.name.trim() ||
      (values.standard.trim().length <= 120 ? values.standard.trim() : '반복할 일'),
    standard = values.standard.trim(),
    minimum = values.minimum.trim();
  function invalid(field: keyof GoalPlanValues, message: string): never {
    throw new GoalPlanValidationError(field, message);
  }
  if (!standard) invalid('standard', '할 일을 입력해 주세요.');
  if (!name || name.length > goalPlanLimits.name)
    invalid('name', '계획 이름을 120자 이내로 입력해 주세요.');
  if (!isLocalDateString(values.startDate))
    invalid('startDate', '시작일을 올바른 연도·월·일로 입력해 주세요.');
  if (plan && !isLocalDateString(values.effectiveFromDate))
    invalid('effectiveFromDate', '수정 적용일을 올바른 연도·월·일로 입력해 주세요.');
  if (
    !values.days.length ||
    values.days.some((value) => !goalPlanDays.some((day) => day.value === value))
  )
    invalid('days', '반복할 요일을 하나 이상 선택해 주세요.');
  for (const field of ['standard', 'minimum'] as const) {
    if (values[field].trim().length > 500) invalid(field, '행동을 500자 이내로 입력해 주세요.');
  }
  for (const [field, limit] of [
    ['trigger', 200],
    ['nextAction', 300],
    ['standardAmount', 100],
    ['minimumAmount', 100],
  ] as const) {
    if (values[field].length > limit) invalid(field, `문장을 ${limit}자 이내로 입력해 주세요.`);
  }
  function minutes(raw: string, field: 'standardMinutes' | 'minimumMinutes') {
    if (!raw.trim()) return null;
    if (!/^\d+$/.test(raw.trim()) || Number(raw) < 1 || Number(raw) > 1440)
      invalid(field, '예상 시간은 1~1440분의 정수로 입력해 주세요.');
    return Number(raw);
  }
  return {
    goalId,
    name,
    triggerText: values.trigger.trim() || null,
    schedule: {
      startDate: values.startDate,
      days: goalPlanDays.filter((day) => values.days.includes(day.value)).map((day) => day.value),
      timeZone: plan?.schedule.timeZone ?? 'Asia/Seoul',
      notifyAtTime: plan?.schedule.notifyAtTime ?? null,
    },
    standardAction: {
      text: standard,
      targetAmount: values.standardAmount.trim() || null,
      estimatedMinutes: minutes(values.standardMinutes, 'standardMinutes'),
    },
    minimumAction: minimum
      ? {
          text: minimum,
          targetAmount: values.minimumAmount.trim() || null,
          estimatedMinutes: minutes(values.minimumMinutes, 'minimumMinutes'),
        }
      : null,
    nextAction: values.nextAction.trim() || null,
    ...(plan ? { effectiveFromDate: values.effectiveFromDate } : {}),
  };
}
