import OpenAI from "openai";
import { logger } from "../utils/logger";
import { ExternalServiceError } from "../utils/errors";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function createEmbedding(text: string): Promise<number[]> {
  try {
    logger.debug("Creating embedding", { textLength: text.length });

    const embedding = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: text,
    });

    const embeddingVector = embedding.data[0].embedding;
    logger.debug("Embedding created successfully", {
      embeddingLength: embeddingVector.length,
    });

    return embeddingVector;
  } catch (error) {
    logger.error("Error creating embedding", error instanceof Error ? error : new Error(String(error)), {
      textLength: text.length,
    });

    if (error instanceof Error) {
      throw new ExternalServiceError(
        "Failed to create embedding. External service error.",
        "OpenAI",
        { originalError: error.message }
      );
    }

    throw error;
  }
}
