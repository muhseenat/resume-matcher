/**
 * In-memory vector store for storing resume chunks with embeddings
 * Uses cosine similarity for retrieval
 */

interface VectorDocument {
  id: string;
  text: string;
  embedding: number[];
  metadata?: {
    section?: string;
    [key: string]: any;
  };
}

class InMemoryVectorStore {
  private documents: Map<string, VectorDocument> = new Map();
  private sessionDocuments: Map<string, string[]> = new Map(); // sessionId -> documentIds[]

  /**
   * Calculate cosine similarity between two vectors
   */
  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) {
      throw new Error("Vectors must have the same length");
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }

    const denominator = Math.sqrt(normA) * Math.sqrt(normB);
    return denominator === 0 ? 0 : dotProduct / denominator;
  }

  /**
   * Add a document with its embedding to the store
   */
  addDocument(
    sessionId: string,
    text: string,
    embedding: number[],
    metadata?: Record<string, any>
  ): string {
    const docId = `${sessionId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const document: VectorDocument = {
      id: docId,
      text,
      embedding,
      metadata,
    };

    this.documents.set(docId, document);

    // Track documents per session
    if (!this.sessionDocuments.has(sessionId)) {
      this.sessionDocuments.set(sessionId, []);
    }
    this.sessionDocuments.get(sessionId)!.push(docId);

    return docId;
  }

  /**
   * Search for similar documents using cosine similarity
   * Returns top K most similar documents
   */
  search(
    queryEmbedding: number[],
    sessionId: string,
    topK: number = 5
  ): Array<{ text: string; score: number; metadata?: Record<string, any> }> {
    const sessionDocIds = this.sessionDocuments.get(sessionId) || [];
    const similarities: Array<{ text: string; score: number; metadata?: Record<string, any> }> = [];

    for (const docId of sessionDocIds) {
      const doc = this.documents.get(docId);
      if (!doc) continue;

      const similarity = this.cosineSimilarity(queryEmbedding, doc.embedding);
      similarities.push({
        text: doc.text,
        score: similarity,
        metadata: doc.metadata,
      });
    }

    // Sort by similarity score (descending) and return top K
    return similarities
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .filter((item) => item.score > 0.5); // Only return reasonably similar results
  }

  /**
   * Clear all documents for a session
   */
  clearSession(sessionId: string): void {
    const docIds = this.sessionDocuments.get(sessionId) || [];
    for (const docId of docIds) {
      this.documents.delete(docId);
    }
    this.sessionDocuments.delete(sessionId);
  }

  /**
   * Get all documents for a session (for debugging)
   */
  getSessionDocuments(sessionId: string): VectorDocument[] {
    const docIds = this.sessionDocuments.get(sessionId) || [];
    return docIds.map((id) => this.documents.get(id)!).filter(Boolean);
  }
}

// Export singleton instance
export const vectorStore = new InMemoryVectorStore();

