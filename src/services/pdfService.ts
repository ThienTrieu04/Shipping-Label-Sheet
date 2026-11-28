import {PDFDocument, PDFImage, rgb, StandardFonts} from 'pdf-lib';
import {
  GridLayoutConfig,
  LabelImageItem,
  PdfExportOptions,
  PdfExportResult,
} from '../types/image';
import {
  computeContainFit,
  computeGridLayout,
  DEFAULT_LAYOUT_CONFIG,
  mmToPt,
  NUMBER_GAP_ABOVE_IMAGE_MM,
  NUMBER_HEADER_MM,
} from '../utils/layout';
import {buildDefaultPdfFilename} from '../utils/validation';
import {
  convertImageFileToLosslessPngBytes,
  readJpegExifOrientation,
} from './imageService';

async function embedHighQualityImage(
  pdfDoc: PDFDocument,
  item: LabelImageItem,
): Promise<PDFImage> {
  const rawBuffer = await item.file.arrayBuffer();
  const rawBytes = new Uint8Array(rawBuffer);

  if (item.mimeType === 'image/png') {
    try {
      return await pdfDoc.embedPng(rawBytes);
    } catch {
      const pngBytes = await convertImageFileToLosslessPngBytes(item.file);
      return await pdfDoc.embedPng(pngBytes);
    }
  }

  if (item.mimeType === 'image/jpeg') {
    const orientation = readJpegExifOrientation(rawBuffer);
    if (orientation === 1) {
      try {
        return await pdfDoc.embedJpg(rawBytes);
      } catch {
        const pngBytes = await convertImageFileToLosslessPngBytes(item.file);
        return await pdfDoc.embedPng(pngBytes);
      }
    } else {
      // EXIF-rotated JPEG: render upright at full resolution to lossless PNG
      const pngBytes = await convertImageFileToLosslessPngBytes(item.file);
      return await pdfDoc.embedPng(pngBytes);
    }
  }

  // WEBP or fallback: convert at full native resolution to lossless PNG
  const pngBytes = await convertImageFileToLosslessPngBytes(item.file);
  return await pdfDoc.embedPng(pngBytes);
}

/**
 * Generates a multi-page A4 Portrait PDF containing up to 9 labels per sheet
 * in exact array order (left-to-right, top-to-bottom), preserving aspect ratios
 * with contain-fit centering and zero cropping, distortion, or overlays.
 */
export async function generateLabelsPdf(
  items: LabelImageItem[],
  layoutConfig: GridLayoutConfig = DEFAULT_LAYOUT_CONFIG,
  options: PdfExportOptions = {showCellNumbers: false},
  onProgress?: (completed: number, total: number) => void,
): Promise<PdfExportResult> {
  if (items.length === 0) {
    throw new Error('Vui lòng thêm ít nhất 1 ảnh đơn hàng trước khi tạo PDF.');
  }

  const layout = computeGridLayout(layoutConfig);
  const pageWidthPt = mmToPt(layout.config.pageWidthMm);
  const pageHeightPt = mmToPt(layout.config.pageHeightMm);

  try {
    const pdfDoc = await PDFDocument.create();
    pdfDoc.setTitle('Shipping Label Sheet');
    pdfDoc.setCreator('Shipping Label Sheet Maker');
    pdfDoc.setProducer('Shipping Label Sheet Maker (Local Browser)');

    const numberFont = options.showCellNumbers
      ? await pdfDoc.embedFont(StandardFonts.Helvetica)
      : null;

    const pageCount = Math.ceil(items.length / layout.cellsPerPage);
    const reservedTopPt = options.showCellNumbers ? mmToPt(NUMBER_HEADER_MM) : 0;

    for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
      const page = pdfDoc.addPage([pageWidthPt, pageHeightPt]);
      const startIdx = pageIndex * layout.cellsPerPage;
      const pageItems = items.slice(startIdx, startIdx + layout.cellsPerPage);

      for (let slotIndex = 0; slotIndex < pageItems.length; slotIndex++) {
        const item = pageItems[slotIndex];
        const cell = layout.cells[slotIndex];

        const embeddedImage = await embedHighQualityImage(pdfDoc, item);

        const cellWidthPt = mmToPt(cell.widthMm);
        const cellHeightPt = mmToPt(cell.heightMm);
        const availableImageHeightPt = Math.max(
          1,
          cellHeightPt - reservedTopPt,
        );
        const cellLeftXPt = mmToPt(cell.xMm);
        // PDF origin is bottom-left; convert top-down mm coordinate
        const cellBottomYPt =
          pageHeightPt - mmToPt(cell.yFromTopMm + cell.heightMm);

        const fit = computeContainFit(
          embeddedImage.width,
          embeddedImage.height,
          cellWidthPt,
          availableImageHeightPt,
        );

        const imageXPt = cellLeftXPt + fit.offsetX;
        const imageYPt = cellBottomYPt + fit.offsetY;

        page.drawImage(embeddedImage, {
          x: imageXPt,
          y: imageYPt,
          width: fit.width,
          height: fit.height,
        });

        if (options.showCellNumbers && numberFont) {
          const orderText = String(startIdx + slotIndex + 1);
          const fontSize = 7.5;
          page.drawText(orderText, {
            x: imageXPt,
            y: imageYPt + fit.height + mmToPt(NUMBER_GAP_ABOVE_IMAGE_MM),
            size: fontSize,
            font: numberFont,
            color: rgb(0.1, 0.1, 0.1),
          });
        }

        onProgress?.(startIdx + slotIndex + 1, items.length);
      }
    }

    const pdfBytes = await pdfDoc.save();
    const pdfBuffer = pdfBytes.buffer.slice(
      pdfBytes.byteOffset,
      pdfBytes.byteOffset + pdfBytes.byteLength,
    ) as ArrayBuffer;
    const blob = new Blob([pdfBuffer], {type: 'application/pdf'});
    const url = URL.createObjectURL(blob);
    const createdAt = new Date();

    return {
      blob,
      url,
      filename: buildDefaultPdfFilename(createdAt),
      pageCount,
      labelCount: items.length,
      fileSizeBytes: blob.size,
      createdAt,
    };
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error(
        'Trình duyệt không đủ bộ nhớ để tạo PDF cho số lượng ảnh này. Hãy thử giảm bớt số lượng ảnh mỗi lần xuất.',
      );
    }
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Đã xảy ra lỗi không xác định khi tạo file PDF.');
  }
}
