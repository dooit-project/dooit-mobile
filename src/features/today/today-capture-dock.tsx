import { useEffect, useRef, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcon, Button, focusControl } from '@/components/ui';
import { radii, spacing, useAppTheme } from '@/theme';

type TodayCaptureDockProps = {
  onCreateTask: () => void;
  onOpenInbox?: () => void;
  restoreFocus?: boolean;
};

export function TodayCaptureDock({
  onCreateTask,
  onOpenInbox,
  restoreFocus,
}: TodayCaptureDockProps) {
  const theme = useAppTheme();
  const addButtonRef = useRef<ComponentRef<typeof Button>>(null);

  useEffect(() => {
    if (!restoreFocus) return;
    const frame = requestAnimationFrame(() => focusControl(addButtonRef.current));
    return () => cancelAnimationFrame(frame);
  }, [restoreFocus]);

  return (
    <View accessibilityLabel="빠른 작성" pointerEvents="box-none" style={styles.container}>
      {onOpenInbox ? (
        <Button
          accessibilityLabel="기록함"
          accessibilityHint="날짜 없이 기록하거나 오늘 할 일을 고릅니다."
          variant="ghost"
          leading={<AppIcon color={theme.colors.textSecondary} name="inbox" size="action" />}
          onPress={onOpenInbox}
          style={{ paddingHorizontal: spacing[2] }}
        >
          기록함
        </Button>
      ) : null}
      <Button
        ref={addButtonRef}
        accessibilityHint="바로 입력하거나 일정 또는 아이디어 작성을 선택합니다."
        accessibilityLabel="할 일 추가"
        focusAppearance="ring"
        leading={<AppIcon color={theme.colors.textOnPrimary} name="plus" size="list" />}
        onPress={onCreateTask}
        style={styles.addButton}
      >
        할 일 추가
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignSelf: 'center',
    maxWidth: 720,
    paddingBottom: spacing[5],
    paddingHorizontal: spacing[4],
    width: '100%',
  },
  addButton: {
    alignSelf: 'flex-end',
    borderRadius: radii.full,
    minHeight: 50,
    paddingHorizontal: spacing[5],
  },
});
