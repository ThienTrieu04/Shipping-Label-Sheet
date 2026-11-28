import {useCallback, useEffect} from 'react';
import {ToastType} from '../types/image';

interface UseClipboardImagesOptions {
  onFilesPasted: (files: File[]) => void;
  onNotify: (type: ToastType, message: string) => void;
}

function buildClipboardFilename(mimeType: string, index: number): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const ext =
    mimeType === 'image/jpeg'
      ? 'jpg'
      : mimeType === 'image/webp'
        ? 'webp'
        : 'png';
  const suffix = index > 0 ? `-${index + 1}` : '';
  return `dan-anh-${hh}${mm}${ss}${suffix}.${ext}`;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
    return true;
  }
  return target.isContentEditable;
}

export function useClipboardImages({
  onFilesPasted,
  onNotify,
}: UseClipboardImagesOptions) {
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const clipboardData = event.clipboardData;
      if (!clipboardData) {
        if (!isEditableElement(event.target)) {
          onNotify('warning', 'Clipboard hiện không chứa dữ liệu ảnh.');
        }
        return;
      }

      const imageFiles: File[] = [];

      // Collect image items from DataTransferItemList (Snipping Tool, Zalo, browser copy)
      if (clipboardData.items && clipboardData.items.length > 0) {
        for (let i = 0; i < clipboardData.items.length; i++) {
          const item = clipboardData.items[i];
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            const rawFile = item.getAsFile();
            if (rawFile) {
              const namedFile = rawFile.name
                ? rawFile
                : new File(
                    [rawFile],
                    buildClipboardFilename(rawFile.type, imageFiles.length),
                    {type: rawFile.type || 'image/png', lastModified: Date.now()},
                  );
              imageFiles.push(namedFile);
            }
          }
        }
      }

      // Fallback to clipboardData.files if items yielded nothing
      if (imageFiles.length === 0 && clipboardData.files.length > 0) {
        for (let i = 0; i < clipboardData.files.length; i++) {
          const file = clipboardData.files[i];
          if (
            file.type.startsWith('image/') ||
            /\.(png|jpe?g|webp)$/i.test(file.name)
          ) {
            imageFiles.push(file);
          }
        }
      }

      if (imageFiles.length > 0) {
        event.preventDefault();
        onFilesPasted(imageFiles);
        return;
      }

      // Only warn when user isn't pasting text inside an input field
      if (!isEditableElement(event.target)) {
        onNotify('warning', 'Clipboard hiện không chứa dữ liệu ảnh.');
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, [onFilesPasted, onNotify]);

  const pasteFromClipboardButton = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.clipboard ||
      typeof navigator.clipboard.read !== 'function'
    ) {
      onNotify(
        'info',
        'Trình duyệt không hỗ trợ đọc nút Dán ảnh trực tiếp. Hãy nhấn Ctrl + V để dán ảnh.',
      );
      return;
    }

    try {
      const clipboardItems = await navigator.clipboard.read();
      const imageFiles: File[] = [];

      for (const item of clipboardItems) {
        const supportedType = item.types.find((type) =>
          ['image/png', 'image/jpeg', 'image/webp'].includes(type),
        );
        const fallbackImageType =
          supportedType || item.types.find((type) => type.startsWith('image/'));

        if (fallbackImageType) {
          const blob = await item.getType(fallbackImageType);
          const file = new File(
            [blob],
            buildClipboardFilename(fallbackImageType, imageFiles.length),
            {type: fallbackImageType, lastModified: Date.now()},
          );
          imageFiles.push(file);
        }
      }

      if (imageFiles.length === 0) {
        onNotify('warning', 'Clipboard hiện không chứa dữ liệu ảnh.');
        return;
      }

      onFilesPasted(imageFiles);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        onNotify(
          'warning',
          'Chưa có quyền truy cập Clipboard. Bạn có thể nhấn Ctrl + V bất kỳ lúc nào để dán ảnh.',
        );
        return;
      }
      onNotify('warning', 'Clipboard hiện không chứa dữ liệu ảnh.');
    }
  }, [onFilesPasted, onNotify]);

  return {pasteFromClipboardButton};
}
