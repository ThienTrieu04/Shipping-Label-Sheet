import {GripVertical, Upload} from 'lucide-react';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {A4Preview} from './components/A4Preview';
import {ExportPanel} from './components/ExportPanel';
import {Header} from './components/Header';
import {ImageGrid} from './components/ImageGrid';
import {ToastBanner} from './components/ToastBanner';
import {UploadArea} from './components/UploadArea';
import {useClipboardImages} from './hooks/useClipboardImages';
import {useImageFiles} from './hooks/useImageFiles';
import {usePWAInstall} from './hooks/usePWAInstall';
import {generateLabelsPdf} from './services/pdfService';
import {
  GridLayoutConfig,
  PdfExportResult,
  ToastMessage,
  ToastType,
} from './types/image';
import {DEFAULT_LAYOUT_CONFIG} from './utils/layout';
import {generateUniqueId} from './utils/validation';

export default function App() {
  const [layoutConfig, setLayoutConfig] = useState<GridLayoutConfig>(
    DEFAULT_LAYOUT_CONFIG,
  );
  const [showCellNumbers, setShowCellNumbers] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [leftPanePct, setLeftPanePct] = useState(50);
  const [isResizingSplit, setIsResizingSplit] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<{
    completed: number;
    total: number;
  } | null>(null);
  const [pdfResult, setPdfResult] = useState<PdfExportResult | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isWindowDragging, setIsWindowDragging] = useState(false);
  const windowDragDepthRef = useRef(0);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const pdfResultRef = useRef<PdfExportResult | null>(null);

  useEffect(() => {
    pdfResultRef.current = pdfResult;
  }, [pdfResult]);

  useEffect(() => {
    return () => {
      if (pdfResultRef.current) {
        URL.revokeObjectURL(pdfResultRef.current.url);
      }
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((type: ToastType, message: string) => {
    const id = generateUniqueId();
    setToasts((prev) => [...prev.slice(-2), {id, type, message}]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const invalidatePdfResult = useCallback(() => {
    setPdfResult((prev) => {
      if (prev) {
        URL.revokeObjectURL(prev.url);
      }
      return null;
    });
  }, []);

  const {
    images,
    isProcessing,
    addFiles,
    reorderImages,
    removeImage,
    clearAllImages,
  } = useImageFiles({
    onNotify: notify,
    onListMutated: invalidatePdfResult,
  });

  const handlePastedFiles = useCallback(
    (files: File[]) => {
      void addFiles(files, 'clipboard');
    },
    [addFiles],
  );

  const {pasteFromClipboardButton} = useClipboardImages({
    onFilesPasted: handlePastedFiles,
    onNotify: notify,
  });

  const {isInstallable, install} = usePWAInstall();

  const handleLayoutChange = useCallback(
    (nextConfig: GridLayoutConfig) => {
      setLayoutConfig(nextConfig);
      invalidatePdfResult();
    },
    [invalidatePdfResult],
  );

  const handleShowCellNumbersChange = useCallback(
    (checked: boolean) => {
      setShowCellNumbers(checked);
      invalidatePdfResult();
    },
    [invalidatePdfResult],
  );

  const handleGeneratePdf = useCallback(async () => {
    if (images.length === 0) {
      notify('warning', 'Vui lòng thêm ít nhất 1 ảnh trước khi tạo PDF.');
      return;
    }

    invalidatePdfResult();
    setIsGeneratingPdf(true);
    setPdfProgress({completed: 0, total: images.length});

    try {
      const result = await generateLabelsPdf(
        images,
        layoutConfig,
        {showCellNumbers},
        (completed, total) => {
          setPdfProgress({completed, total});
        },
      );
      setPdfResult(result);
      notify(
        'success',
        `Đã tạo PDF gồm ${result.pageCount} trang A4 (${result.labelCount} nhãn).`,
      );
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Không thể tạo file PDF. Vui lòng thử lại.';
      notify('error', msg);
    } finally {
      setIsGeneratingPdf(false);
      setPdfProgress(null);
    }
  }, [images, invalidatePdfResult, layoutConfig, notify, showCellNumbers]);

  const handleDownloadPdf = useCallback(() => {
    if (!pdfResult) return;
    const anchor = document.createElement('a');
    anchor.href = pdfResult.url;
    anchor.download = pdfResult.filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }, [pdfResult]);

  // Full-window drag-and-drop support for effortless Windows file drop
  useEffect(() => {
    const onDragEnter = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes('Files')) {
        event.preventDefault();
        windowDragDepthRef.current += 1;
        setIsWindowDragging(true);
      }
    };
    const onDragOver = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes('Files')) {
        event.preventDefault();
      }
    };
    const onDragLeave = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes('Files')) {
        event.preventDefault();
        windowDragDepthRef.current = Math.max(
          0,
          windowDragDepthRef.current - 1,
        );
        if (windowDragDepthRef.current === 0) {
          setIsWindowDragging(false);
        }
      }
    };
    const onDrop = (event: DragEvent) => {
      if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
        event.preventDefault();
        windowDragDepthRef.current = 0;
        setIsWindowDragging(false);
        void addFiles(event.dataTransfer.files, 'upload');
      } else {
        windowDragDepthRef.current = 0;
        setIsWindowDragging(false);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);

    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [addFiles]);

  const handleSplitPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsResizingSplit(true);
    },
    [],
  );

  const handleSplitKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setLeftPanePct((prev) => Math.max(30, prev - 2));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setLeftPanePct((prev) => Math.min(70, prev + 2));
      } else if (event.key === 'Home') {
        event.preventDefault();
        setLeftPanePct(50);
      }
    },
    [],
  );

  useEffect(() => {
    if (!isResizingSplit) return;

    const handlePointerMove = (event: PointerEvent) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPct = ((event.clientX - rect.left) / rect.width) * 100;
      const clampedPct = Math.min(70, Math.max(30, Math.round(rawPct * 10) / 10));
      setLeftPanePct(clampedPct);
    };

    const handlePointerUp = () => {
      setIsResizingSplit(false);
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isResizingSplit]);

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900">
      <Header
        totalImages={images.length}
        cellsPerPage={layoutConfig.columns * layoutConfig.rows}
        onClearAll={() => {
          clearAllImages();
          setCurrentPage(1);
          notify('info', 'Đã xóa toàn bộ ảnh khỏi danh sách.');
        }}
        isInstallable={isInstallable}
        onInstallApp={() => {
          void install();
        }}
      />

      <main className="mx-auto max-w-[1440px] px-5 py-6 sm:px-8">
        <div
          ref={splitContainerRef}
          style={{['--left-pane' as string]: `${leftPanePct}%`}}
          className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-0"
        >
          {/* Left column: Upload dropzone & sortable label grid */}
          <div className="min-w-0 space-y-6 lg:w-[var(--left-pane)] lg:shrink-0 lg:pr-2">
            <UploadArea
              onFilesSelected={(files) => {
                void addFiles(files, 'upload');
              }}
              onPasteClick={() => {
                void pasteFromClipboardButton();
              }}
              isProcessing={isProcessing}
            />

            <ImageGrid
              images={images}
              onReorder={reorderImages}
              onRemove={removeImage}
            />
          </div>

          {/* Draggable vertical resize divider on desktop */}
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Kéo qua lại để điều chỉnh tỷ lệ vùng danh sách và vùng xem trước A4. Nhấp đúp để đặt lại 50/50."
            aria-valuemin={30}
            aria-valuemax={70}
            aria-valuenow={Math.round(leftPanePct)}
            title="Kéo qua lại để thay đổi kích thước (nhấp đúp để đặt lại 50/50)"
            onPointerDown={handleSplitPointerDown}
            onDoubleClick={() => setLeftPanePct(50)}
            onKeyDown={handleSplitKeyDown}
            className="group relative hidden w-4 shrink-0 cursor-col-resize self-stretch select-none focus-visible:outline-none lg:block"
          >
            <div
              className={`pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 transition-colors ${
                isResizingSplit
                  ? 'bg-orange-500'
                  : 'bg-slate-200 group-hover:bg-orange-400 group-focus-visible:bg-orange-500'
              }`}
            />
            <div
              className={`sticky top-[45vh] z-10 mx-auto flex h-9 w-4 items-center justify-center rounded-md border bg-white transition-colors ${
                isResizingSplit
                  ? 'border-orange-500 text-orange-600 shadow-sm'
                  : 'border-slate-200 text-slate-400 group-hover:border-orange-400 group-hover:text-orange-600'
              }`}
            >
              <GripVertical className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* Right column: Sticky A4 Preview + PDF Export Panel */}
          <aside className="min-w-0 space-y-5 lg:sticky lg:top-20 lg:flex-1 lg:pl-2">
            <A4Preview
              images={images}
              layoutConfig={layoutConfig}
              currentPage={currentPage}
              onPageChange={setCurrentPage}
              showCellNumbers={showCellNumbers}
            />

            <ExportPanel
              totalImages={images.length}
              layoutConfig={layoutConfig}
              onLayoutChange={handleLayoutChange}
              showCellNumbers={showCellNumbers}
              onShowCellNumbersChange={handleShowCellNumbersChange}
              isGenerating={isGeneratingPdf}
              progress={pdfProgress}
              pdfResult={pdfResult}
              onGeneratePdf={() => {
                void handleGeneratePdf();
              }}
              onResetPdfResult={invalidatePdfResult}
              onDownloadPdf={handleDownloadPdf}
            />
          </aside>
        </div>
      </main>

      {/* Window-level file drop overlay */}
      {isWindowDragging && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-slate-900/20 p-6 backdrop-blur-[1px]"
        >
          <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-orange-500 bg-white px-10 py-8 shadow-xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <Upload className="h-6 w-6" />
            </div>
            <p className="mt-3 text-base font-semibold text-slate-900">
              Thả ảnh đơn hàng vào đây
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Hỗ trợ thêm nhiều ảnh JPG, PNG, WEBP cùng lúc
            </p>
          </div>
        </div>
      )}

      <ToastBanner toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
