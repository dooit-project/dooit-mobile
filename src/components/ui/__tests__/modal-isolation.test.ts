import { acquireInertElements } from '../modal-isolation';

const element = (inert = false) => ({ inert }) as HTMLElement;

test.each(['parent-first', 'child-first'])(
  'nested discard releases shared background in %s cleanup order',
  (order) => {
    const root = element();
    const sheet = element();
    const parent = acquireInertElements([root]);
    const child = acquireInertElements([root, sheet]);
    expect(root.inert).toBe(true);
    if (order === 'parent-first') {
      parent();
      expect(root.inert).toBe(true);
      child();
    } else {
      child();
      expect(root.inert).toBe(true);
      expect(sheet.inert).toBe(false);
      parent();
    }
    expect(root.inert).toBe(false);
    expect(sheet.inert).toBe(false);
  },
);

test('continue editing, reopen and repeated cleanup preserve the remaining owner', () => {
  const root = element();
  const parent = acquireInertElements([root]);
  for (let i = 0; i < 3; i++) {
    const child = acquireInertElements([root, root]);
    child();
    child();
    expect(root.inert).toBe(true);
  }
  parent();
  expect(root.inert).toBe(false);
});

test('preexisting inert is preserved and unrelated scopes stay isolated', () => {
  const disabled = element(true);
  const other = element();
  const a = acquireInertElements([disabled]);
  const b = acquireInertElements([other]);
  a();
  expect(disabled.inert).toBe(true);
  expect(other.inert).toBe(true);
  b();
  expect(other.inert).toBe(false);
});
