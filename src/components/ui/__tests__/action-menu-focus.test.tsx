/** @jest-environment jsdom */
import React, { act, useState } from 'react';
import { BackHandler, UIManager } from 'react-native';
import { useActionMenu } from '../use-action-menu';

jest.mock('react-native', () => jest.requireActual('react-native-web'));
jest.mock('../app-icon', () => ({ AppIcon: () => null }));
jest.mock('@/theme', () => ({
  ...jest.requireActual('@/theme/tokens'),
  useAppTheme: () => jest.requireActual('@/theme/theme').darkTheme,
}));

const { createRoot } = jest.requireActual('react-dom/client');
const frames = new Map<number, FrameRequestCallback>();
const select = jest.fn();
let root: ReturnType<typeof createRoot>;

function Example() {
  const [open, setOpen] = useState(false);
  const menu = useActionMenu({
    open,
    onOpenChange: setOpen,
    disabled: false,
    label: '관리',
    triggerLabel: '더보기',
    items: ['정보', '연결', '삭제'].map((label) => ({
      key: label,
      label,
      icon: 'clock',
      onPress: () => select(label),
    })),
  });
  return (
    <div role="dialog">
      <button id="previous" />
      {menu.trigger}
      <button id="next" />
      {menu.overlay}
    </div>
  );
}

function frame() {
  const callbacks = [...frames.values()];
  frames.clear();
  act(() => callbacks.forEach((callback) => callback(0)));
}

function key(key: string, shiftKey = false) {
  const target = document.activeElement!;
  act(() => {
    for (const type of ['keydown', 'keyup']) {
      target.dispatchEvent(
        new KeyboardEvent(type, { key, shiftKey, bubbles: true, cancelable: true }),
      );
    }
    // JSDOM does not generate the browser's native button click from keyboard events.
    if (target instanceof HTMLButtonElement && (key === 'Enter' || key === ' ')) target.click();
  });
}

const control = (label: string) =>
  document.querySelector<HTMLElement>('[aria-label="' + label + '"]')!;
const active = () => document.activeElement?.getAttribute('aria-label');

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  Object.defineProperty(globalThis, 'fetch', { configurable: true, value: jest.fn() });
});
beforeEach(() => {
  let id = 0;
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frames.set(++id, callback);
    return id;
  });
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation((handle) => {
    if (handle != null) frames.delete(handle);
  });
  jest.spyOn(BackHandler, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  jest.spyOn(UIManager, 'measureInWindow').mockImplementation((_, done) => done(0, 0, 320, 568));
  jest.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue({ length: 1 } as DOMRectList);
  root = createRoot(document.body.appendChild(document.createElement('div')));
  act(() => root.render(<Example />));
  act(() => control('더보기').focus());
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  frames.clear();
  select.mockClear();
  jest.restoreAllMocks();
});

test.each([
  ['Enter', 'End', '삭제'],
  ['ArrowUp', 'Home', '정보'],
  ['ArrowUp', 'ArrowDown', '정보'],
  ['Enter', 'ArrowUp', '삭제'],
  [' ', 'focus', '연결'],
])('%s로 열고 초기 초점 프레임 전에 %s로 선택한 항목을 유지한다', (open, move, expected) => {
  key(open);
  frame(); // Measured and visible, with the initial focus frame still pending.
  expect(control('관리').style.opacity).toBe('1');
  if (move === 'focus') act(() => control('연결').focus());
  else key(move);
  expect(active()).toBe(expected);
  frame();
  expect(active()).toBe(expected);
  key(move === 'focus' ? ' ' : 'Enter');
  expect(select).toHaveBeenCalledTimes(1);
  expect(select).toHaveBeenCalledWith(expected);
});

test('측정 전에 이동한 선택도 유지하고 닫은 뒤 다시 열면 초기 위치를 사용한다', () => {
  key('Enter');
  key('End');
  frame();
  frame();
  expect(active()).toBe('삭제');
  key('Escape');
  frame();
  expect(active()).toBe('더보기');
  key('Enter');
  frame();
  frame();
  expect(active()).toBe('정보');
});

test.each([
  ['Enter', '정보'],
  [' ', '정보'],
  ['ArrowDown', '정보'],
  ['ArrowUp', '삭제'],
])('%s로 연 기본 위치와 순환 및 Tab 복귀를 유지한다', (open, expected) => {
  key(open);
  frame();
  frame();
  expect(active()).toBe(expected);
  expect(control('더보기').inert).toBe(true);
  key('End');
  key('ArrowDown');
  expect(active()).toBe('정보');
  key('ArrowUp');
  expect(active()).toBe('삭제');
  const reverse = open === 'ArrowUp';
  key('Tab', reverse);
  frame();
  expect(control('더보기').inert).toBeFalsy();
  expect(document.activeElement?.id).toBe(reverse ? 'previous' : 'next');
  expect(select).not.toHaveBeenCalled();
});
