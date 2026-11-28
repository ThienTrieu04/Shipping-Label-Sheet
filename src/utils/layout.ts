import {ComputedCell, ComputedGridLayout, GridLayoutConfig} from '../types/image';

export const A4_PORTRAIT_MM = {
  width: 210,
  height: 297,
} as const;

export const NUMBER_HEADER_MM = 3.5;
export const NUMBER_GAP_ABOVE_IMAGE_MM = 0.8;

export const DEFAULT_LAYOUT_CONFIG: GridLayoutConfig = {
  pageWidthMm: A4_PORTRAIT_MM.width,
  pageHeightMm: A4_PORTRAIT_MM.height,
  marginMm: 3,
  gapMm: 1.5,
  columns: 3,
  rows: 3,
};

const POINTS_PER_INCH = 72;
const MM_PER_INCH = 25.4;

/**
 * Convert millimeters to PDF points (1 pt = 1/72 inch).
 */
export function mmToPt(mm: number): number {
  return (mm * POINTS_PER_INCH) / MM_PER_INCH;
}

/**
 * Compute cell coordinates on an A4 sheet in millimeters (top-left origin).
 * Cells are ordered left-to-right, top-to-bottom.
 */
export function computeGridLayout(
  config: GridLayoutConfig = DEFAULT_LAYOUT_CONFIG,
): ComputedGridLayout {
  const {pageWidthMm, pageHeightMm, marginMm, gapMm, columns, rows} = config;

  if (columns < 1 || rows < 1) {
    throw new Error('Số cột và số hàng phải lớn hơn 0.');
  }
  if (marginMm < 0 || gapMm < 0) {
    throw new Error('Lề trang và khoảng cách ô không được âm.');
  }

  const usableWidthMm = pageWidthMm - marginMm * 2;
  const usableHeightMm = pageHeightMm - marginMm * 2;
  const totalGapWidthMm = (columns - 1) * gapMm;
  const totalGapHeightMm = (rows - 1) * gapMm;

  const cellWidthMm = (usableWidthMm - totalGapWidthMm) / columns;
  const cellHeightMm = (usableHeightMm - totalGapHeightMm) / rows;

  if (cellWidthMm <= 0 || cellHeightMm <= 0) {
    throw new Error(
      'Lề trang hoặc khoảng cách giữa các ô quá lớn so với khổ giấy A4.',
    );
  }

  const cells: ComputedCell[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const index = row * columns + col;
      const xMm = marginMm + col * (cellWidthMm + gapMm);
      const yFromTopMm = marginMm + row * (cellHeightMm + gapMm);
      cells.push({
        index,
        row,
        col,
        xMm,
        yFromTopMm,
        widthMm: cellWidthMm,
        heightMm: cellHeightMm,
      });
    }
  }

  return {
    config,
    cellsPerPage: columns * rows,
    cellWidthMm,
    cellHeightMm,
    cells,
  };
}

/**
 * Calculate contain-fit box centered within container bounds, preserving aspect ratio.
 */
export function computeContainFit(
  contentWidth: number,
  contentHeight: number,
  boxWidth: number,
  boxHeight: number,
): {offsetX: number; offsetY: number; width: number; height: number} {
  if (contentWidth <= 0 || contentHeight <= 0 || boxWidth <= 0 || boxHeight <= 0) {
    return {offsetX: 0, offsetY: 0, width: 0, height: 0};
  }

  const scale = Math.min(boxWidth / contentWidth, boxHeight / contentHeight);
  const width = contentWidth * scale;
  const height = contentHeight * scale;
  const offsetX = (boxWidth - width) / 2;
  const offsetY = (boxHeight - height) / 2;

  return {offsetX, offsetY, width, height};
}

export function getTotalPages(itemCount: number, cellsPerPage = 9): number {
  if (itemCount <= 0) return 0;
  return Math.ceil(itemCount / cellsPerPage);
}

export function getPageItems<T>(
  items: T[],
  pageNumber: number,
  cellsPerPage = 9,
): T[] {
  const safePage = Math.max(1, pageNumber);
  const start = (safePage - 1) * cellsPerPage;
  return items.slice(start, start + cellsPerPage);
}
