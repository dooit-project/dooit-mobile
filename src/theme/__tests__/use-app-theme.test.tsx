import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { Appearance, Platform } from 'react-native';
import { useState } from 'react';

it('keeps independent Web consumers synchronized across rerenders and both media changes without resetting edits', () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  let scheme: 'light' | 'dark' = 'light';
  const listeners = new Set<Parameters<typeof Appearance.addChangeListener>[0]>();
  jest.spyOn(Appearance, 'getColorScheme').mockImplementation(() => scheme);
  jest.spyOn(Appearance, 'addChangeListener').mockImplementation((listener) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  });
  const { useAppTheme } = jest.requireActual<typeof import('../use-app-theme')>('../use-app-theme');
  function Row() {
    const [draft, setDraft] = useState('');
    const theme = useAppTheme();
    return (
      <button onClick={() => setDraft(draft + '초안')} style={{ color: theme.colors.text }}>
        {draft}
      </button>
    );
  }
  function Shell() {
    const theme = useAppTheme();
    return (
      <div style={{ backgroundColor: theme.colors.surfaceMuted }}>
        <Row />
        <Row />
      </div>
    );
  }
  let screen!: ReactTestRenderer;
  act(() => {
    screen = create(<Shell />);
  });
  const controls = () => screen.root.findAllByType('button');
  act(() => controls()[0].props.onClick());
  // A viewport change can coalesce the media event while one row is editing.
  for (const next of ['dark', 'light'] as const) {
    scheme = next;
    act(() => controls()[next === 'dark' ? 1 : 0].props.onClick());
    const expected = next === 'dark' ? '#F2EFE7' : '#0F172A';
    expect(controls().map((node) => node.props.style.color)).toEqual([expected, expected]);
  }
  for (const next of ['dark', 'light'] as const) {
    expect(listeners.size).toBe(1);
    act(() => {
      scheme = next;
      for (const listener of [...listeners]) listener({ colorScheme: scheme });
    });
    const expected = next === 'dark' ? '#F2EFE7' : '#0F172A';
    expect(controls().map((node) => node.props.style.color)).toEqual([expected, expected]);
    expect(controls()[0].children).toEqual(['초안초안']);
  }
  act(() => screen.unmount());
  expect(listeners.size).toBe(0);
  jest.restoreAllMocks();
});
