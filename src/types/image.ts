export type SupportedMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export interface LabelImageItem {
  id: string;
  file: File;
  name: string;
  mimeType: SupportedMimeType;
  fileSize: number;
  width: number;
  height: number;
  previewUrl: string;
  addedAt: number;
}

export interface GridLayoutConfig {
  pageWidthMm: number;
  pageHeightMm: number;
  marginMm: number;
  gapMm: number;
  columns: number;
  rows: number;
}

export interface ComputedCell {
  index: number;
  row: number;
  col: number;
  xMm: number;
  yFromTopMm: number;
  widthMm: number;
  heightMm: number;
}

export interface ComputedGridLayout {
  config: GridLayoutConfig;
  cellsPerPage: number;
  cellWidthMm: number;
  cellHeightMm: number;
  cells: ComputedCell[];
}

export interface PdfExportOptions {
  showCellNumbers: boolean;
}

export interface PdfExportResult {
  blob: Blob;
  url: string;
  filename: string;
  pageCount: number;
  labelCount: number;
  fileSizeBytes: number;
  createdAt: Date;
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}
