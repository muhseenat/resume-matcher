/**
 * Session Service - Manages chat sessions and history
 */

import { Session, ChatMessage } from "../types/session";
import { logger } from "../utils/logger";

// In-memory session storage (in production, use Redis or database)
const sessions: Map<string, Session> = new Map();

/**
 * Get a session by ID
 */
export function getSession(sessionId: string): Session | null {
  const session = sessions.get(sessionId) || null;
  if (!session) {
    logger.debug("Session not found", { sessionId });
  }
  return session;
}

/**
 * Create a new session
 */
export function createSession(
  sessionId: string,
  resumeText: string,
  jobDescriptionText: string
): Session {
  logger.debug("Creating new session", {
    sessionId,
    resumeLength: resumeText.length,
    jdLength: jobDescriptionText.length,
  });

  const session: Session = {
    sessionId,
    resumeText,
    jobDescriptionText,
    chatHistory: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  sessions.set(sessionId, session);

  logger.info("Session created", {
    sessionId,
    totalSessions: sessions.size,
  });

  return session;
}

/**
 * Add message to session history
 */
export function addMessageToSession(sessionId: string, message: ChatMessage): void {
  const session = sessions.get(sessionId);
  if (session) {
    session.chatHistory.push(message);
    session.updatedAt = new Date();

    logger.debug("Message added to session", {
      sessionId,
      role: message.role,
      messageLength: message.content.length,
      totalMessages: session.chatHistory.length,
    });
  } else {
    logger.warn("Attempted to add message to non-existent session", { sessionId });
  }
}

/**
 * Get chat history for a session
 */
export function getChatHistory(sessionId: string): ChatMessage[] {
  const session = sessions.get(sessionId);
  const history = session ? session.chatHistory : [];

  logger.debug("Retrieved chat history", {
    sessionId,
    messageCount: history.length,
  });

  return history;
}

