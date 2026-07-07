import { logger } from '../config/logger';

/**
 * Extracts searchable plain text from an uploaded file buffer.
 *
 * Current implementation: native PDF text-layer extraction via pdf-parse.
 * This is intentionally isolated behind a single function so an OCR engine
 * (e.g. Tesseract.js locally, or a cloud OCR API) can be dropped in later
 * for scanned/image-only PDFs without touching any calling code:
 *
 *   1. Try native extraction (fast, free, works for digitally-authored PDFs).
 *   2. If the result is empty/too short, the document is flagged
 *      `needsOcr = true` (see metadata) so a background OCR job can pick it
 *      up later and call `applyExtractedText()` to backfill searchVector.
 *
 * Non-PDF office documents (docx/xlsx) are skipped here; add a converter
 * (e.g. libreoffice --headless or mammoth for docx) behind this same
 * function if full-text search over those types is required.
 */
export interface ExtractionResult {
  text: string;
  pageCount?: number;
  needsOcr: boolean;
}

const MIN_MEANINGFUL_CHARS = 40;

export async function extractSearchableText(
  buffer: Buffer,
  mimeType: string
): Promise<ExtractionResult> {
  if (mimeType !== 'application/pdf') {
    // Office documents / images: no extractor wired up yet.
    // Returning needsOcr=true keeps them visible to a future OCR/conversion job.
    return { text: '', needsOcr: true };
  }

  try {
    // Lazy import keeps startup fast and avoids issues if the file isn't a PDF.
    const pdfParse = (await import('pdf-parse')).default;
    const result = await pdfParse(buffer);
    const cleanText = result.text.replace(/\s+/g, ' ').trim();

    return {
      text: cleanText.slice(0, 50_000), // cap stored text to keep rows lean
      pageCount: result.numpages,
      needsOcr: cleanText.length < MIN_MEANINGFUL_CHARS, // likely a scanned/image PDF
    };
  } catch (err) {
    logger.warn({ err }, 'PDF text extraction failed; flagging for OCR');
    return { text: '', needsOcr: true };
  }
}
