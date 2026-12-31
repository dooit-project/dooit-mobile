import type { RecurrenceFrequency, TaskType, TaskUpsertRequest } from '@/types';
import { photoNoteError } from '@/services/api/task-photo';
import { isLocalDateString } from '@/utils';

import { parseEstimatedDurationMinutes } from './task-duration';
import {
  buildTaskRecurrenceRequest,
  isValidRecurrenceInterval,
  type RecurrenceMode,
} from './task-form-recurrence';
import { normalizeScheduleFormInput } from './task-form-schedule';
import {
  buildTaskNotificationFields,
  type TaskNotificationTiming,
} from './task-notification-timing';

export type TaskFormValues = {
  title: string;
  description: string;
  category: string;
  estimatedDurationMinutes: string;
  type: TaskType;
  allDay: boolean;
  scheduleDate: string;
  startTime: string;
  endTime: string;
  recurrenceMode: RecurrenceMode;
  recurrenceFrequency: RecurrenceFrequency;
  recurrenceInterval: string;
  notificationTiming: TaskNotificationTiming;
};

export type ValidationField =
  | 'title'
  | 'description'
  | 'scheduleDate'
  | 'startTime'
  | 'endTime'
  | 'estimatedDurationMinutes'
  | 'recurrenceMode';
export type ValidationError = { field: ValidationField; message: string };

type TaskFormRequestResult =
  | { ok: true; request: TaskUpsertRequest }
  | ({ ok: false } & ValidationError);

export function buildTaskFormRequest(
  values: TaskFormValues,
  initialValues: TaskFormValues,
  hasInitialTask: boolean,
  hasImage = false,
): TaskFormRequestResult {
  const title = values.title.trim();
  const description = hasImage ? values.description : values.description.trim();
  const category = values.category.trim();
  const isSchedule = values.type === 'SCHEDULE';

  if (!title) {
    return { ok: false, field: 'title', message: '제목을 입력해 주세요.' };
  }

  const schedule = isSchedule
    ? normalizeScheduleFormInput({
        allDay: values.allDay,
        date: values.scheduleDate,
        startTime: values.startTime,
        endTime: values.endTime,
      })
    : null;

  if (schedule && !schedule.ok) {
    return {
      ok: false,
      field: schedule.field === 'date' ? 'scheduleDate' : schedule.field,
      message: schedule.message,
    };
  }

  if (isSchedule && values.recurrenceMode !== 'NONE') {
    // Schedule normalization trims the date; recurrence validation uses the original input.
    if (!isLocalDateString(values.scheduleDate)) {
      return {
        ok: false,
        field: 'scheduleDate',
        message: '반복 기준 날짜를 YYYY-MM-DD 형식으로 입력해 주세요.',
      };
    }

    if (
      values.recurrenceMode === 'CUSTOM' &&
      !isValidRecurrenceInterval(values.recurrenceInterval)
    ) {
      return {
        ok: false,
        field: 'recurrenceMode',
        message: '반복 간격은 1부터 99 사이의 숫자로 입력해 주세요.',
      };
    }
  }

  if (hasImage) {
    const message = photoNoteError(description);
    if (message)
      return {
        ok: false,
        field: 'description',
        message:
          description.length > 255
            ? '사진 메모는 255자까지 쓸 수 있어요. 글을 줄여 주세요.'
            : message,
      };
  }

  const estimatedDuration = parseEstimatedDurationMinutes(values.estimatedDurationMinutes);
  if (!estimatedDuration.ok) {
    return {
      ok: false,
      field: 'estimatedDurationMinutes',
      message: '예상 시간은 5분 이상 1440분 이하로 입력해 주세요.',
    };
  }

  const recurrence =
    isSchedule && isLocalDateString(values.scheduleDate)
      ? buildTaskRecurrenceRequest(
          {
            mode: values.recurrenceMode,
            customFrequency: values.recurrenceFrequency,
            customInterval: values.recurrenceInterval,
          },
          values.scheduleDate,
        )
      : null;
  const notification = schedule
    ? buildTaskNotificationFields(values.notificationTiming, schedule.startAt, schedule.allDay)
    : { notificationEnabled: false, notifyAt: null };

  return {
    ok: true,
    request: {
      title,
      description: description || null,
      category: category || null,
      estimatedDurationMinutes: estimatedDuration.value,
      type: values.type,
      allDay: schedule?.allDay ?? false,
      startAt: schedule?.startAt ?? null,
      endAt: schedule?.endAt ?? null,
      recurrence:
        hasInitialTask &&
        values.recurrenceMode === initialValues.recurrenceMode &&
        values.recurrenceFrequency === initialValues.recurrenceFrequency &&
        values.recurrenceInterval === initialValues.recurrenceInterval
          ? undefined
          : recurrence,
      ...notification,
    },
  };
}
