/**
 * RAG Service - Handles resume processing, chunking, and embedding storage
 */

import { extractText } from "./pdf.service";
import { createEmbedding } from "./embedding.service";
import { calculateMatchScore } from "./scoring.service";
import { chunkResume, splitIntoChunks } from "../utils/chunker";
import { vectorStore } from "../utils/vectorStore";
import { v4 as uuid } from "uuid";
import { logger } from "../utils/logger";

export interface ProcessResult {
  sessionId: string;
  score: number;
  strengths: string[];
  gaps: string[];
  assessment: string;
}

/**
 * Process resume and job description:
 * 1. Extract text from files
 * 2. Chunk resume into sections
 * 3. Generate embeddings for each chunk
 * 4. Store in vector store
 * 5. Calculate match score using LLM
 */
export async function processResumeAndJD(
  files: any,
  options?: { resumeMimetype?: string; jdMimetype?: string }
): Promise<ProcessResult> {
  const startTime = Date.now();
  logger.info("Starting RAG processing");

  try {
    // Extract text from files
    logger.debug("Extracting text from files");
    const resumeText = await extractText(files.resume[0].path, options?.resumeMimetype);
    const jobDescriptionText = await extractText(files.jobDescription[0].path, options?.jdMimetype);
    logger.info("Text extraction completed", {
      resumeLength: resumeText.length,
      jdLength: jobDescriptionText.length,
    });

    // Generate session ID
    const sessionId = uuid();
    logger.debug("Session ID generated", { sessionId });

    // Chunk resume into meaningful sections
    logger.debug("Chunking resume into sections");
    const resumeChunks = chunkResume(resumeText);
    logger.info("Resume chunked", {
      sessionId,
      chunkCount: resumeChunks.length,
      sections: resumeChunks.map((c) => c.section),
    });

    // Process each chunk: generate embeddings and store in vector store
    let totalSubChunks = 0;
    for (const chunk of resumeChunks) {
      // If chunk is too long, split it further
      const subChunks =
        chunk.text.length > 1000
          ? splitIntoChunks(chunk.text, 1000, 200)
          : [chunk.text];

      logger.debug("Processing chunk", {
        sessionId,
        section: chunk.section,
        subChunkCount: subChunks.length,
      });

      for (const subChunk of subChunks) {
        // Generate embedding for this chunk
        const embedding = await createEmbedding(subChunk);

        // Store in vector store with metadata
        vectorStore.addDocument(sessionId, subChunk, embedding, {
          section: chunk.section,
        });
        totalSubChunks++;
      }
    }

    logger.info("Embeddings generated and stored", {
      sessionId,
      totalChunks: totalSubChunks,
    });

    // Calculate match score using LLM
    logger.info("Calculating match score", { sessionId });
    const matchResult = await calculateMatchScore(resumeText, jobDescriptionText);
    logger.info("Match score calculated", {
      sessionId,
      score: matchResult.score,
      processingTime: `${Date.now() - startTime}ms`,
    });

    return {
      sessionId,
      score: matchResult.score,
      strengths: matchResult.strengths,
      gaps: matchResult.gaps,
      assessment: matchResult.assessment,
    };
  } catch (error) {
    logger.error("Error in RAG processing", error instanceof Error ? error : new Error(String(error)));
    throw error;
  }
}

/**
 * Get relevant resume chunks for a query (used in RAG chat)
 */
export async function getRelevantChunks(
  sessionId: string,
  query: string,
  topK: number = 5
): Promise<string[]> {
  logger.debug("Getting relevant chunks", { sessionId, queryLength: query.length, topK });

  try {
    // Generate embedding for the query
    const queryEmbedding = await createEmbedding(query);
    logger.debug("Query embedding generated", { sessionId });

    // Search for similar chunks
    const results = vectorStore.search(queryEmbedding, sessionId, topK);
    logger.info("Vector search completed", {
      sessionId,
      resultsFound: results.length,
      topK,
    });

    // Return the text of relevant chunks
    return results.map((result) => result.text);
  } catch (error) {
    logger.error("Error retrieving relevant chunks", error instanceof Error ? error : new Error(String(error)), {
      sessionId,
    });
    throw error;
  }
}
