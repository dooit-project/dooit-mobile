import { forwardRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { AppIcon, AppText, ItemLeading, uiAuditProps, type AppIconName } from '@/components/ui';
import { palette, spacing, useAppTheme } from '@/theme';

export const TaskFormPropertyRow = forwardRef<
  ComponentRef<typeof Pressable>,
  {
    icon: AppIconName;
    label: string;
    value: string;
    disabled?: boolean;
    onPress: () => void;
    appearance?: 'default' | 'sheet';
    divided?: boolean;
    'aria-invalid'?: boolean;
    'aria-describedby'?: string;
    accessibilityState?: PressableProps['accessibilityState'];
  }
>(function TaskFormPropertyRow(
  {
    icon,
    label,
    value,
    disabled,
    onPress,
    appearance = 'default',
    divided = false,
    accessibilityState,
    ...accessibilityProps
  },
  ref,
) {
  const theme = useAppTheme();
  const sheet = appearance === 'sheet';
  const secondary = sheet && !theme.isDark ? palette.slate[500] : theme.colors.textSecondary;
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      {...accessibilityProps}
      ref={ref}
      {...uiAuditProps({ uiRow: 'task-form-property', uiAlign: 'text-block', uiTouch: '44' })}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value}, 변경`}
      accessibilityState={{ ...accessibilityState, disabled }}
      disabled={disabled}
      onPress={onPress}
      onFocus={(event) => {
        const target = event.currentTarget as unknown as { matches?: (value: string) => boolean };
        setFocused(Platform.OS !== 'web' || Boolean(target.matches?.(':focus-visible')));
      }}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.row,
        sheet && styles.sheetRow,
        divided && { borderTopWidth: 1, borderTopColor: theme.colors.border },
        {
          backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
          opacity: disabled ? 0.5 : 1,
        },
        focused && { outlineStyle: 'solid', outlineWidth: 2, outlineColor: theme.colors.primary },
      ]}
    >
      <ItemLeading>
        <AppIcon name={icon} size={sheet ? 'list' : 'menu'} color={secondary} />
      </ItemLeading>
      <View {...uiAuditProps({ uiText: 'block' })} style={styles.copy}>
        <AppText
          variant="body"
          weight={sheet ? 'medium' : 'semibold'}
          style={sheet && styles.label}
        >
          {label}
        </AppText>
        <AppText tone="secondary" variant="label" style={[styles.value, { color: secondary }]}>
          {value}
        </AppText>
      </View>
      {sheet ? (
        <View {...uiAuditProps({ uiIcon: 'slot' })} style={styles.chevron}>
          <AppIcon name="chevron-right" size="chevron" color={secondary} />
        </View>
      ) : (
        <AppIcon name="chevron-right" size="menu" color={secondary} />
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    minHeight: 56,
    paddingVertical: spacing[3],
  },
  sheetRow: { minHeight: 64 },
  chevron: { width: 16, alignItems: 'center' },
  label: { flexShrink: 1 },
  copy: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  value: { flexShrink: 1, textAlign: 'right' },
});
