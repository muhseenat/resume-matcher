# Architecture & Important Files

## Backend Architecture

### Core Services

#### `backend/src/services/rag.service.ts`
**Purpose**: Main RAG processing service that orchestrates the entire flow.

**Key Functions**:
- `processResumeAndJD()`: 
  - Extracts text from uploaded files
  - Chunks resume into sections (Skills, Experience, Education, Projects)
  - Generates embeddings for each chunk
  - Stores embeddings in vector store
  - Calculates match score using LLM
  - Returns session ID and match results

- `getRelevantChunks()`:
  - Converts query to embedding
  - Searches vector store for similar chunks
  - Returns top K relevant resume sections

**RAG Flow**:
1. Document → Text extraction
2. Text → Chunking (by sections)
3. Chunks → Embeddings (OpenAI)
4. Embeddings → Vector store
5. Query → Embedding → Similarity search → Context retrieval

---

#### `backend/src/services/scoring.service.ts`
**Purpose**: LLM-based match scoring between resume and job description.

**Key Function**:
- `calculateMatchScore()`:
  - Uses GPT-4o-mini to analyze match
  - Returns structured JSON with:
    - Score (0-100)
    - Strengths (array)
    - Gaps (array)
    - Assessment (string)

**Why LLM-based?**: Provides nuanced understanding beyond simple keyword matching.

---

#### `backend/src/utils/chunker.ts`
**Purpose**: Intelligent resume chunking into meaningful sections.

**Key Functions**:
- `chunkResume()`: 
  - Identifies sections using pattern matching
  - Sections: Skills, Experience, Education, Projects
  - Handles various resume formats
  - Falls back to paragraph-based chunking if sections not found

- `splitIntoChunks()`:
  - Splits long sections into smaller chunks (max 1000 chars)
  - Maintains overlap (200 chars) for context preservation

**Why chunking?**: 
- Enables precise retrieval of relevant information
- Improves RAG accuracy by matching specific sections

---

#### `backend/src/utils/vectorStore.ts`
**Purpose**: In-memory vector store for embeddings.

**Key Features**:
- `addDocument()`: Stores document with embedding and metadata
- `search()`: Cosine similarity search for top K documents
- Session-based isolation: Each session has its own document set
- `clearSession()`: Cleanup for session management

**Vector Operations**:
- Cosine similarity for semantic search
- Filters results by similarity threshold (>0.5)

**Why in-memory?**: 
- Simple, no external dependencies
- Fast for development
- For production: Use Chroma, Qdrant, or Pinecone

---

#### `backend/src/services/session.service.ts`
**Purpose**: Session management for chat context.

**Key Functions**:
- `createSession()`: Creates new session with resume/JD text
- `getSession()`: Retrieves session by ID
- `addMessageToSession()`: Adds message to chat history
- `getChatHistory()`: Returns conversation history

**Session Data**:
- Resume text
- Job description text
- Chat history (last 10 messages used for context)

---

#### `backend/src/routes/chat.route.ts`
**Purpose**: RAG chat endpoint with full RAG flow.

**RAG Chat Flow**:
1. **Query Embedding**: Convert user question to embedding
2. **Retrieval**: Search vector store for top 5 relevant chunks
3. **Context Building**: Combine retrieved chunks as context
4. **LLM Generation**: 
   - System prompt: "Answer based ONLY on resume context"
   - User prompt: Context + Question
   - Conversation history (last 10 messages) for context awareness
5. **Response**: Grounded answer or "This information is not found in the resume."

**Key Features**:
- Context-aware: Uses conversation history
- Grounded: Only answers from resume content
- Fallback: Handles missing information gracefully

---

#### `backend/src/routes/upload.routes.ts`
**Purpose**: File upload endpoint.

**Process**:
1. Validates files (PDF/TXT only)
2. Calls `processResumeAndJD()`
3. Creates session for chat
4. Returns match results with session ID

---

## Frontend Architecture

### Components

#### `frontend/src/App.tsx`
**Purpose**: Main application component.

**State Management**:
- `matchResult`: Stores match analysis results
- `loading`: Upload/processing state
- `error`: Error messages

**Flow**:
1. User uploads files → `handleUpload()`
2. Calls `/api/upload` → Gets match results
3. Displays `MatchScoreDisplay` and `ChatInterface`

---

#### `frontend/src/components/UploadSection.tsx`
**Purpose**: File upload UI with drag-and-drop.

**Features**:
- Drag-and-drop support
- File validation (PDF/TXT)
- Visual feedback
- Disabled state during processing

---

#### `frontend/src/components/MatchScoreDisplay.tsx`
**Purpose**: Visual display of match analysis.

**Displays**:
- Match score (circular progress indicator)
- Strengths list
- Gaps list
- Overall assessment

---

#### `frontend/src/components/ChatInterface.tsx`
**Purpose**: RAG chat interface.

**Features**:
- Loads chat history on mount
- Sends messages to `/api/chat`
- Displays conversation with timestamps
- Auto-scrolls to latest message
- Loading states

**Chat Flow**:
1. User types question
2. Sends to backend with sessionId
3. Backend performs RAG retrieval
4. Displays LLM response

---

## Data Flow

### Upload Flow
```
User uploads files
  ↓
UploadSection → POST /api/upload
  ↓
upload.routes.ts → processResumeAndJD()
  ↓
pdf.service.ts → Extract text
  ↓
chunker.ts → Chunk resume
  ↓
embedding.service.ts → Generate embeddings
  ↓
vectorStore.ts → Store embeddings
  ↓
scoring.service.ts → Calculate match score
  ↓
session.service.ts → Create session
  ↓
Return: { sessionId, score, strengths, gaps, assessment }
```

### Chat Flow
```
User asks question
  ↓
ChatInterface → POST /api/chat
  ↓
chat.route.ts → getRelevantChunks()
  ↓
embedding.service.ts → Query embedding
  ↓
vectorStore.ts → Search similar chunks
  ↓
chat.route.ts → Build context + LLM prompt
  ↓
OpenAI API → Generate answer
  ↓
session.service.ts → Save to history
  ↓
Return: { answer, sessionId }
```

---

## Key Design Decisions

1. **In-Memory Vector Store**: 
   - Simple for development
   - Easy to replace with persistent store

2. **Section-Based Chunking**:
   - More meaningful than fixed-size chunks
   - Better retrieval accuracy

3. **LLM-Based Scoring**:
   - Nuanced understanding
   - Identifies strengths and gaps intelligently

4. **Session-Based Isolation**:
   - Each upload creates a new session
   - Prevents cross-contamination between analyses

5. **Context-Aware Chat**:
   - Maintains conversation history
   - Answers respect prior questions

6. **Grounded Responses**:
   - Only answers from resume content
   - Prevents hallucination

---

## Production Considerations

1. **Vector Store**: Replace with Chroma, Qdrant, or Pinecone
2. **Session Storage**: Use Redis or database
3. **File Storage**: Use cloud storage (S3, etc.)
4. **Error Handling**: Add retry logic, rate limiting
5. **Caching**: Cache embeddings for repeated queries
6. **Monitoring**: Add logging and metrics
7. **Security**: Add authentication, file validation, size limits

