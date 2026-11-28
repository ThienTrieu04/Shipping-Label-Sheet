import {
  CheckCircle2,
  Download,
  ExternalLink,
  FilePlus2,
  Printer,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import React, {useState} from 'react';
import {GridLayoutConfig, PdfExportResult} from '../types/image';
import {DEFAULT_LAYOUT_CONFIG, getTotalPages} from '../utils/layout';
import {formatFileSize} from '../utils/validation';

interface ExportPanelProps {
  totalImages: number;
  layoutConfig: GridLayoutConfig;
  onLayoutChange: (nextConfig: GridLayoutConfig) => void;
  showCellNumbers: boolean;
  onShowCellNumbersChange: (checked: boolean) => void;
  isGenerating: boolean;
  progress: {completed: number; total: number} | null;
  pdfResult: PdfExportResult | null;
  onGeneratePdf: () => void;
  onResetPdfResult: () => void;
  onDownloadPdf: () => void;
}

export const ExportPanel: React.FC<ExportPanelProps> = ({
  totalImages,
  layoutConfig,
  onLayoutChange,
  showCellNumbers,
  onShowCellNumbersChange,
  isGenerating,
  progress,
  pdfResult,
  onGeneratePdf,
  onResetPdfResult,
  onDownloadPdf,
}) => {
  const [showSettings, setShowSettings] = useState(false);

  const cellsPerPage = layoutConfig.columns * layoutConfig.rows;
  const totalPages = getTotalPages(totalImages, cellsPerPage);
  const isDefaultLayout =
    layoutConfig.marginMm === DEFAULT_LAYOUT_CONFIG.marginMm &&
    layoutConfig.gapMm === DEFAULT_LAYOUT_CONFIG.gapMm;

  const handleMarginChange = (value: string) => {
    const parsed = Number(value);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(20, Math.max(0, parsed));
    onLayoutChange({...layoutConfig, marginMm: clamped});
  };

  const handleGapChange = (value: string) => {
    const parsed = Number(value);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(10, Math.max(0, parsed));
    onLayoutChange({...layoutConfig, gapMm: clamped});
  };

  const handleResetLayout = () => {
    onLayoutChange(DEFAULT_LAYOUT_CONFIG);
  };

  return (
    <section
      aria-label="Xuất file PDF"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">
          Xuất PDF in hàng loạt
        </h2>
        <button
          type="button"
          onClick={() => setShowSettings((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-orange-600"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Canh lề</span>
        </button>
      </div>

      {/* Layout specs summary */}
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs">
        <div className="flex items-center justify-between">
          <dt className="text-slate-500">Khổ giấy</dt>
          <dd className="font-mono font-medium text-slate-800">A4 dọc</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-slate-500">Bố cục</dt>
          <dd className="font-mono font-medium text-slate-800 tabular-nums">
            {layoutConfig.columns}×{layoutConfig.rows} ({cellsPerPage}/trang)
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-slate-500">Tổng ảnh</dt>
          <dd className="font-mono font-semibold text-slate-900 tabular-nums">
            {totalImages}
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-slate-500">Số trang PDF</dt>
          <dd className="font-mono font-semibold text-slate-900 tabular-nums">
            {totalPages}
          </dd>
        </div>
      </dl>

      {/* Optional margin / gap fine tuning */}
      {showSettings && (
        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">
              Tùy chỉnh lề &amp; khoảng cách (mm)
            </span>
            {!isDefaultLayout && (
              <button
                type="button"
                onClick={handleResetLayout}
                className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:text-orange-700"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Mặc định</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[11px] text-slate-500">
                Lề trang (mm)
              </span>
              <input
                type="number"
                min={0}
                max={20}
                step={0.5}
                value={layoutConfig.marginMm}
                onChange={(e) => handleMarginChange(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-orange-500 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-slate-500">
                Khoảng cách ô (mm)
              </span>
              <input
                type="number"
                min={0}
                max={10}
                step={0.5}
                value={layoutConfig.gapMm}
                onChange={(e) => handleGapChange(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-orange-500 focus:outline-none"
              />
            </label>
          </div>
        </div>
      )}

      {/* Cell numbering toggle */}
      <label className="mt-3 flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 transition-colors hover:bg-slate-100/80">
        <input
          type="checkbox"
          checked={showCellNumbers}
          onChange={(e) => onShowCellNumbersChange(e.target.checked)}
          className="h-4 w-4 shrink-0 rounded border-slate-300 accent-orange-600 focus-visible:outline-2 focus-visible:outline-orange-600"
        />
        <span className="text-xs font-medium text-slate-800 select-none">
          Đánh số thứ tự nhỏ phía trên bên trái mỗi ảnh
        </span>
      </label>

      {/* Primary Generate PDF action or Success Export Result */}
      <div className="mt-3.5">
        {!pdfResult ? (
          <button
            type="button"
            onClick={onGeneratePdf}
            disabled={totalImages === 0 || isGenerating}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            <Printer className="h-4 w-4" />
            <span>
              {isGenerating
                ? progress
                  ? `Đang tạo PDF (${progress.completed}/${progress.total})...`
                  : 'Đang tạo file PDF...'
                : 'Tạo PDF'}
            </span>
          </button>
        ) : (
          <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-3.5">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-emerald-950">
                  Đã tạo file PDF thành công
                </p>
                <p
                  className="mt-0.5 truncate font-mono text-xs text-emerald-800"
                  title={pdfResult.filename}
                >
                  {pdfResult.filename}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-emerald-700 tabular-nums">
                  {pdfResult.pageCount} trang A4 · {pdfResult.labelCount} nhãn ·{' '}
                  {formatFileSize(pdfResult.fileSizeBytes)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={onDownloadPdf}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-orange-700 focus-visible:outline-2 focus-visible:outline-orange-600"
              >
                <Download className="h-4 w-4" />
                <span>Tải PDF về máy</span>
              </button>

              <a
                href={pdfResult.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-orange-600"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Mở trong tab mới</span>
              </a>
            </div>

            <button
              type="button"
              onClick={onResetPdfResult}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-orange-600"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span>Tạo PDF mới</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
