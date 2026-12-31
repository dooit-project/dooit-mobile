/** @jest-environment jsdom */
import React, { act } from 'react';
import { DetailSheet } from '../detail-sheet';

jest.mock('react-native', () => jest.requireActual('react-native-web'));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 }),
}));
jest.mock('@/theme', () => ({
  sizes: {},
  spacing: {},
  useMobileLayout: () => ({ screenPadding: 16 }),
  useAppTheme: () => ({ colors: {} }),
}));
const { createRoot } = jest.requireActual('react-dom/client');
const frames = new Map<number, FrameRequestCallback>();
function frame() {
  const callbacks = [...frames.values()];
  frames.clear();
  act(() => callbacks.forEach((callback) => callback(0)));
}
function key(name: string, shiftKey = false) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: name, shiftKey, cancelable: true }));
}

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
  jest.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue({ length: 1 } as DOMRectList);
});
afterEach(() => {
  frames.clear();
  jest.restoreAllMocks();
  document.body.replaceChildren();
});

function mount() {
  const opener = document.body.appendChild(document.createElement('button'));
  const other = document.body.appendChild(document.createElement('button'));
  const root = createRoot(document.body.appendChild(document.createElement('div')));
  const onClose = jest.fn();
  const render = (modalActive = false) =>
    act(() => {
      root.render(
        <DetailSheet
          label="시트"
          onClose={onClose}
          header={<button id="first" />}
          modalActive={modalActive}
        >
          <input id="last" />
        </DetailSheet>,
      );
    });
  opener.focus();
  render();
  return {
    opener,
    other,
    render,
    onClose,
    dialog: document.querySelector('[role="dialog"]')!,
    first: document.getElementById('first')!,
    last: document.getElementById('last')!,
    close: () => act(() => root.unmount()),
  };
}

test('첫 프레임 전에 Shift+Tab으로 고른 입력란을 유지하고 시트 안에서 순환한다', () => {
  const sheet = mount();
  try {
    key('Tab', true);
    expect(document.activeElement).toBe(sheet.last);
    frame();
    expect(document.activeElement).toBe(sheet.last);
    key('Tab');
    expect(document.activeElement).toBe(sheet.first);
    key('Tab', true);
    expect(document.activeElement).toBe(sheet.last);
    key('Escape');
    expect(sheet.onClose).toHaveBeenCalledTimes(1);
  } finally {
    sheet.close();
  }
});

test('시트가 열린 직후 본문에서 Tab을 누르면 첫 버튼에 머문다', () => {
  const sheet = mount();
  try {
    sheet.opener.blur();
    key('Tab');
    expect(document.activeElement).toBe(sheet.first);
    frame();
    expect(document.activeElement).toBe(sheet.first);
  } finally {
    sheet.close();
  }
});

test('시트 진입과 지연 복귀는 직접 이동한 초점을 빼앗지 않는다', () => {
  const sheet = mount();
  sheet.first.focus();
  frame();
  const first = document.activeElement;
  sheet.opener.remove();
  sheet.close();
  frame();
  sheet.other.focus();
  document.body.appendChild(sheet.opener);
  frame();
  expect(document.activeElement).toBe(sheet.other);
  expect(first).toBe(sheet.first);
});

test('사용자 이동이 없으면 읽기 시작점과 뒤늦게 나타난 원래 버튼으로 복귀한다', () => {
  const sheet = mount();
  frame();
  expect(document.activeElement).toBe(sheet.dialog);
  sheet.render(true);
  sheet.other.focus();
  key('Tab', true);
  key('Escape');
  expect(sheet.onClose).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(sheet.other);
  sheet.render(false);
  sheet.last.focus();
  sheet.opener.remove();
  sheet.close();
  frame();
  document.body.appendChild(sheet.opener);
  frame();
  expect(document.activeElement).toBe(sheet.opener);
});

test('닫은 시트의 복귀 재시도가 새 시트로 넘어가지 않는다', () => {
  const old = mount();
  frame();
  old.opener.remove();
  old.close();
  frame();
  const next = mount();
  next.opener.blur();
  const restore = jest.spyOn(old.opener, 'focus');
  document.body.appendChild(old.opener);
  frame();
  expect(restore).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(next.dialog);
  next.close();
  frame();
  expect(document.activeElement).toBe(next.opener);
});
