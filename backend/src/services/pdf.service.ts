import fs from "fs";
import path from "path";
import { logger } from "../utils/logger";
import { ValidationError } from "../utils/errors";

// pdf-parse v1.x (Node-safe)
const pdf = require("pdf-parse");

/**
 * Extract text from PDF or TXT file
 */
export async function extractText(filePath: string, originalMimetype?: string): Promise<string> {
  try {
    logger.debug("Extracting text from file", { filePath, originalMimetype });

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      logger.error("File not found", new Error("File not found"), { filePath });
      throw new ValidationError(`File not found: ${filePath}`);
    }

    const ext = path.extname(filePath).toLowerCase();
    const fileStats = fs.statSync(filePath);

    logger.debug("File info", {
      filePath,
      extension: ext || "none",
      originalMimetype: originalMimetype || "not provided",
      size: fileStats.size,
    });

    let text: string;

    // Determine file type: first by extension, then by mimetype
    const isTxt = ext === ".txt" || originalMimetype?.toLowerCase().includes("text/plain");
    const isPdf = ext === ".pdf" || originalMimetype?.toLowerCase().includes("application/pdf");

    if (isPdf) {
      // Parse PDF (either by extension or mimetype)
      logger.debug("Parsing PDF file", { detectedBy: ext === ".pdf" ? "extension" : "mimetype" });
      const buffer = fs.readFileSync(filePath);
      const data = await pdf(buffer);
      text = data.text;
    } else if (isTxt) {
      // Read text file directly
      logger.debug("Reading TXT file", { detectedBy: ext === ".txt" ? "extension" : "mimetype" });
      try {
        text = fs.readFileSync(filePath, "utf-8");
      } catch (error) {
        // If UTF-8 fails, it might be a binary file
        logger.warn("Failed to read as UTF-8, might be binary file");
        throw new ValidationError("File appears to be binary, not a text file");
      }
    } else {
      logger.warn("Unsupported file type", { 
        filePath, 
        extension: ext || "none",
        originalMimetype: originalMimetype || "not provided"
      });
      throw new ValidationError(
        `Unable to determine file type. Extension: ${ext || "none"}, MimeType: ${originalMimetype || "not provided"}`
      );
    }

    logger.info("Text extraction completed", {
      filePath,
      extension: ext,
      textLength: text.length,
    });

    return text;
  } catch (error) {
    logger.error("Error extracting text from file", error instanceof Error ? error : new Error(String(error)), {
      filePath,
    });

    // Re-throw validation errors as-is
    if (error instanceof ValidationError) {
      throw error;
    }

    // Wrap other errors
    throw new Error(`Failed to extract text from file: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Legacy function name for backward compatibility
 */
export async function pdfToText(filePath: string): Promise<string> {
  return extractText(filePath);
}
