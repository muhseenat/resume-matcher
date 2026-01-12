/**
 * Upload Route - Handles resume and job description uploads
 * Supports PDF and TXT files
 */

import { Router, Request, Response, NextFunction } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { processResumeAndJD } from "../services/rag.service";
import { extractText } from "../services/pdf.service";
import { createSession } from "../services/session.service";
import { ValidationError, ExternalServiceError } from "../utils/errors";
import { logger } from "../utils/logger";
import { asyncHandler } from "../middleware/errorHandler";

const router = Router();

// Ensure uploads directory exists
// __dirname in compiled code will be in dist/, in dev it's in src/
// So we go up two levels to get to backend root, then into uploads
const uploadsDir = path.resolve(__dirname, "../../uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  logger.info("Created uploads directory", { path: uploadsDir });
} else {
  logger.debug("Uploads directory exists", { path: uploadsDir });
}

// Configure multer to accept PDF and TXT files
const upload = multer({
  dest: uploadsDir,
  fileFilter: (req, file, cb) => {
    const allowedMimes = ["application/pdf", "text/plain"];
    const allowedExts = [".pdf", ".txt"];
    
    // Get file extension from originalname
    const lastDotIndex = file.originalname.lastIndexOf(".");
    const ext = lastDotIndex >= 0 
      ? file.originalname.toLowerCase().substring(lastDotIndex)
      : "";

    // Normalize mimetype (remove charset and other parameters)
    const normalizedMime = file.mimetype ? file.mimetype.toLowerCase().split(";")[0].trim() : "";
    
    // Check if mimetype or extension is allowed
    // For mimetype, check if it matches or starts with allowed types
    const isValidMime = normalizedMime && allowedMimes.some(mime => 
      normalizedMime === mime.toLowerCase() || normalizedMime.startsWith(mime.toLowerCase())
    );
    const isValidExt = ext && allowedExts.includes(ext);
    
    // Also check filename for .txt or .pdf if mimetype is missing
    const filenameLower = file.originalname.toLowerCase();
    const hasValidFilename = filenameLower.endsWith(".txt") || filenameLower.endsWith(".pdf");

    // Log detailed info for debugging
    logger.debug("File validation check", {
      filename: file.originalname,
      mimetype: file.mimetype || "not provided",
      normalizedMime,
      extension: ext || "none",
      isValidMime,
      isValidExt,
    });

    if (isValidMime || isValidExt || hasValidFilename) {
      logger.debug("File validation passed", {
        filename: file.originalname,
        mimetype: file.mimetype,
        extension: ext || "none",
      });
      cb(null, true);
    } else {
      logger.warn("File validation failed", {
        filename: file.originalname,
        mimetype: file.mimetype || "not provided",
        normalizedMime,
        extension: ext || "none",
      });
      cb(new Error(`Only PDF and TXT files are allowed. Received: mimetype="${file.mimetype || "unknown"}", extension="${ext || "none"}"`));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

/**
 * Multer error handler middleware
 */
function handleMulterError(err: any, req: Request, res: Response, next: NextFunction) {
  if (err instanceof multer.MulterError) {
    logger.warn("Multer error", { error: err.message, code: err.code });
    if (err.code === "LIMIT_FILE_SIZE") {
      return next(new ValidationError("File size exceeds 10MB limit"));
    }
    if (err.code === "LIMIT_FILE_COUNT") {
      return next(new ValidationError("Too many files uploaded"));
    }
    return next(new ValidationError(`File upload error: ${err.message}`));
  }
  if (err) {
    logger.warn("File upload validation error", { error: err.message });
    return next(new ValidationError(err.message));
  }
  next();
}

/**
 * POST /api/upload
 * Upload resume and job description
 */
router.post(
  "/",
  upload.fields([
    { name: "resume", maxCount: 1 },
    { name: "jobDescription", maxCount: 1 },
  ]),
  handleMulterError,
  asyncHandler(async (req: Request, res: Response) => {
    const startTime = Date.now();
    logger.info("Processing file upload");

    const files = req.files as {
      resume?: Express.Multer.File[];
      jobDescription?: Express.Multer.File[];
    };

    // Validate files
    if (!files.resume || files.resume.length === 0) {
      logger.warn("Upload validation failed: missing resume file");
      throw new ValidationError("Resume file is required");
    }

    if (!files.jobDescription || files.jobDescription.length === 0) {
      logger.warn("Upload validation failed: missing job description file");
      throw new ValidationError("Job description file is required");
    }

    const resumeFile = files.resume[0];
    const jdFile = files.jobDescription[0];

    // Verify files exist
    if (!resumeFile.path || !fs.existsSync(resumeFile.path)) {
      logger.error("Resume file path invalid", new Error("File not found"), {
        path: resumeFile.path,
        uploadsDir,
      });
      throw new ValidationError("Resume file was not uploaded correctly");
    }

    if (!jdFile.path || !fs.existsSync(jdFile.path)) {
      logger.error("Job description file path invalid", new Error("File not found"), {
        path: jdFile.path,
        uploadsDir,
      });
      throw new ValidationError("Job description file was not uploaded correctly");
    }

    logger.info("Files received", {
      resume: {
        filename: resumeFile.originalname,
        size: resumeFile.size,
        mimetype: resumeFile.mimetype,
        path: resumeFile.path,
      },
      jobDescription: {
        filename: jdFile.originalname,
        size: jdFile.size,
        mimetype: jdFile.mimetype,
        path: jdFile.path,
      },
    });

    try {
      // Process files: extract text, chunk, embed, and calculate score
      logger.info("Starting document processing");
      // Pass mimetypes to help with file type detection (multer saves files without extensions)
      const result = await processResumeAndJD(files, {
        resumeMimetype: resumeFile.mimetype,
        jdMimetype: jdFile.mimetype,
      });
      logger.info("Document processing completed", {
        sessionId: result.sessionId,
        score: result.score,
        processingTime: `${Date.now() - startTime}ms`,
      });

      // Create session for chat
      logger.debug("Creating session", { sessionId: result.sessionId });
      const resumeText = await extractText(resumeFile.path, resumeFile.mimetype);
      const jdText = await extractText(jdFile.path, jdFile.mimetype);
      createSession(result.sessionId, resumeText, jdText);
      logger.info("Session created successfully", { sessionId: result.sessionId });

      res.json(result);
    } catch (error) {
      logger.error("Error processing files", error instanceof Error ? error : new Error(String(error)), {
        resumePath: resumeFile.path,
        jdPath: jdFile.path,
      });

      // Re-throw as ExternalServiceError if it's a service error
      if (error instanceof Error) {
        if (error.message.includes("OpenAI") || error.message.includes("API")) {
          throw new ExternalServiceError(
            "Failed to process documents. External service error.",
            "OpenAI",
            { originalError: error.message }
          );
        }
      }

      throw error;
    }
  })
);

export default router;
