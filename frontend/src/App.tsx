import { useState } from 'react'
import UploadSection from './components/UploadSection'
import MatchScoreDisplay from './components/MatchScoreDisplay'
import ChatInterface from './components/ChatInterface'
import './App.css'

interface MatchResult {
  sessionId: string
  score: number
  strengths: string[]
  gaps: string[]
  assessment: string
}

function App() {
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleUpload = async (resumeFile: File, jobDescriptionFile: File) => {
    setLoading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('resume', resumeFile)
      formData.append('jobDescription', jobDescriptionFile)

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Upload failed')
      }

      const result: MatchResult = await response.json()
      setMatchResult(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      setMatchResult(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <header className="header">
        <h1>AI-Powered Resume Screening</h1>
        <p>Upload your resume and job description to get instant match analysis</p>
      </header>

      <div className="container">
        <h2 className="section-title">Upload Documents</h2>
        <UploadSection onUpload={handleUpload} loading={loading} />
        {error && <div className="error">{error}</div>}
      </div>

      {matchResult && (
        <>
          <div className="container">
            <h2 className="section-title">Match Analysis</h2>
            <MatchScoreDisplay result={matchResult} />
          </div>

          <div className="container">
            <h2 className="section-title">Ask Questions About the Resume</h2>
            <ChatInterface sessionId={matchResult.sessionId} />
          </div>
        </>
      )}
    </div>
  )
}

export default App

