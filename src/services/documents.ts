// Documents/Media service for avatars, covers, and user documents.
// Validates file size/type, uploads to Supabase Storage, returns public URL.

import { supabase } from '@/integrations/supabase/client';

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8MB
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DOC_TYPES = [
  ...IMAGE_TYPES,
  'application/pdf',
  'image/heic',
  'image/heif',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

type UploadKind = 'avatar' | 'cover' | 'document';

function validateFile(file: File, kind: UploadKind) {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`File too large (max ${(MAX_FILE_BYTES / 1024 / 1024).toFixed(0)}MB).`);
  }
  const allowed = kind === 'document' ? DOC_TYPES : IMAGE_TYPES;
  if (!allowed.includes(file.type)) {
    throw new Error(`Unsupported file type. Allowed: ${allowed.join(', ')}`);
  }
}

function pathFor(userId: string, kind: UploadKind, fileName: string) {
  const ext = fileName.split('.').pop() || 'bin';
  const ts = Date.now();
  if (kind === 'avatar') return `${userId}/avatars/${ts}.${ext}`;
  if (kind === 'cover') return `${userId}/covers/${ts}.${ext}`;
  return `${userId}/docs/${ts}-${fileName}`;
}

async function uploadToBucket(bucket: string, filePath: string, file: File) {
  const { error: upErr } = await supabase.storage.from(bucket).upload(filePath, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (upErr) throw upErr;

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  const publicUrl = data?.publicUrl;
  if (!publicUrl) throw new Error('Failed to resolve public URL after upload.');
  return publicUrl;
}

export async function uploadAvatar(file: File, userId: string) {
  validateFile(file, 'avatar');
  const filePath = pathFor(userId, 'avatar', file.name);
  return uploadToBucket('user-media', filePath, file);
}

export async function uploadCover(file: File, userId: string) {
  validateFile(file, 'cover');
  const filePath = pathFor(userId, 'cover', file.name);
  return uploadToBucket('user-media', filePath, file);
}

export async function uploadDocument(file: File, userId: string) {
  validateFile(file, 'document');
  const filePath = pathFor(userId, 'document', file.name);
  return uploadToBucket('user-media', filePath, file);
}