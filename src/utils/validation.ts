import {SupportedMimeType} from '../types/image';

export const MAX_SINGLE_IMAGE_BYTES = 30 * 1024 * 1024; // 30 MB
export const ALLOWED_MIME_TYPES: readonly SupportedMimeType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

const EXTENSION_MIME_MAP: Record<string, SupportedMimeType> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export type FileValidationResult =
  | {valid: true; mimeType: SupportedMimeType}
  | {valid: false; reason: string};

export function resolveSupportedMimeType(file: File): SupportedMimeType | null {
  const normalizedType = file.type.toLowerCase().trim();
  if (normalizedType === 'image/jpg') {
    return 'image/jpeg';
  }
  if ((ALLOWED_MIME_TYPES as readonly string[]).includes(normalizedType)) {
    return normalizedType as SupportedMimeType;
  }

  const ext = file.name.split('.').pop()?.toLowerCase().trim();
  if (ext && ext in EXTENSION_MIME_MAP) {
    return EXTENSION_MIME_MAP[ext];
  }

  return null;
}

export function validateImageFile(file: File): FileValidationResult {
  const labelName = file.name || 'Ảnh từ clipboard';

  if (file.size === 0) {
    return {
      valid: false,
      reason: `File "${labelName}" bị rỗng (0 byte) hoặc bị lỗi.`,
    };
  }

  const mimeType = resolveSupportedMimeType(file);
  if (!mimeType) {
    return {
      valid: false,
      reason: `File "${labelName}" không đúng định dạng ảnh hỗ trợ (JPG, JPEG, PNG, WEBP).`,
    };
  }

  if (file.size > MAX_SINGLE_IMAGE_BYTES) {
    return {
      valid: false,
      reason: `File "${labelName}" (${formatFileSize(file.size)}) vượt quá giới hạn 30 MB mỗi ảnh.`,
    };
  }

  return {valid: true, mimeType};
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${Math.round(kb)} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export function buildDefaultPdfFilename(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `shipping-labels-${year}-${month}-${day}.pdf`;
}

export function generateUniqueId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `lbl-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
