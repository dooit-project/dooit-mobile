import { Pressable, StyleSheet, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { AppText, uiAuditProps } from '@/components/ui';
import { sizes, spacing, useAppTheme } from '@/theme';

export function WorkspaceNoteCheckbox({
  title,
  checked,
  disabled,
  onPress,
}: {
  title: string;
  checked: boolean;
  disabled: boolean;
  onPress?: () => void;
}) {
  const theme = useAppTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={title}
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      {...uiAuditProps({ uiRow: 'note-item', uiAlign: 'title-line', uiTouch: '44' })}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.65 : 1 }]}
    >
      <View {...uiAuditProps({ uiIcon: 'control' })} style={styles.control}>
        <SymbolView
          name={
            checked
              ? { ios: 'checkmark.square.fill', android: 'check_box', web: 'check_box' }
              : {
                  ios: 'square',
                  android: 'check_box_outline_blank',
                  web: 'check_box_outline_blank',
                }
          }
          size={sizes.listIcon}
          tintColor={checked ? theme.colors.primary : theme.colors.textMuted}
        />
      </View>
      <View style={styles.text}>
        <AppText
          {...uiAuditProps({ uiText: 'title' })}
          tone={checked ? 'secondary' : 'default'}
          style={checked ? { textDecorationLine: 'line-through' } : undefined}
        >
          {title}
        </AppText>
      </View>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: sizes.touchTarget,
    gap: spacing[1],
  },
  control: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: { flex: 1, minWidth: 0, paddingTop: 10, paddingBottom: 10 },
});
