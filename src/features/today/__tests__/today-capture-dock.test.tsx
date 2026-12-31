import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { TodayCaptureDock } from '../today-capture-dock';

jest.mock('@/theme', () => ({ radii: {}, spacing: {}, useAppTheme: () => ({ colors: {} }) }));
jest.mock('@/components/ui', () => ({ AppText: 'AppText', AppIcon: 'AppIcon', Button: 'Button' }));

test('할 일 추가 한 번으로 입력을 연다', () => {
  let screen: ReactTestRenderer;
  const open = jest.fn();
  act(() => {
    screen = create(<TodayCaptureDock onCreateTask={open} />);
  });
  act(() => screen!.root.findByProps({ accessibilityLabel: '할 일 추가' }).props.onPress());
  expect(open).toHaveBeenCalledTimes(1);
  act(() => screen!.unmount());
});
