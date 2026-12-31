import { Platform } from 'react-native';
import { toByteArray } from 'base64-js';
import { getSession, saveSession } from '@/services/api/auth-session';
import type { TokenResponse } from '@/types';
import { discardPendingPhoto, pickInboxPhoto } from '../pick-inbox-photo';

const mockPick = jest.fn();
const mockPending = jest.fn();
const mockDelete = jest.fn();
const mockRead = jest.fn();
const mockRender = jest.fn();
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: (opts: unknown) => mockPick(opts),
  getPendingResultAsync: () => mockPending(),
}));
jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: () => ({ renderAsync: mockRender, release: jest.fn() }) },
  SaveFormat: { PNG: 'png', JPEG: 'jpg' },
}));
jest.mock('expo-file-system', () => ({
  Paths: { cache: { uri: 'file:///scratch/' } },
  File: class {
    private readonly path: string;
    constructor(uri: string) {
      this.path = uri;
    }
    exists = true;
    size = 69;
    delete() {
      mockDelete(this.path);
    }
    arrayBuffer() {
      return mockRead();
    }
  },
}));
const png =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGN42GQDAAPnAaCXHCC7AAAAAElFTkSuQmCC';
const asset = { uri: 'file:///scratch/ImagePicker/temp.png', mimeType: 'image/png' };
const generated = 'file:///scratch/ImageManipulator/reencoded.png';
const selected = { canceled: false, assets: [asset] };
const original = Platform.OS;
const login = async (id = 1) =>
  saveSession(getSession(), {
    accessToken: 'fake-' + id,
    expiresAt: '2099-01-01T00:00:00',
    user: { id, accountType: 'REGISTERED' },
  } as TokenResponse);
beforeEach(async () => {
  Platform.OS = 'android';
  jest.clearAllMocks();
  await login();
});
afterEach(() => {
  Platform.OS = original;
});

test('Android 복구 결과는 첨부하지 않고 앱 임시본만 폐기한다', async () => {
  mockPending.mockResolvedValueOnce({
    assets: [asset, { uri: 'file:///original.png' }, { uri: 'file:///scratch/other/keep.png' }],
  });
  await expect(discardPendingPhoto()).resolves.toBeUndefined();
  expect(mockDelete).toHaveBeenCalledTimes(1);
  expect(mockDelete.mock.calls[0][0] === asset.uri).toBe(true);
  expect(mockRead).not.toHaveBeenCalled();
  expect(mockRender).not.toHaveBeenCalled();
});
test('취소와 계정 전환 중 지연 반환은 복원·디코드·업로드하지 않는다', async () => {
  mockPick.mockResolvedValueOnce({ canceled: true }).mockImplementationOnce(async () => {
    await login(2);
    return selected;
  });
  await expect(pickInboxPhoto(getSession())).resolves.toBeNull();
  await expect(pickInboxPhoto(getSession())).rejects.toMatchObject({ kind: 'cancelled' });
  expect(mockPick).toHaveBeenCalledWith(
    expect.objectContaining({
      mediaTypes: ['images'],
      allowsMultipleSelection: false,
      exif: false,
    }),
  );
  expect(mockRead).not.toHaveBeenCalled();
  expect(mockDelete).toHaveBeenCalledTimes(1);
});
test('신뢰할 수 없는 형식·비정상 바이트는 중단하고 임시본을 지운다', async () => {
  mockPick
    .mockResolvedValueOnce({ assets: [{ ...asset, mimeType: 'image/gif' }] })
    .mockResolvedValueOnce(selected);
  mockRead.mockResolvedValueOnce(new Uint8Array([0, 1, 2]).buffer);
  for (let i = 0; i < 2; i++)
    await expect(pickInboxPhoto(getSession())).rejects.toMatchObject({ status: 415 });
  expect(mockDelete).toHaveBeenCalledTimes(2);
  expect(mockRender).not.toHaveBeenCalled();
});
test('재인코딩한 값만 반환하고 원본 복사본과 변환본 모두 해제한다', async () => {
  mockPick.mockResolvedValueOnce(selected);
  mockRead.mockResolvedValueOnce(toByteArray(png).buffer);
  const release = jest.fn();
  const saveAsync = jest
    .fn()
    .mockResolvedValue({ uri: generated, width: 1, height: 1, base64: png });
  mockRender.mockResolvedValueOnce({ release, saveAsync });
  const result = await pickInboxPhoto(getSession());
  expect(result?.imageBase64 === png).toBe(true);
  expect(result).not.toHaveProperty('uri');
  expect(release).toHaveBeenCalledTimes(1);
  expect(mockDelete).toHaveBeenCalledTimes(2);
});
