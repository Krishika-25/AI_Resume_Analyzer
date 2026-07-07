const fs = require('fs');
const pdfParse = require('pdf-parse');
const ApiError = require('../utils/ApiError');

/**
 * Extracts raw text content from a PDF file on disk.
 *
 * @param {string} filePath - Absolute path to the PDF file
 * @returns {Promise<{ text: string, numPages: number }>}
 */
const extractTextFromPDF = async (filePath) => {
  try {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);

    const cleanedText = cleanExtractedText(data.text);

    if (!cleanedText || cleanedText.trim().length < 30) {
      throw new ApiError(
        422,
        'Could not extract readable text from this PDF. It may be a scanned image or corrupted file.'
      );
    }

    return {
      text: cleanedText,
      numPages: data.numpages,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;

    throw new ApiError(422, `Failed to parse PDF: ${error.message}`);
  }
};

/**
 * Normalizes extracted PDF text:
 * - Collapses excessive whitespace/newlines (PDFs often have irregular spacing)
 * - Removes non-printable/control characters
 * - Trims leading/trailing whitespace
 */
const cleanExtractedText = (rawText) => {
  if (!rawText) return '';

  return rawText
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // strip control chars
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n') // collapse 3+ blank lines into max 1
    .replace(/[ \t]{2,}/g, ' ') // collapse repeated spaces/tabs
    .trim();
};

module.exports = { extractTextFromPDF };