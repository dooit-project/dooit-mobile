import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { acquireInertElements } from '@/components/ui/modal-isolation';
import { TabScene } from '../tab-scene';

let mockFocused = true;
jest.mock('react-native/Libraries/Components/View/View', () => ({ default: 'View' }));
jest.mock('expo-router', () => ({ useIsFocused: () => mockFocused }));

test('비활성 탭은 접근성과 키보드 탐색을 막되 모달의 inert를 해제하지 않는다', () => {
  const scene = { inert: false } as HTMLElement;
  let screen!: ReactTestRenderer;
  const render = () => <TabScene>{null}</TabScene>;
  act(() => {
    screen = create(render(), { createNodeMock: () => scene });
  });
  const focus = (focused: boolean) => {
    mockFocused = focused;
    act(() => screen.update(render()));
  };
  expect(scene.inert).toBe(false);
  focus(false);
  expect(screen.root.findAllByProps({ 'aria-hidden': true }).length).toBeGreaterThan(0);
  expect(scene.inert).toBe(true);
  const release = acquireInertElements([scene]);
  focus(true);
  expect(scene.inert).toBe(true);
  release();
  expect(scene.inert).toBe(false);
  focus(false);
  act(() => screen.unmount());
  expect(scene.inert).toBe(false);
});
