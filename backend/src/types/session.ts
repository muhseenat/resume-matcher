/**
 * Session management types for chat context
 */

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export interface Session {
  sessionId: string;
  resumeText: string;
  jobDescriptionText: string;
  chatHistory: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

