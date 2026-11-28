import {ClipboardPaste, ImagePlus, Upload} from 'lucide-react';
import React, {useRef, useState} from 'react';

interface UploadAreaProps {
  onFilesSelected: (files: FileList | File[]) => void;
  onPasteClick: () => void;
  isProcessing: boolean;
}

export const UploadArea: React.FC<UploadAreaProps> = ({
  onFilesSelected,
  onPasteClick,
  isProcessing,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const dragDepthRef = useRef(0);

  const handleOpenPicker = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      onFilesSelected(event.target.files);
      event.target.value = '';
    }
  };

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer.types.includes('Files')) {
      dragDepthRef.current += 1;
      setIsDraggingOver(true);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer.types.includes('Files')) {
      event.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDraggingOver(false);

    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      onFilesSelected(event.dataTransfer.files);
    }
  };

  return (
    <section
      aria-label="Khu vực tải ảnh đơn hàng"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`@container relative rounded-xl border-2 border-dashed px-5 py-6 transition-colors duration-150 ${
        isDraggingOver
          ? 'border-orange-500 bg-orange-50/70'
          : 'border-slate-300 bg-white hover:border-slate-400'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Chọn file ảnh nhãn vận chuyển"
      />

      <div className="flex flex-col items-center justify-between gap-4 @lg:flex-row">
        <div className="flex items-center gap-3.5 text-center @lg:text-left">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors ${
              isDraggingOver
                ? 'bg-orange-600 text-white'
                : 'bg-orange-50 text-orange-600'
            }`}
          >
            {isDraggingOver ? (
              <Upload className="h-6 w-6" />
            ) : (
              <ImagePlus className="h-6 w-6" />
            )}
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {isDraggingOver
                ? 'Thả ảnh vào đây để thêm'
                : 'Thêm ảnh đơn hàng'}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Dán ảnh bằng{' '}
              <kbd className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-medium text-slate-800">
                Ctrl + V
              </kbd>{' '}
              hoặc kéo thả ảnh vào đây
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Hỗ trợ JPG, JPEG, PNG, WEBP · Nhiều ảnh cùng lúc · Xử lý 100% trên
              máy
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleOpenPicker}
            disabled={isProcessing}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-orange-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Upload className="h-4 w-4" />
            <span>Chọn ảnh</span>
          </button>

          <button
            type="button"
            onClick={onPasteClick}
            disabled={isProcessing}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ClipboardPaste className="h-4 w-4 text-slate-500" />
            <span>Dán ảnh</span>
          </button>
        </div>
      </div>
    </section>
  );
};
