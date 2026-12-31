import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import { useMoveTaskToToday, useQuickCaptureTask } from '@/features/tasks';
import { hasUnsupportedTiming } from '@/features/tasks/quick-schedule';
import { ApiClientError } from '@/services/api/api-error';
import { useAppToday } from '@/services/time/use-app-today';
import type { TaskQuickCaptureResponse } from '@/types';
import { APP_TIME_ZONE, toApiLocalDate } from '@/utils';

const timingNotice = '시각·반복은 ‘일정’에서 설정해 주세요.';
const todoTimingRefusal =
  'TODO 빠른 등록은 시각 또는 반복 표현을 지원하지 않습니다. 날짜만 입력해주세요.';

type QuickCaptureStateOptions = {
  isExpanded: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  onCaptured?: (response: TaskQuickCaptureResponse) => void;
};

export function useQuickCaptureState({
  isExpanded,
  onExpandedChange,
  onCaptured,
}: QuickCaptureStateOptions) {
  const submittingRef = useRef(false);
  const today = useAppToday();
  const quickCapture = useQuickCaptureTask();
  const moveToToday = useMoveTaskToToday();
  const [title, setTitle] = useState('');
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ error: Error; requestedType: 'TODO' } | null>(null);
  const [moveFailure, setMoveFailure] = useState<Error | null>(null);
  const [result, setResult] = useState<TaskQuickCaptureResponse | null>(null);
  const [noticeContext, setNoticeContext] = useState({ isExpanded, today });
  if (noticeContext.isExpanded !== isExpanded || noticeContext.today !== today) {
    setNoticeContext({ isExpanded, today });
    setResult(null);
  }
  const isBusy = quickCapture.isPending || moveToToday.isPending;
  const canSubmit = title.trim().length > 0 && !isBusy;
  const knownTimingRefusal =
    failure?.requestedType === 'TODO' &&
    failure.error instanceof ApiClientError &&
    (failure.error.kind === 'api' || failure.error.kind === 'http') &&
    failure.error.status === 400 &&
    failure.error.code === 10001 &&
    failure.error.message === todoTimingRefusal;
  const error = validationMessage ?? (knownTimingRefusal ? timingNotice : failure?.error.message);
  const generation = useRef(0);
  const { reset: resetCapture } = quickCapture;
  const { reset: resetMove } = moveToToday;

  useLayoutEffect(() => {
    // A notice belongs to this visit and date. Detach old per-call callbacks before a new draft.
    submittingRef.current = false;
    resetCapture();
    resetMove();
    return () => {
      generation.current += 1;
      submittingRef.current = false;
    };
  }, [isExpanded, today, resetCapture, resetMove]);

  const canOpenForm = () => !submittingRef.current && !isBusy;

  const handleChange = (value: string) => {
    if (submittingRef.current) return false;
    setTitle(value);
    setValidationMessage(null);
    setFailure(null);
    setMoveFailure(null);
    setResult(null);
    quickCapture.reset();
    moveToToday.reset();
    return true;
  };

  const handleSubmit = () => {
    if (submittingRef.current || isBusy) return;
    const normalizedTitle = title.trim();

    if (!normalizedTitle) {
      setValidationMessage('기록할 내용을 입력해 주세요.');
      return 'invalid' as const;
    }

    if (hasUnsupportedTiming(normalizedTitle)) {
      setValidationMessage(timingNotice);
      return 'invalid' as const;
    }

    submittingRef.current = true;
    const visit = generation.current;
    quickCapture.mutate(
      {
        text: normalizedTitle,
        referenceDate: toApiLocalDate(),
        timeZone: APP_TIME_ZONE,
        requestedType: 'TODO',
      },
      {
        onSuccess: (response) => {
          if (visit !== generation.current) return;
          setTitle('');
          setFailure(null);
          setResult(response);
          Keyboard.dismiss();
          onCaptured?.(response);
        },
        onError: (error) => {
          if (visit === generation.current) setFailure({ error, requestedType: 'TODO' });
        },
        onSettled: () => {
          if (visit === generation.current) submittingRef.current = false;
        },
      },
    );
  };

  const closeComposer = useCallback(() => {
    if (submittingRef.current || quickCapture.isPending || moveToToday.isPending) return;
    onExpandedChange(false);
    setValidationMessage(null);
    setResult(null);
    moveToToday.reset();
    Keyboard.dismiss();
  }, [moveToToday, onExpandedChange, quickCapture.isPending]);

  const handleMoveToToday = () => {
    if (!result || isBusy || submittingRef.current) return;

    submittingRef.current = true;
    const visit = generation.current;
    moveToToday.mutate(result.task.id, {
      onSuccess: (task) => {
        if (visit !== generation.current) return;
        setMoveFailure(null);
        setResult((current) => (current?.task.id === task.id ? { ...current, task } : current));
      },
      onError: (error) => {
        if (visit === generation.current) setMoveFailure(error);
      },
      onSettled: () => {
        if (visit === generation.current) submittingRef.current = false;
      },
    });
  };

  const clearResult = () => setResult(null);

  return {
    today,
    title,
    error,
    failure,
    moveFailure,
    result,
    isBusy,
    canSubmit,
    isCapturing: quickCapture.isPending,
    isMoving: moveToToday.isPending,
    canOpenForm,
    handleChange,
    handleSubmit,
    closeComposer,
    handleMoveToToday,
    clearResult,
  };
}
