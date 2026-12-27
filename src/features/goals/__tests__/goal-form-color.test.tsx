import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { Platform, TextInput } from 'react-native';
import { Button } from '@/components/ui';
import { GoalForm } from '../goal-form';

jest.mock('../use-goals', () => ({
  useSaveGoal: () => ({ mutateAsync: () => new Promise(() => {}) }),
}));
jest.mock('@/services/time/use-app-today', () => ({ useAppToday: () => '2026-12-26' }));
jest.mock('@/components/ui/app-icon', () => ({ AppIcon: () => null }));

it('exposes the one selected goal color on Web and native, before and after choosing a different color', () => {
  let screen!: ReactTestRenderer;
  act(() => {
    screen = create(<GoalForm color="#78947B" onCancel={jest.fn()} onSaved={jest.fn()} />);
  });
  const radios = () =>
    screen.root.findAll(
      (node) =>
        node.props.accessibilityRole === 'radio' && typeof node.props.onPress === 'function',
      { deep: false },
    );
  const checked = (name: string) => {
    expect(radios()).toHaveLength(6);
    for (const { props } of radios()) {
      expect(props['aria-checked']).toBe(props.accessibilityLabel === name);
      expect(props.accessibilityState.checked).toBe(props['aria-checked']);
    }
  };
  checked('세이지 색상');
  expect(radios()[0].props.onKeyDown).toBeUndefined();
  expect(radios()[0].props.onFocus).toBeUndefined();
  expect(radios()[0].props.tabIndex).toBeUndefined();
  act(() => radios()[1].props.onPress());
  checked('블루 색상');
  act(() => screen.unmount());
});

it('roves one Web tab stop with arrows and Space, leaves Tab alone and locks while saving', () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  let screen!: ReactTestRenderer;
  act(() => {
    screen = create(<GoalForm color="#78947B" onCancel={jest.fn()} onSaved={jest.fn()} />);
  });
  const radios = () =>
    screen.root.findAll(
      (node) =>
        node.props.accessibilityRole === 'radio' && typeof node.props.onPress === 'function',
      { deep: false },
    );
  const selected = (index: number, busy = false) => {
    expect(radios().map((n) => n.props.tabIndex)).toEqual(
      radios().map((_, i) => (i === index && !busy ? 0 : -1)),
    );
    expect(radios().map((n) => n.props['aria-checked'])).toEqual(
      radios().map((_, i) => i === index),
    );
  };
  const press = (index: number, key: string, handled = true) => {
    const preventDefault = jest.fn();
    act(() => radios()[index].props.onKeyDown({ key, preventDefault }));
    expect(preventDefault).toHaveBeenCalledTimes(handled ? 1 : 0);
  };
  try {
    selected(0);
    press(0, 'ArrowLeft');
    selected(5);
    press(5, 'ArrowRight');
    selected(0);
    press(0, 'ArrowUp');
    selected(5);
    press(5, 'ArrowDown');
    selected(0);
    press(3, ' ');
    selected(3);
    press(3, 'Tab', false);
    selected(3);
    act(() => radios()[1].props.onPress());
    selected(1);
    act(() => screen.root.findAllByType(TextInput)[0].props.onChangeText('매일 책 읽기'));
    act(() => {
      screen.root
        .findAllByType(Button)
        .find((n) => n.props.children === '목표 만들기')!
        .props.onPress();
    });
    selected(1, true);
    press(1, 'ArrowRight', false);
    press(2, ' ', false);
    selected(1, true);
  } finally {
    act(() => screen.unmount());
    jest.restoreAllMocks();
  }
});

it.each(['ArrowLeft', 'ArrowUp'])(
  'reveals wrapped Teal only inside the clipped form on %s',
  (key) => {
    jest.replaceProperty(Platform, 'OS', 'web');
    let screen!: ReactTestRenderer;
    try {
      act(() => {
        screen = create(<GoalForm color="#78947B" onCancel={jest.fn()} onSaved={jest.fn()} />);
      });
      const radio = (label: string) =>
        screen.root.find((n) => n.props.accessibilityLabel === label && n.props.onKeyDown);
      const preventDefault = jest.fn();
      act(() => radio('세이지 색상').props.onKeyDown({ key, preventDefault }));
      expect(preventDefault).toHaveBeenCalled();
      const teal = radio('틸 색상');
      expect(teal.props['aria-checked']).toBe(true);
      expect(teal.props.tabIndex).toBe(0);

      // 320 × 568, after five Tabs. The second row starts behind the bottom tabs.
      const page = { scrollTop: 0 };
      const form = {
        parentElement: page,
        scrollTop: 42,
        getBoundingClientRect: () => ({ top: 44, bottom: 488 }),
      };
      const color = {
        parentElement: { parentElement: form },
        ownerDocument: {
          scrollingElement: page,
          defaultView: {
            getComputedStyle: (node: unknown) => ({
              overflowY: node === form ? 'auto' : 'visible',
            }),
          },
        },
        matches: (selector: string): boolean => selector === ':focus-visible',
        getBoundingClientRect: () => ({ top: 538 - form.scrollTop, bottom: 582 - form.scrollTop }),
      };
      const focus = () => teal.props.onFocus?.({ currentTarget: color });
      focus();
      expect(form.scrollTop).toBe(96);
      expect(color.getBoundingClientRect().bottom).toBe(486);
      form.scrollTop = 311;
      focus();
      expect(form.scrollTop).toBe(311);
      expect(page.scrollTop).toBe(0);
      form.scrollTop = 42;
      color.matches = () => false;
      focus();
      expect(form.scrollTop).toBe(42);
    } finally {
      act(() => screen.unmount());
      jest.restoreAllMocks();
    }
  },
);
