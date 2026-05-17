/**
 * Storage abstraction: Google Drive (via service account) sebagai default.
 * Mengembalikan { fileUrl, mediaUrl, driveFileId } yang bisa dikonsumsi UI & WhatsApp media.
 */
import { google } from 'googleapis';
import { Readable } from 'node:stream';
import { logger } from './logger';

const FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID ?? '';
const SA_EMAIL = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? '';
const SA_KEY = (process.env.GOOGLE_PRIVATE_KEY ?? '').replace(/\\n/g, '\n');

export const storageAvailable = (): boolean =>
  Boolean(FOLDER_ID && SA_EMAIL && SA_KEY);

function driveClient() {
  const jwt = new google.auth.JWT({
    email: SA_EMAIL,
    key: SA_KEY,
    scopes: ['https://www.googleapis.com/auth/drive'],
  });
  return google.drive({ version: 'v3', auth: jwt });
}

export type UploadResult = {
  ok: boolean;
  fileUrl: string;
  mediaUrl: string;
  driveFileId?: string;
  error?: string;
};

export async function uploadPhotoBuffer(
  filename: string,
  buffer: Buffer,
  mimeType = 'image/jpeg',
): Promise<UploadResult> {
  if (!storageAvailable()) {
    return {
      ok: false,
      fileUrl: '',
      mediaUrl: '',
      error: 'STORAGE_NOT_CONFIGURED',
    };
  }
  try {
    const drive = driveClient();
    const created = await drive.files.create({
      requestBody: { name: filename, parents: [FOLDER_ID], mimeType },
      media: { mimeType, body: Readable.from(buffer) },
      fields: 'id, name',
    });
    const id = created.data.id!;
    // make public-readable
    await drive.permissions.create({
      fileId: id,
      requestBody: { type: 'anyone', role: 'reader' },
    });
    const fileUrl = `https://drive.google.com/file/d/${id}/view`;
    const mediaUrl = `https://drive.google.com/uc?export=view&id=${id}`;
    return { ok: true, fileUrl, mediaUrl, driveFileId: id };
  } catch (e) {
    logger.error('drive.upload failed', { err: String(e) });
    return {
      ok: false,
      fileUrl: '',
      mediaUrl: '',
      error: String(e).slice(0, 500),
    };
  }
}

/** Soft-delete: tandai isActive=false di DB, file fisik tidak dihapus permanen. */
export async function softDeleteDriveFile(_driveFileId: string | null | undefined): Promise<void> {
  // intentional no-op untuk memenuhi requirement "file lama jangan dihapus permanen".
  return;
}
