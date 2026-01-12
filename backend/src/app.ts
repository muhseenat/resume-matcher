import express from "express";
import cors from "cors";

import uploadRoutes from "./routes/upload.routes";
import chatRoutes from "./routes/chat.route";
import { requestLogger } from "./middleware/requestLogger";
import { errorHandler } from "./middleware/errorHandler";
import { logger } from "./utils/logger";

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" })); // Limit JSON payload size
app.use(requestLogger); // Request logging

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API Routes
app.use("/api/upload", uploadRoutes);
app.use("/api/chat", chatRoutes);

// 404 handler
app.use((req, res) => {
  logger.warn("Route not found", {
    method: req.method,
    path: req.path,
  });
  res.status(404).json({
    error: "Route not found",
    path: req.path,
  });
});

// Global error handler (must be last)
app.use(errorHandler);

export default app;
