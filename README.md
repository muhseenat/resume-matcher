# AI-Powered Resume Screening Application

A production-ready Resume Screening application using RAG (Retrieval-Augmented Generation) to analyze resumes against job descriptions and provide intelligent chat-based queries.

## Features

- **File Upload**: Upload resume and job description (PDF or TXT)
- **Intelligent Matching**: LLM-based match scoring (0-100%) with strengths and gaps analysis
- **RAG Chat**: Ask questions about the resume with context-aware responses
- **Session Management**: Maintain conversation history per session

## Tech Stack

### Backend
- Node.js 18+
- Express.js
- TypeScript
- OpenAI API
- pdf-parse
- In-memory vector store

### Frontend
- React 18
- TypeScript
- Vite
- Fetch API
- CSS (no UI library)

## Setup

### Backend

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```bash
cp .env.example .env
```

4. Add your OpenAI API key to `.env`:
```
OPENAI_API_KEY=your_api_key_here
```

5. Start the backend server:
```bash
npm run dev
```

The backend will run on `http://localhost:8081`

### Frontend

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

## Project Structure

```
rag-backend/
├── backend/
│   ├── src/
│   │   ├── server.ts              # Server entry point
│   │   ├── app.ts                 # Express app configuration
│   │   ├── routes/
│   │   │   ├── upload.routes.ts   # File upload endpoint
│   │   │   └── chat.route.ts      # RAG chat endpoint
│   │   ├── services/
│   │   │   ├── pdf.service.ts     # PDF/TXT text extraction
│   │   │   ├── embedding.service.ts  # OpenAI embeddings
│   │   │   ├── rag.service.ts     # RAG processing logic
│   │   │   ├── scoring.service.ts # Match score calculation
│   │   │   └── session.service.ts # Session management
│   │   ├── utils/
│   │   │   ├── chunker.ts         # Resume chunking logic
│   │   │   └── vectorStore.ts     # In-memory vector store
│   │   └── types/
│   │       └── session.ts         # TypeScript types
│   ├── uploads/                   # Uploaded files storage
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── App.tsx            # Main app component
│   │   ├── components/
│   │   │   ├── UploadSection.tsx
│   │   │   ├── MatchScoreDisplay.tsx
│   │   │   └── ChatInterface.tsx
│   │   └── main.tsx
│   └── package.json
└── README.md
```

## API Endpoints

### POST `/api/upload`
Upload resume and job description files.

**Request:**
- Form data with fields: `resume` and `jobDescription`
- Files must be PDF or TXT

**Response:**
```json
{
  "sessionId": "uuid",
  "score": 85,
  "strengths": ["Node.js", "TypeScript", "API Development"],
  "gaps": ["GraphQL", "Docker"],
  "assessment": "Strong candidate with relevant experience..."
}
```

### POST `/api/chat`
Send a chat message about the resume.

**Request:**
```json
{
  "sessionId": "uuid",
  "message": "What skills does the candidate have?"
}
```

**Response:**
```json
{
  "answer": "The candidate has experience with...",
  "sessionId": "uuid"
}
```

### GET `/api/chat/history/:sessionId`
Get chat history for a session.

**Response:**
```json
{
  "sessionId": "uuid",
  "chatHistory": [
    {
      "role": "user",
      "content": "What skills...",
      "timestamp": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

## How It Works

### Document Processing
1. Extract text from PDF/TXT files
2. Chunk resume into sections (Skills, Experience, Education, Projects)
3. Generate embeddings for each chunk using OpenAI
4. Store embeddings in in-memory vector store

### Match Scoring
1. Compare resume and job description using LLM
2. Calculate match score (0-100%)
3. Identify strengths and gaps
4. Generate overall assessment

### RAG Chat Flow
1. Convert user question to embedding
2. Retrieve top 5 most relevant resume chunks using cosine similarity
3. Pass retrieved context + question to LLM
4. Generate grounded answer based on resume content
5. If information not found, respond: "This information is not found in the resume."

## Important Notes

- The vector store is in-memory and will be cleared on server restart
- For production, consider using a persistent vector database (e.g., Chroma, Qdrant, Pinecone)
- Session storage is in-memory; use Redis or a database for production
- File uploads are stored in the `backend/uploads/` directory

## License

ISC

