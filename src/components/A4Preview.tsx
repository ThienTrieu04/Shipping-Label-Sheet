import {ChevronLeft, ChevronRight, FileText} from 'lucide-react';
import React, {useEffect, useMemo} from 'react';
import {GridLayoutConfig, LabelImageItem} from '../types/image';
import {
  computeContainFit,
  computeGridLayout,
  getPageItems,
  getTotalPages,
  NUMBER_GAP_ABOVE_IMAGE_MM,
  NUMBER_HEADER_MM,
} from '../utils/layout';

interface A4PreviewProps {
  images: LabelImageItem[];
  layoutConfig: GridLayoutConfig;
  currentPage: number;
  onPageChange: (page: number) => void;
  showCellNumbers: boolean;
}

export const A4Preview: React.FC<A4PreviewProps> = ({
  images,
  layoutConfig,
  currentPage,
  onPageChange,
  showCellNumbers,
}) => {
  const cellsPerPage = layoutConfig.columns * layoutConfig.rows;
  const totalPages = getTotalPages(images.length, cellsPerPage);
  const safePage =
    totalPages === 0 ? 1 : Math.min(Math.max(1, currentPage), totalPages);

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      onPageChange(totalPages);
    } else if (totalPages === 0 && currentPage !== 1) {
      onPageChange(1);
    }
  }, [currentPage, totalPages, onPageChange]);

  const pageItems = useMemo(
    () => getPageItems(images, safePage, cellsPerPage),
    [images, safePage, cellsPerPage],
  );

  const {pageWidthMm, pageHeightMm, marginMm, gapMm, columns, rows} =
    layoutConfig;
  const usableWidthMm = Math.max(1, pageWidthMm - marginMm * 2);
  const usableHeightMm = Math.max(1, pageHeightMm - marginMm * 2);

  const computedLayout = useMemo(() => {
    try {
      return computeGridLayout(layoutConfig);
    } catch {
      return null;
    }
  }, [layoutConfig]);

  const cellWidthMm = computedLayout?.cellWidthMm ?? usableWidthMm / columns;
  const cellHeightMm = computedLayout?.cellHeightMm ?? usableHeightMm / rows;
  const reservedTopMm = showCellNumbers ? NUMBER_HEADER_MM : 0;
  const availableImageHeightMm = Math.max(1, cellHeightMm - reservedTopMm);

  const slots = Array.from({length: cellsPerPage}, (_, idx) => {
    return pageItems[idx] ?? null;
  });

  return (
    <section
      aria-label="Xem trước bố cục trang A4"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-orange-600" />
          <h2 className="text-sm font-semibold text-slate-900">
            Xem trước trang A4
          </h2>
          <span className="text-xs text-slate-500">
            · {columns}×{rows} dọc
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, safePage - 1))}
            disabled={totalPages <= 1 || safePage <= 1}
            aria-label="Trang trước"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-orange-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Trang trước</span>
          </button>

          <span className="min-w-[82px] text-center font-mono text-xs font-medium text-slate-700 tabular-nums">
            {totalPages > 0 ? `Trang ${safePage} / ${totalPages}` : 'Trang 0 / 0'}
          </span>

          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
            disabled={totalPages <= 1 || safePage >= totalPages}
            aria-label="Trang tiếp theo"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-orange-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Trang tiếp theo</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Paper simulation container */}
      <div className="flex justify-center rounded-lg bg-slate-100/90 p-3 sm:p-4">
        <div
          className="@container relative w-full max-w-[760px] overflow-hidden border border-slate-200 bg-white shadow-sm"
          style={{aspectRatio: `${pageWidthMm} / ${pageHeightMm}`}}
        >
          <div
            className="absolute grid"
            style={{
              top: `${(marginMm / pageHeightMm) * 100}%`,
              bottom: `${(marginMm / pageHeightMm) * 100}%`,
              left: `${(marginMm / pageWidthMm) * 100}%`,
              right: `${(marginMm / pageWidthMm) * 100}%`,
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
              columnGap: `${(gapMm / usableWidthMm) * 100}%`,
              rowGap: `${(gapMm / usableHeightMm) * 100}%`,
            }}
          >
            {slots.map((item, slotIdx) => {
              const globalOrder = (safePage - 1) * cellsPerPage + slotIdx + 1;

              if (!item) {
                return (
                  <div
                    key={`empty-slot-${safePage}-${slotIdx}`}
                    className="flex h-full w-full items-center justify-center overflow-hidden border border-dashed border-slate-200/90 bg-slate-50/40"
                  >
                    <span className="font-mono text-[10px] text-slate-300 tabular-nums select-none">
                      {images.length === 0 ? `Ô ${slotIdx + 1}` : globalOrder}
                    </span>
                  </div>
                );
              }

              const fit = computeContainFit(
                item.width,
                item.height,
                cellWidthMm,
                availableImageHeightMm,
              );

              const leftPct = (fit.offsetX / cellWidthMm) * 100;
              const bottomPct = (fit.offsetY / cellHeightMm) * 100;
              const widthPct = (fit.width / cellWidthMm) * 100;
              const heightPct = (fit.height / cellHeightMm) * 100;
              const numberBottomPct =
                ((fit.offsetY + fit.height + NUMBER_GAP_ABOVE_IMAGE_MM) /
                  cellHeightMm) *
                100;

              return (
                <div
                  key={item.id}
                  className="relative h-full w-full overflow-hidden bg-white"
                >
                  <img
                    src={item.previewUrl}
                    alt={item.name}
                    draggable={false}
                    style={{
                      left: `${leftPct}%`,
                      bottom: `${bottomPct}%`,
                      width: `${widthPct}%`,
                      height: `${heightPct}%`,
                    }}
                    className="absolute object-contain select-none"
                  />
                  {showCellNumbers && (
                    <span
                      style={{
                        left: `${leftPct}%`,
                        bottom: `${numberBottomPct}%`,
                      }}
                      className="pointer-events-none absolute text-[8px] leading-none font-medium text-slate-900 tabular-nums select-none @[420px]:text-[10px] @[540px]:text-[11px]"
                    >
                      {globalOrder}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="mt-3 text-center text-xs text-slate-500">
        Mô phỏng tỷ lệ chuẩn A4 (210 × 297 mm) · Ảnh giữ nguyên tỷ lệ gốc, không
        cắt xén
      </p>
    </section>
  );
};
