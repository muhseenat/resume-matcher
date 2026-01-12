import { useState, useRef } from 'react'

interface UploadSectionProps {
  onUpload: (resumeFile: File, jobDescriptionFile: File) => void
  loading: boolean
}

export default function UploadSection({ onUpload, loading }: UploadSectionProps) {
  const [resumeFile, setResumeFile] = useState<File | null>(null)
  const [jobDescriptionFile, setJobDescriptionFile] = useState<File | null>(null)
  const [resumeDragActive, setResumeDragActive] = useState(false)
  const [jdDragActive, setJdDragActive] = useState(false)

  const resumeInputRef = useRef<HTMLInputElement>(null)
  const jdInputRef = useRef<HTMLInputElement>(null)

  const handleResumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setResumeFile(e.target.files[0])
    }
  }

  const handleJDChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setJobDescriptionFile(e.target.files[0])
    }
  }

  const handleResumeDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setResumeDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setResumeFile(e.dataTransfer.files[0])
    }
  }

  const handleJDDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setJdDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setJobDescriptionFile(e.dataTransfer.files[0])
    }
  }

  const handleSubmit = () => {
    if (resumeFile && jobDescriptionFile) {
      onUpload(resumeFile, jobDescriptionFile)
    }
  }

  return (
    <div>
      <div className="upload-section">
        <div
          className={`upload-box ${resumeDragActive ? 'dragover' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setResumeDragActive(true)
          }}
          onDragLeave={() => setResumeDragActive(false)}
          onDrop={handleResumeDrop}
        >
          <label htmlFor="resume-upload" className="upload-label">
            📄 Click to upload Resume
          </label>
          <input
            ref={resumeInputRef}
            id="resume-upload"
            type="file"
            accept=".pdf,.txt"
            onChange={handleResumeChange}
            disabled={loading}
          />
          <div className="file-info">
            {resumeFile ? (
              <div className="file-name">{resumeFile.name}</div>
            ) : (
              <div>PDF or TXT file</div>
            )}
          </div>
        </div>

        <div
          className={`upload-box ${jdDragActive ? 'dragover' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setJdDragActive(true)
          }}
          onDragLeave={() => setJdDragActive(false)}
          onDrop={handleJDDrop}
        >
          <label htmlFor="jd-upload" className="upload-label">
            📋 Click to upload Job Description
          </label>
          <input
            ref={jdInputRef}
            id="jd-upload"
            type="file"
            accept=".pdf,.txt"
            onChange={handleJDChange}
            disabled={loading}
          />
          <div className="file-info">
            {jobDescriptionFile ? (
              <div className="file-name">{jobDescriptionFile.name}</div>
            ) : (
              <div>PDF or TXT file</div>
            )}
          </div>
        </div>
      </div>

      <button
        className="upload-button"
        onClick={handleSubmit}
        disabled={!resumeFile || !jobDescriptionFile || loading}
      >
        {loading ? 'Processing...' : 'Analyze Match'}
      </button>
    </div>
  )
}

