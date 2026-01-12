/**
 * Request logging middleware
 * Logs all incoming requests with method, path, status, and duration
 */

import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger";

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();
  const { method, path, query, body } = req;

  // Log request start
  logger.info("Incoming request", {
    method,
    path,
    query: Object.keys(query).length > 0 ? query : undefined,
    // Don't log full body for file uploads or large payloads
    bodySize: body ? JSON.stringify(body).length : 0,
  });

  // Capture response finish
  res.on("finish", () => {
    const duration = Date.now() - startTime;
    const { statusCode } = res;

    const logContext: Record<string, any> = {
      method,
      path,
      statusCode,
      duration: `${duration}ms`,
    };

    if (statusCode >= 400) {
      logger.warn("Request completed with error", logContext);
    } else {
      logger.info("Request completed", logContext);
    }
  });

  next();
}

