import dotenv from "dotenv";
dotenv.config();

import app from "./app";
import { logger } from "./utils/logger";

const PORT = Number(process.env.PORT) || 8082;

// Validate environment variables
if (!process.env.OPENAI_API_KEY) {
  logger.error("OPENAI_API_KEY is not set in environment variables");
  process.exit(1);
}

const server = app.listen(PORT, () => {
  logger.info("Server started successfully", {
    port: PORT,
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

server.on("error", (err) => {
  logger.error("Server failed to start", err, {
    port: PORT,
  });
  process.exit(1);
});

// Handle uncaught exceptions
process.on("uncaughtException", (err) => {
  logger.error("Uncaught Exception", err, {
    type: "uncaughtException",
  });
  process.exit(1);
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled Rejection", reason instanceof Error ? reason : new Error(String(reason)), {
    type: "unhandledRejection",
    reason: String(reason),
  });
  process.exit(1);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  logger.info("SIGTERM signal received: closing HTTP server");
  server.close(() => {
    logger.info("HTTP server closed");
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  logger.info("SIGINT signal received: closing HTTP server");
  server.close(() => {
    logger.info("HTTP server closed");
    process.exit(0);
  });
});