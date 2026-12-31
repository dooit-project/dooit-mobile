import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type DimensionValue,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sizes, spacing, useAppTheme, useMobileLayout } from '@/theme';

import { isolateModal } from './modal-isolation';

let openingControl: HTMLElement | null = null;
let sheetGeneration = 0;

/** Capture the initiating control before the navigator hides its screen and blurs it. */
export function useDetailSheetTriggerTracking() {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const remember = (event: Event) => {
      if (!(event.target instanceof Element) || event.target.closest('[role="dialog"]')) return;
      if (event instanceof KeyboardEvent && !['Enter', ' '].includes(event.key)) return;
      openingControl = event.target.closest<HTMLElement>('button, [role="button"]');
    };
    document.addEventListener('pointerdown', remember, true);
    document.addEventListener('keydown', remember, true);
    return () => {
      document.removeEventListener('pointerdown', remember, true);
      document.removeEventListener('keydown', remember, true);
      openingControl = null;
    };
  }, []);
}

/** A route overlay. Navigation keeps the previous screen mounted behind this view. */
export function DetailSheet({
  children,
  header,
  notice,
  overlay,
  footer,
  label,
  onClose,
  expanded = false,
  returnFocusLabel,
  modalActive = false,
  scrollRef,
  onScroll,
  fillContent = false,
  collapsedHeight = '84%',
  horizontalPadding,
  contentContainerStyle,
  footerStyle,
  height,
}: {
  children: ReactNode;
  header: ReactNode;
  notice?: ReactNode;
  overlay?: ReactNode;
  footer?: ReactNode;
  label: string;
  onClose: () => void;
  expanded?: boolean;
  returnFocusLabel?: string;
  modalActive?: boolean;
  scrollRef?: Ref<ScrollView>;
  onScroll?: ScrollViewProps['onScroll'];
  fillContent?: boolean;
  collapsedHeight?: `${number}%`;
  horizontalPadding?: number;
  contentContainerStyle?: StyleProp<ViewStyle>;
  footerStyle?: StyleProp<ViewStyle>;
  height?: DimensionValue;
}) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { screenPadding } = useMobileLayout();
  const padding = horizontalPadding ?? screenPadding;
  const dialogRef = useRef<ComponentRef<typeof View>>(null);
  const closeRef = useRef(onClose);
  const modalActiveRef = useRef(modalActive);
  const [dragOffset] = useState(() => new Animated.Value(0));
  const dragResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !modalActive,
        onPanResponderGrant: (event) => event.preventDefault(),
        onMoveShouldSetPanResponder: (_, gesture) =>
          !modalActive && gesture.dy > 8 && gesture.dy > Math.abs(gesture.dx) * 1.5,
        onPanResponderMove: (_, gesture) => dragOffset.setValue(Math.max(0, gesture.dy)),
        onPanResponderRelease: (_, gesture) => {
          Animated.spring(dragOffset, {
            toValue: 0,
            useNativeDriver: Platform.OS !== 'web',
          }).start();
          if (gesture.dy >= 80 && !modalActive) onClose();
        },
        onPanResponderTerminate: () => {
          Animated.spring(dragOffset, {
            toValue: 0,
            useNativeDriver: Platform.OS !== 'web',
          }).start();
        },
      }),
    [dragOffset, modalActive, onClose],
  );
  const returnLabelRef = useRef(returnFocusLabel);
  useLayoutEffect(() => {
    closeRef.current = onClose;
    modalActiveRef.current = modalActive;
    returnLabelRef.current = returnFocusLabel;
  }, [onClose, returnFocusLabel, modalActive]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const dialog = dialogRef.current as unknown as HTMLElement | null;
    if (!dialog) return;
    const generation = ++sheetGeneration;
    const previous = openingControl ?? (document.activeElement as HTMLElement | null);
    openingControl = null;
    const releaseIsolation = isolateModal(dialog);
    const focusable = () =>
      [
        ...dialog.querySelectorAll<HTMLElement>(
          'button, input, textarea, [tabindex="0"], [role="button"], [role="checkbox"]',
        ),
      ].filter(
        (element) =>
          !element.closest('[inert], [aria-hidden="true"]') &&
          element.getAttribute('aria-disabled') !== 'true' &&
          !element.hasAttribute('disabled') &&
          element.getClientRects().length > 0,
      );
    // Start at the dialog's reading position. Tab still reaches the controls in order.
    const focusFirst = () => dialog.focus({ preventScroll: true });
    const frame = requestAnimationFrame(() => {
      // A fast Tab or a nested modal may already have chosen its control.
      if (!modalActiveRef.current && !dialog.contains(document.activeElement)) focusFirst();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      // An active menu owns its first Escape and keyboard navigation.
      if (modalActiveRef.current || event.defaultPrevented || dialog.querySelector('[role="menu"]'))
        return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
      } else if (event.key === 'Tab') {
        const elements = focusable();
        const index = elements.indexOf(document.activeElement as HTMLElement);
        if (!elements.length) {
          event.preventDefault();
          dialog.focus();
        } else if (
          (event.shiftKey && index <= 0) ||
          (!event.shiftKey &&
            (document.activeElement === document.body || index === elements.length - 1))
        ) {
          event.preventDefault();
          elements[event.shiftKey ? elements.length - 1 : 0].focus();
        }
      }
    };
    const containFocus = (event: FocusEvent) => {
      if (!modalActiveRef.current && event.target instanceof Node && !dialog.contains(event.target))
        focusFirst();
    };
    // RN Web TextInput stops key bubbling; capture also covers Escape/Tab while typing.
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('focusin', containFocus);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('focusin', containFocus);
      releaseIsolation();
      // The stack can reveal its previous screen after this route unmounts.
      const restore = (remaining: number) => {
        // A newly mounted sheet owns its own reading position and row return.
        if (generation !== sheetGeneration) return;
        const available = (element: HTMLElement) =>
          element.isConnected &&
          !element.closest('[inert], [aria-hidden="true"]') &&
          element.getClientRects().length > 0;
        const focused = document.activeElement;
        if (focused instanceof HTMLElement && focused !== document.body && available(focused))
          return;
        const original =
          previous && previous !== document.body && available(previous) ? previous : null;
        const matching = returnLabelRef.current
          ? [...document.querySelectorAll<HTMLElement>('[aria-label]')].find((element) => {
              const label = element.getAttribute('aria-label') ?? '';
              return (
                (label === returnLabelRef.current ||
                  (label.startsWith(returnLabelRef.current!) && label.endsWith('상세 보기'))) &&
                available(element)
              );
            })
          : null;
        const target = original ?? matching;
        if (target) target.focus();
        else if (remaining > 0) requestAnimationFrame(() => restore(remaining - 1));
      };
      requestAnimationFrame(() => restore(30));
    };
  }, []);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.overlay}
    >
      <Pressable
        accessible={false}
        importantForAccessibility="no"
        onPress={onClose}
        style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.overlay }]}
      />
      <Animated.View
        ref={dialogRef}
        accessibilityLabel={label}
        accessibilityViewIsModal
        role={Platform.OS === 'web' ? 'dialog' : undefined}
        aria-modal={Platform.OS === 'web' ? true : undefined}
        tabIndex={Platform.OS === 'web' ? -1 : undefined}
        style={[
          styles.sheet,
          Platform.OS === 'web' ? { outlineWidth: 0 } : undefined,
          { transform: [{ translateY: dragOffset }] },
          {
            backgroundColor: theme.colors.surface,
            marginTop: Math.max(insets.top, spacing[2]),
            height: height ?? (expanded ? '96%' : collapsedHeight),
          },
        ]}
      >
        <View accessible={false} {...dragResponder.panHandlers} style={styles.handleTarget}>
          <View style={[styles.handle, { backgroundColor: theme.colors.border }]} />
        </View>
        <View style={{ paddingHorizontal: padding }}>{header}</View>
        {notice ? (
          <View style={{ paddingHorizontal: padding, paddingTop: spacing[2] }}>{notice}</View>
        ) : null}
        <ScrollView
          ref={scrollRef}
          style={footer ? { flex: 1, minHeight: 0 } : undefined}
          onScroll={onScroll}
          scrollEventThrottle={16}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
          contentContainerStyle={[
            {
              flexGrow: fillContent ? 1 : undefined,
              paddingHorizontal: padding,
              paddingTop: spacing[2],
              paddingBottom: Math.max(insets.bottom, spacing[6]),
            },
            contentContainerStyle,
          ]}
        >
          {children}
        </ScrollView>
        {footer ? (
          <View
            style={[
              {
                paddingHorizontal: padding,
                paddingTop: spacing[3],
                paddingBottom: Math.max(insets.bottom, spacing[4]),
                borderTopWidth: 1,
                borderTopColor: theme.colors.border,
                flexShrink: 0,
              },
              footerStyle,
            ]}
          >
            {footer}
          </View>
        ) : null}
        {overlay}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: sizes.contentMaxWidth,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: 'hidden',
    flexShrink: 1,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  handleTarget: { height: 20, alignItems: 'center', justifyContent: 'center' },
});
