import {arrayMove} from '@dnd-kit/sortable';
import {useCallback, useEffect, useRef, useState} from 'react';
import {processImageFile} from '../services/imageService';
import {LabelImageItem, ToastType} from '../types/image';

interface UseImageFilesOptions {
  onNotify: (type: ToastType, message: string) => void;
  onListMutated?: () => void;
}

export function useImageFiles({onNotify, onListMutated}: UseImageFilesOptions) {
  const [images, setImages] = useState<LabelImageItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const imagesRef = useRef<LabelImageItem[]>([]);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  // Revoke all ObjectURLs when the app unmounts
  useEffect(() => {
    return () => {
      for (const item of imagesRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const addFiles = useCallback(
    async (fileList: FileList | File[], sourceLabel?: 'clipboard' | 'upload') => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      setIsProcessing(true);
      const addedItems: LabelImageItem[] = [];
      const errors: string[] = [];

      try {
        // Process in batches of 6 to avoid memory spikes with large batches
        const BATCH_SIZE = 6;
        for (let i = 0; i < files.length; i += BATCH_SIZE) {
          const batch = files.slice(i, i + BATCH_SIZE);
          const results = await Promise.allSettled(
            batch.map((file) => processImageFile(file)),
          );

          for (const result of results) {
            if (result.status === 'fulfilled') {
              addedItems.push(result.value);
            } else {
              const reason =
                result.reason instanceof Error
                  ? result.reason.message
                  : 'Không thể đọc file ảnh.';
              errors.push(reason);
            }
          }
        }

        if (addedItems.length > 0) {
          setImages((prev) => [...prev, ...addedItems]);
          onListMutated?.();

          if (errors.length === 0) {
            const actionText =
              sourceLabel === 'clipboard' ? 'Đã dán' : 'Đã thêm';
            onNotify(
              'success',
              `${actionText} ${addedItems.length} ảnh đơn hàng.`,
            );
          } else {
            onNotify(
              'warning',
              `Đã thêm ${addedItems.length} ảnh. Có ${errors.length} file lỗi không thể thêm: ${errors[0]}`,
            );
          }
        } else if (errors.length > 0) {
          onNotify('error', errors[0]);
        }
      } finally {
        setIsProcessing(false);
      }
    },
    [onListMutated, onNotify],
  );

  const reorderImages = useCallback(
    (activeId: string, overId: string) => {
      if (activeId === overId) return;
      setImages((prev) => {
        const oldIndex = prev.findIndex((item) => item.id === activeId);
        const newIndex = prev.findIndex((item) => item.id === overId);
        if (oldIndex === -1 || newIndex === -1) return prev;
        return arrayMove(prev, oldIndex, newIndex);
      });
      onListMutated?.();
    },
    [onListMutated],
  );

  const removeImage = useCallback(
    (id: string) => {
      setImages((prev) => {
        const target = prev.find((item) => item.id === id);
        if (target) {
          URL.revokeObjectURL(target.previewUrl);
        }
        return prev.filter((item) => item.id !== id);
      });
      onListMutated?.();
    },
    [onListMutated],
  );

  const clearAllImages = useCallback(() => {
    setImages((prev) => {
      for (const item of prev) {
        URL.revokeObjectURL(item.previewUrl);
      }
      return [];
    });
    onListMutated?.();
  }, [onListMutated]);

  return {
    images,
    isProcessing,
    addFiles,
    reorderImages,
    removeImage,
    clearAllImages,
  };
}
