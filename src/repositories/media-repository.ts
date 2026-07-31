import * as Crypto from 'expo-crypto';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { supabase } from '@/lib/supabase';

const MAX_SOURCE_BYTES = 10 * 1024 * 1024;
const MAX_EDGE = 2048;

async function pickAndUploadPhoto(userId: string, bucket: 'letter-media' | 'bucket-media') {
  if (!supabase) throw new Error('Photo upload needs a configured Lalab server.');
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: false,
    quality: 1,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  if (asset.fileSize && asset.fileSize > MAX_SOURCE_BYTES) {
    throw new Error('Choose a photo smaller than 10 MB.');
  }
  const mime = asset.mimeType?.toLowerCase();
  if (mime && !['image/jpeg', 'image/png', 'image/heic', 'image/heif'].includes(mime)) {
    throw new Error('Lalab supports JPEG, PNG, HEIC, and HEIF photos.');
  }
  const longEdge = Math.max(asset.width, asset.height);
  const resize =
    longEdge > MAX_EDGE
      ? asset.width >= asset.height
        ? { width: MAX_EDGE }
        : { height: MAX_EDGE }
      : {};
  const processed = await manipulateAsync(asset.uri, [{ resize }], {
    compress: 0.82,
    format: SaveFormat.JPEG,
  });
  const blob = await fetch(processed.uri).then((response) => response.blob());
  const path = `${userId}/${Crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(bucket).upload(path, blob, {
    contentType: 'image/jpeg',
    upsert: false,
  });
  if (error) throw error;
  return { path };
}

export function pickAndUploadLetterPhoto(userId: string) {
  return pickAndUploadPhoto(userId, 'letter-media');
}

export function pickAndUploadBucketPhoto(userId: string) {
  return pickAndUploadPhoto(userId, 'bucket-media');
}

export async function getLetterPhotoUrl(path: string) {
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from('letter-media').createSignedUrl(path, 60);
  if (error) throw error;
  return data.signedUrl;
}

export async function getBucketPhotoUrl(path: string) {
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from('bucket-media').createSignedUrl(path, 60);
  if (error) throw error;
  return data.signedUrl;
}
