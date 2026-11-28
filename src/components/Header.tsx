import {Download, PackageCheck, Trash2} from 'lucide-react';
import React from 'react';
import {getTotalPages} from '../utils/layout';

interface HeaderProps {
  totalImages: number;
  cellsPerPage: number;
  onClearAll: () => void;
  isInstallable: boolean;
  onInstallApp: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  totalImages,
  cellsPerPage,
  onClearAll,
  isInstallable,
  onInstallApp,
}) => {
  const totalPages = getTotalPages(totalImages, cellsPerPage);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-600 text-white"
            aria-hidden="true"
          >
            <PackageCheck className="h-5 w-5" />
          </div>
          <div className="flex min-w-0 items-center gap-2.5">
            <h1 className="truncate text-lg font-bold tracking-tight text-slate-900">
              Shipping Label Maker
            </h1>
            <span className="shrink-0 rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-slate-600">
              LOCAL APP
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-4 sm:gap-6">
          <div className="hidden items-center gap-2 text-sm text-slate-600 sm:flex">
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {totalImages}
            </span>
            <span>ảnh đã thêm</span>
            {totalImages > 0 && (
              <>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono font-medium text-slate-700 tabular-nums">
                  {totalPages} trang A4
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {isInstallable && (
              <button
                type="button"
                onClick={onInstallApp}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
              >
                <Download className="h-3.5 w-3.5" />
                Cài đặt Offline
              </button>
            )}

            <button
              type="button"
              onClick={onClearAll}
              disabled={totalImages === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium whitespace-nowrap text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-700"
            >
              <Trash2 className="h-4 w-4" />
              <span>Xóa tất cả</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
