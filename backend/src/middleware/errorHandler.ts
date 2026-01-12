/**
 * Global error handling middleware
 * Handles all errors and returns appropriate responses
 */

import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/errors";
import { logger } from "../utils/logger";

export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Log the error
  if (err instanceof AppError) {
    logger.error("Application error", err, {
      statusCode: err.statusCode,
      path: req.path,
      method: req.method,
      context: err.context,
    });

    res.status(err.statusCode).json({
      error: err.message,
      ...(err.context && { details: err.context }),
    });
  } else {
    // Unexpected error
    logger.error("Unexpected error", err, {
      path: req.path,
      method: req.method,
      body: req.body,
    });

    // Don't expose internal error details in production
    const isDevelopment = process.env.NODE_ENV !== "production";
    res.status(500).json({
      error: "Internal server error",
      ...(isDevelopment && {
        message: err.message,
        stack: err.stack,
      }),
    });
  }
}

/**
 * Async error wrapper to catch errors in async route handlers
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

