import { execSync } from "child_process";
import { createHash } from "crypto";
import { promisify } from "util";
import { writeFile, readFile, unlink } from "fs/promises";
import { join } from "path";

const execAsync = promisify(execSync);

const TESSERACT_CMD = process.env.TESSERACT_BIN ?? "tesseract";
const OCR_LANGUAGE = process.env.OCR_LANGUAGE ?? "eng";
const OCR_MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const OCR_TIMEOUT_MS = 15_000; // 15 seconds
const OCR_MIN_TEXT_LENGTH = 5; // minimum characters to consider OCR successful

// Temp directory for OCR work files
const OCR_TMP_DIR = process.env.OCR_TMP_DIR ?? "/tmp/trustlens-ocr";

function ensureTmpDir(): string {
  return OCR_TMP_DIR;
}

/**
 * Run tesseract OCR on an image buffer.
 * Returns the extracted text, or throws on failure.
 *
 * Size cap: the image must be under 10 MB (enforced by caller).
 * Time cap: 15 seconds per image.
 * Failure mode: throws OcrError with a clear message for the user.
 */
export async function ocrImage(imageBuffer: Buffer): Promise<string> {
  const hash = createHash("sha256").update(imageBuffer).digest("hex").slice(0, 16);
  const inputPath = join(ensureTmpDir(), `ocr_in_${hash}.png`);
  const outputBase = join(ensureTmpDir(), `ocr_out_${hash}`);

  try {
    // Write the image to a temp file
    await writeFile(inputPath, imageBuffer);

    // Run tesseract with timeout
    const command = `${TESSERACT_CMD} "${inputPath}" "${outputBase}" -l ${OCR_LANGUAGE} --psm 6 2>/dev/null`;
    const start = Date.now();

    let stdout: string;
    let stderr: string;
    try {
      const result = execSync(command, {
        timeout: OCR_TIMEOUT_MS,
        encoding: "utf-8",
        stdio: ["ignore", "pipe", "pipe"],
      });
      stdout = result;
    } catch (err: any) {
      // Timeout or other error
      const elapsed = Date.now() - start;
      if (elapsed >= OCR_TIMEOUT_MS) {
        throw new OcrError(
          "ocr_timeout",
          `Could not read the image in time. Try a simpler image.`
        );
      }
      // If tesseract wrote output despite the error, use it
      try {
        const output = await readFile(`${outputBase}.txt`, "utf-8");
        if (output.trim().length >= OCR_MIN_TEXT_LENGTH) {
          return output.trim();
        }
      } catch {
        // No output file
      }
      throw new OcrError(
        "ocr_failed",
        `Could not read the text from this image. Try a clearer photo.`
      );
    }

    // Read the output file
    const output = await readFile(`${outputBase}.txt`, "utf-8");
    const text = output.trim();

    if (text.length < OCR_MIN_TEXT_LENGTH) {
      throw new OcrError(
        "ocr_empty",
        `Could not read any text from this image. The image may be blank or the text may be too small.`
      );
    }

    return text;
  } finally {
    // Clean up temp files
    try {
      await unlink(inputPath).catch(() => {});
      await unlink(`${outputBase}.txt`).catch(() => {});
    } catch {
      // Best effort cleanup
    }
  }
}

/**
 * Extract text from a document image using OCR.
 * Returns the extracted text, or throws OcrError on failure.
 *
 * For PDFs, we convert pages to images first (using pdftoppm or ImageMagick),
 * then OCR each page. For images, we OCR directly.
 */
export async function extractTextFromFile(
  buffer: Buffer,
  mimeType: string
): Promise<string> {
  if (mimeType === "application/pdf") {
    return extractTextFromPdf(buffer);
  }

  if (mimeType.startsWith("image/")) {
    return ocrImage(buffer);
  }

  throw new OcrError(
    "unsupported_type",
    `Could not extract text from this file type. Only images and PDFs are supported.`
  );
}

/**
 * Extract text from a PDF by converting pages to images and OCR-ing them.
 */
async function extractTextFromPdf(pdfBuffer: Buffer): Promise<string> {
  const hash = createHash("sha256").update(pdfBuffer).digest("hex").slice(0, 16);
  const inputPath = join(ensureTmpDir(), `pdf_in_${hash}.pdf`);
  const outputBase = join(ensureTmpDir(), `pdf_out_${hash}`);

  try {
    await writeFile(inputPath, pdfBuffer);

    // Convert PDF to PNG images using pdftoppm (from poppler-utils)
    let pageImages: string[] = [];
    try {
      const convertCmd = `pdftoppm -png -r 200 "${inputPath}" "${outputBase}" 2>/dev/null`;
      execSync(convertCmd, { timeout: OCR_TIMEOUT_MS * 2, encoding: "utf-8", stdio: "ignore" });

      // Find output files
      const fs = await import("fs").then((m) => m.promises);
      const { readdir } = fs;
      const files = await readdir(ensureTmpDir());
      for (const f of files) {
        if (f.startsWith(`${outputBase}-`) && f.endsWith(".png")) {
          pageImages.push(join(ensureTmpDir(), f));
        }
      }
    } catch {
      // Fallback: try ImageMagick convert
      try {
        const convertCmd = `convert -density 200 "${inputPath}" "${outputBase}-%d.png" 2>/dev/null`;
        execSync(convertCmd, { timeout: OCR_TIMEOUT_MS * 2, encoding: "utf-8", stdio: "ignore" });

        const fs = await import("fs").then((m) => m.promises);
        const { readdir } = fs;
        const files = await readdir(ensureTmpDir());
        for (const f of files) {
          if (f.startsWith(`${outputBase}-`) && f.endsWith(".png")) {
            pageImages.push(join(ensureTmpDir(), f));
          }
        }
      } catch {
        throw new OcrError(
          "pdf_convert_failed",
          `Could not read the PDF. The file may be corrupted or image-only.`
        );
      }
    }

    if (pageImages.length === 0) {
      throw new OcrError(
        "pdf_no_pages",
        `Could not read any pages from this PDF.`
      );
    }

    // OCR each page and combine
    const texts: string[] = [];
    for (const imgPath of pageImages) {
      try {
        const imgBuffer = await readFile(imgPath);
        const text = await ocrImage(imgBuffer);
        if (text.length >= OCR_MIN_TEXT_LENGTH) {
          texts.push(text);
        }
      } catch {
        // Skip pages that fail OCR
      } finally {
        try {
          await unlink(imgPath).catch(() => {});
        } catch {
          // Best effort
        }
      }
    }

    if (texts.length === 0) {
      throw new OcrError(
        "pdf_no_text",
        `Could not read any text from this PDF. The document may be image-only or the text may be too small.`
      );
    }

    return texts.join("\n\n");
  } finally {
    try {
      await unlink(inputPath).catch(() => {});
      const fs = await import("fs").then((m) => m.promises);
      const { readdir } = fs;
      const files = await readdir(ensureTmpDir());
      for (const f of files) {
        if (f.startsWith(`${outputBase}-`) && f.endsWith(".png")) {
          await unlink(join(ensureTmpDir(), f)).catch(() => {});
        }
      }
    } catch {
      // Best effort cleanup
    }
  }
}

export class OcrError extends Error {
  constructor(
    public code: string,
    message: string
  ) {
    super(message);
    this.name = "OcrError";
  }
}

/**
 * Check if the OCR provider is available (tesseract installed).
 */
export function isOcrAvailable(): boolean {
  try {
    execSync(`${TESSERACT_CMD} --version`, { encoding: "utf-8", stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}
