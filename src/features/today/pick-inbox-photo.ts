import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { assertPhotoOwner, type AuthSession } from '@/services/api/auth-session';
import {
  decodePhoto,
  inspectPhoto,
  invalidPhoto,
  MAX_PHOTO_BYTES,
} from '@/services/api/task-photo';

function releaseTemporaryImage(uri: string) {
  if (Platform.OS === 'web') {
    if (uri.startsWith('blob:')) URL.revokeObjectURL(uri);
    return;
  }
  // Never delete a library asset or an arbitrary path supplied by the picker.
  const cache = Paths.cache.uri.replace(/\/$/, '') + '/';
  if (
    uri.startsWith(cache) &&
    /^(ImagePicker|ImageManipulator)\/[\w-]+\.[\w]+$/.test(uri.slice(cache.length))
  ) {
    const file = new File(uri);
    if (file.exists) file.delete();
  }
}

export async function discardPendingPhoto() {
  if (Platform.OS !== 'android') return;
  // Activity recreation loses the selection's session. Never attach these results to a new sheet.
  const result = await ImagePicker.getPendingResultAsync();
  if (result && 'assets' in result)
    result.assets?.forEach((asset) => releaseTemporaryImage(asset.uri));
}

export async function pickInboxPhoto(session: AuthSession) {
  assertPhotoOwner(session);
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    allowsMultipleSelection: false,
    quality: 1,
    exif: false,
  });
  if (result.canceled) return null;
  try {
    assertPhotoOwner(session);
    const asset = result.assets[0];
    if (result.assets.length !== 1 || !asset || asset.type === 'video') invalidPhoto(415);
    if (asset.mimeType && !['image/png', 'image/jpeg'].includes(asset.mimeType)) invalidPhoto(415);
    if (Platform.OS === 'web' ? !asset.uri.startsWith('blob:') : !asset.uri.startsWith('file:'))
      invalidPhoto();
    const file = Platform.OS === 'web' ? asset.file : new File(asset.uri);
    if (!file) invalidPhoto();
    if (file.size > MAX_PHOTO_BYTES) invalidPhoto(413);
    const original = inspectPhoto(new Uint8Array(await file.arrayBuffer()));
    assertPhotoOwner(session);
    // Render once so EXIF rotation becomes pixels and metadata isn't included in the upload.
    const context = ImageManipulator.manipulate(asset.uri);
    try {
      const image = await context.renderAsync();
      try {
        assertPhotoOwner(session);
        const encoded = await image.saveAsync({
          format: original.mediaType === 'image/png' ? SaveFormat.PNG : SaveFormat.JPEG,
          compress: 0.94,
          base64: true,
        });
        try {
          assertPhotoOwner(session);
          if (!encoded.base64) invalidPhoto();
          const checked = decodePhoto(encoded.base64);
          if (
            checked.mediaType !== original.mediaType ||
            checked.width !== encoded.width ||
            checked.height !== encoded.height
          )
            invalidPhoto();
          return { ...checked, imageBase64: encoded.base64 };
        } finally {
          releaseTemporaryImage(encoded.uri);
        }
      } finally {
        if (Platform.OS === 'web' && 'uri' in image && typeof image.uri === 'string')
          releaseTemporaryImage(image.uri);
        image.release();
      }
    } finally {
      context.release();
    }
  } finally {
    result.assets.forEach((asset) => releaseTemporaryImage(asset.uri));
  }
}
