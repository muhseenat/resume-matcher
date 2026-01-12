/**
 * Chat Route - Implements RAG-based chat with session management
 * Full RAG flow:
 * 1. Convert question to embedding
 * 2. Retrieve top relevant resume chunks
 * 3. Pass retrieved context + question to LLM
 * 4. Generate grounded answer
 */

import { Router, Request, Response } from "express";
import OpenAI from "openai";
import { getRelevantChunks } from "../services/rag.service";
import { ChatMessage } from "../types/session";
import { getSession, addMessageToSession, getChatHistory } from "../services/session.service";
import { ValidationError, NotFoundError, ExternalServiceError } from "../utils/errors";
import { logger } from "../utils/logger";
import { asyncHandler } from "../middleware/errorHandler";

const router = Router();

// Initialize OpenAI client with error handling
let openai: OpenAI;
try {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set in environment variables");
  }
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  logger.info("OpenAI client initialized");
} catch (error) {
  logger.error("Failed to initialize OpenAI client", error instanceof Error ? error : new Error(String(error)));
  throw error;
}

/**
 * POST /api/chat
 * RAG-based chat endpoint
 */
router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const startTime = Date.now();
    const { sessionId, message } = req.body;

    // Validate input
    if (!sessionId || !message) {
      logger.warn("Chat request validation failed", {
        hasSessionId: !!sessionId,
        hasMessage: !!message,
      });
      throw new ValidationError("sessionId and message are required");
    }

    if (typeof message !== "string" || message.trim().length === 0) {
      logger.warn("Chat request validation failed: empty message");
      throw new ValidationError("Message cannot be empty");
    }

    logger.info("Processing chat request", {
      sessionId,
      messageLength: message.length,
    });

    // Get session
    const session = getSession(sessionId);
    if (!session) {
      logger.warn("Session not found", { sessionId });
      throw new NotFoundError(
        "Session not found. Please upload resume and job description first.",
        { sessionId }
      );
    }

    // Add user message to history
    const userMessage: ChatMessage = {
      role: "user",
      content: message.trim(),
      timestamp: new Date(),
    };
    addMessageToSession(sessionId, userMessage);
    logger.debug("User message added to session", { sessionId });

    try {
      // RAG Flow:
      // 1. Convert question to embedding and retrieve relevant chunks
      logger.debug("Retrieving relevant chunks", { sessionId });
      const relevantChunks = await getRelevantChunks(sessionId, message, 5);
      logger.info("Chunks retrieved", {
        sessionId,
        chunkCount: relevantChunks.length,
      });

      // 2. Build context from retrieved chunks
      const context = relevantChunks.length > 0
        ? relevantChunks.join("\n\n---\n\n")
        : "";

      if (relevantChunks.length === 0) {
        logger.warn("No relevant chunks found for query", { sessionId });
      }

      // 3. Build messages for LLM with context
      const systemPrompt = `You are a resume screening assistant. Answer questions based ONLY on the resume information provided in the context below. 

If the information is not found in the resume context, respond with: "This information is not found in the resume."

Be concise and factual. Do not make up information.`;

      const userPrompt = context
        ? `Context from resume:\n${context}\n\nQuestion: ${message}`
        : `Question: ${message}\n\nNote: No relevant resume context found.`;

      // Build conversation history for context awareness
      const conversationHistory = session.chatHistory
        .slice(-10) // Keep last 10 messages for context
        .map((msg) => ({
          role: msg.role,
          content: msg.content,
        }));

      logger.debug("Calling OpenAI API", {
        sessionId,
        historyLength: conversationHistory.length,
        contextLength: context.length,
      });

      // 4. Generate answer using LLM
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          ...conversationHistory.slice(0, -1), // All but the last (current) user message
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3,
      });

      const answer = completion.choices[0].message.content || "I couldn't generate a response.";

      logger.info("OpenAI response received", {
        sessionId,
        answerLength: answer.length,
        processingTime: `${Date.now() - startTime}ms`,
      });

      // Add assistant response to history
      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: answer,
        timestamp: new Date(),
      };
      addMessageToSession(sessionId, assistantMessage);

      res.json({
        answer,
        sessionId,
      });
    } catch (error) {
      logger.error("Error in RAG chat flow", error instanceof Error ? error : new Error(String(error)), {
        sessionId,
      });

      // Handle OpenAI API errors
      if (error instanceof Error) {
        if (error.message.includes("OpenAI") || error.message.includes("API")) {
          throw new ExternalServiceError(
            "Failed to generate response. External service error.",
            "OpenAI",
            { originalError: error.message }
          );
        }
      }

      throw error;
    }
  })
);

/**
 * GET /api/chat/history/:sessionId
 * Get chat history for a session
 */
router.get(
  "/history/:sessionId",
  asyncHandler(async (req: Request, res: Response) => {
    const { sessionId } = req.params;

    if (!sessionId) {
      logger.warn("Chat history request validation failed: missing sessionId");
      throw new ValidationError("sessionId is required");
    }

    logger.debug("Fetching chat history", { sessionId });

    const session = getSession(sessionId);
    if (!session) {
      logger.warn("Session not found for history request", { sessionId });
      throw new NotFoundError("Session not found", { sessionId });
    }

    const chatHistory = getChatHistory(sessionId);
    logger.info("Chat history retrieved", {
      sessionId,
      messageCount: chatHistory.length,
    });

    res.json({
      sessionId,
      chatHistory,
    });
  })
);

export default router;
