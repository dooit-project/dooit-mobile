import { toByteArray } from 'base64-js';

import type { TaskPhoto } from '@/types/task';
import { ApiClientError } from './api-error';

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
export const photoNoteLimit =
  '사진 메모는 255자까지 담을 수 있어요. 글을 줄이거나 사진을 빼 주세요.';

export function photoNoteError(note: string) {
  if (note.length > 255) return photoNoteLimit;
  return /[\uD800-\uDFFF]/u.test(note) ? '메모에서 깨진 문자를 지워 주세요.' : null;
}

export function photoErrorMessage(error: unknown, reading = false) {
  const status = error instanceof ApiClientError ? error.status : undefined;
  switch (status) {
    case 400:
      return '사진이나 메모를 확인해 주세요.';
    case 401:
    case 403:
      return '사진을 사용하려면 등록 계정으로 다시 로그인해 주세요.';
    case 404:
      return '사진 기록을 찾을 수 없어요. 기록함을 확인해 주세요.';
    case 409:
      return '이미 처리된 요청이에요. 기록함을 확인한 뒤 새로 담아 주세요.';
    case 413:
      return '사진을 4MB, 한 변 4096px, 600만 화소 이하로 줄여 주세요.';
    case 415:
      return 'PNG 또는 JPEG 이미지 한 장을 선택해 주세요.';
    case 503:
      return '잠시 후 다시 시도해 주세요.';
    default:
      return reading
        ? '사진을 불러오지 못했어요.'
        : '저장 여부를 확인하지 못했어요. 그대로 다시 시도해 주세요.';
  }
}

export function invalidPhoto(status: 400 | 413 | 415 = 400): never {
  throw new ApiClientError('사진을 확인해 주세요.', {
    kind: 'http',
    status,
    code: status === 413 ? 20005 : status === 415 ? 20006 : 10001,
  });
}

function dimensions(width: number, height: number) {
  if (!width || !height) invalidPhoto();
  if (width > 4096 || height > 4096 || width * height > 6_000_000) invalidPhoto(413);
  return { width, height };
}

// Check the bytes we actually send or display. The server remains the authoritative decoder.
export function inspectPhoto(bytes: Uint8Array) {
  if (bytes.length > MAX_PHOTO_BYTES) invalidPhoto(413);
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length;
  if (end >= 33 && data.getUint32(0) === 0x89504e47 && data.getUint32(4) === 0x0d0a1a0a) {
    if (data.getUint32(8) !== 13 || data.getUint32(12) !== 0x49484452) invalidPhoto();
    const size = dimensions(data.getUint32(16), data.getUint32(20));
    let pixels = false;
    for (let offset = 33; offset + 12 <= end; ) {
      const length = data.getUint32(offset);
      const name = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
      offset += length + 12;
      if (name === 'acTL' || name === 'fcTL' || name === 'fdAT') invalidPhoto(415);
      if (name === 'IDAT' && length) pixels = true;
      if (name === 'IEND') {
        if (!pixels || length || offset !== end) invalidPhoto();
        return { mediaType: 'image/png' as const, ...size };
      }
    }
    invalidPhoto();
  }
  if (bytes[0] !== 255 || bytes[1] !== 216) invalidPhoto(415);
  if (data.getUint16(end - 2) !== 0xffd9) invalidPhoto();
  let size;
  for (let offset = 2; offset + 4 < end; ) {
    if (bytes[offset++] !== 255) invalidPhoto();
    while (bytes[offset] === 255) offset++;
    const marker = bytes[offset++];
    if (offset + 2 > end) invalidPhoto();
    const length = data.getUint16(offset);
    if (length < 2 || offset + length >= end) invalidPhoto();
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      if (size || length < 8) invalidPhoto();
      size = dimensions(data.getUint16(offset + 5), data.getUint16(offset + 3));
    }
    if (marker === 0xda && size) return { mediaType: 'image/jpeg' as const, ...size };
    offset += length;
  }
  invalidPhoto();
}

export function decodePhoto(imageBase64: TaskPhoto['imageBase64']) {
  if (typeof imageBase64 !== 'string' || !imageBase64) invalidPhoto();
  if (imageBase64.length > 4 * Math.ceil(MAX_PHOTO_BYTES / 3)) invalidPhoto(413);
  if (imageBase64.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)) invalidPhoto();
  return inspectPhoto(toByteArray(imageBase64));
}
