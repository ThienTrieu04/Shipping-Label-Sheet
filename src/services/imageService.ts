import {LabelImageItem, SupportedMimeType} from '../types/image';
import {generateUniqueId, validateImageFile} from '../utils/validation';

const THUMBNAIL_MAX_DIMENSION = 1200;

function decodeImageDimensions(
  objectUrl: string,
): Promise<{width: number; height: number; element: HTMLImageElement}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
        reject(new Error('Kích thước ảnh không hợp lệ.'));
        return;
      }
      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight,
        element: img,
      });
    };
    img.onerror = () => {
      reject(new Error('Không thể giải mã dữ liệu ảnh.'));
    };
    img.src = objectUrl;
  });
}

function createScaledPreviewUrl(
  img: HTMLImageElement,
  width: number,
  height: number,
): Promise<string | null> {
  return new Promise((resolve) => {
    const scale = Math.min(
      1,
      THUMBNAIL_MAX_DIMENSION / Math.max(width, height),
    );
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(null);
      return;
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          resolve(null);
          return;
        }
        resolve(URL.createObjectURL(blob));
      },
      'image/png',
    );
  });
}

/**
 * Ensures the File keeps a meaningful name and supported MIME type.
 */
function normalizeFile(file: File, mimeType: SupportedMimeType): File {
  if (file.name && file.type === mimeType) {
    return file;
  }
  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  const fallbackName = file.name || `clipboard-${Date.now()}.${ext}`;
  return new File([file], fallbackName, {
    type: mimeType,
    lastModified: file.lastModified || Date.now(),
  });
}

/**
 * Reads and validates an image File completely inside the browser,
 * generating a lightweight preview URL while keeping the original File untouched for PDF export.
 */
export async function processImageFile(rawFile: File): Promise<LabelImageItem> {
  const validation = validateImageFile(rawFile);
  if (!validation.valid) {
    throw new Error(validation.reason);
  }

  const file = normalizeFile(rawFile, validation.mimeType);
  const rawObjectUrl = URL.createObjectURL(file);

  try {
    const {width, height, element} = await decodeImageDimensions(rawObjectUrl);

    let previewUrl = rawObjectUrl;
    if (Math.max(width, height) > THUMBNAIL_MAX_DIMENSION) {
      const scaledUrl = await createScaledPreviewUrl(element, width, height);
      if (scaledUrl) {
        URL.revokeObjectURL(rawObjectUrl);
        previewUrl = scaledUrl;
      }
    }

    return {
      id: generateUniqueId(),
      file,
      name: file.name,
      mimeType: validation.mimeType,
      fileSize: file.size,
      width,
      height,
      previewUrl,
      addedAt: Date.now(),
    };
  } catch {
    URL.revokeObjectURL(rawObjectUrl);
    throw new Error(
      `File ảnh "${file.name}" bị lỗi hoặc không thể đọc được.`,
    );
  }
}

/**
 * Parse EXIF Orientation tag (1..8) from a JPEG ArrayBuffer.
 * Returns 1 when orientation tag is absent or normal.
 */
export function readJpegExifOrientation(buffer: ArrayBuffer): number {
  const view = new DataView(buffer);
  if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) {
    return 1;
  }

  let offset = 2;
  const length = view.byteLength;

  while (offset + 4 <= length) {
    const marker = view.getUint16(offset, false);
    offset += 2;

    if (marker === 0xffe1) {
      // APP1
      const segmentLength = view.getUint16(offset, false);
      if (offset + segmentLength > length || segmentLength < 10) {
        return 1;
      }
      // Check "Exif\0\0"
      if (view.getUint32(offset + 2, false) !== 0x45786966) {
        offset += segmentLength;
        continue;
      }

      const tiffStart = offset + 8;
      if (tiffStart + 8 > length) return 1;

      const byteOrder = view.getUint16(tiffStart, false);
      const littleEndian = byteOrder === 0x4949;
      if (!littleEndian && byteOrder !== 0x4d4d) return 1;

      const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian);
      const ifdStart = tiffStart + firstIfdOffset;
      if (ifdStart + 2 > length) return 1;

      const entries = view.getUint16(ifdStart, littleEndian);
      for (let i = 0; i < entries; i++) {
        const entryOffset = ifdStart + 2 + i * 12;
        if (entryOffset + 12 > length) break;
        const tag = view.getUint16(entryOffset, littleEndian);
        if (tag === 0x0112) {
          return view.getUint16(entryOffset + 8, littleEndian);
        }
      }
      return 1;
    }

    if ((marker & 0xff00) !== 0xff00) break;
    if (marker === 0xffda || marker === 0xffd9) break;
    if (offset + 2 > length) break;

    const size = view.getUint16(offset, false);
    if (size < 2) break;
    offset += size;
  }

  return 1;
}

/**
 * Converts an image File to lossless full-resolution PNG bytes in-browser.
 * Used for WEBP images (which PDF spec does not embed natively) or rotated EXIF JPEGs.
 */
export async function convertImageFileToLosslessPngBytes(
  file: File,
): Promise<Uint8Array> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const {width, height, element} = await decodeImageDimensions(objectUrl);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Trình duyệt không đủ bộ nhớ để xử lý ảnh.');
    }

    ctx.drawImage(element, 0, 0, width, height);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error(`Không thể chuyển đổi ảnh "${file.name}" sang PNG.`));
          return;
        }
        resolve(blob);
      }, 'image/png');
    });

    const buffer = await pngBlob.arrayBuffer();
    return new Uint8Array(buffer);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
