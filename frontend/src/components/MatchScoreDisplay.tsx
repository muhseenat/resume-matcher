interface MatchScoreDisplayProps {
  result: {
    score: number
    strengths: string[]
    gaps: string[]
    assessment: string
  }
}

export default function MatchScoreDisplay({ result }: MatchScoreDisplayProps) {
  const scorePercent = result.score

  return (
    <div className="match-score-container">
      <div
        className="score-circle"
        style={{ '--score-percent': `${scorePercent}%` } as React.CSSProperties}
      >
        <div className="score-value">
          {result.score}%
        </div>
      </div>
      <div className="score-label">Match Score</div>

      <div className="strengths-gaps">
        <div className="strengths-list">
          <h3>✅ Strengths</h3>
          {result.strengths.length > 0 ? (
            <ul>
              {result.strengths.map((strength, idx) => (
                <li key={idx}>{strength}</li>
              ))}
            </ul>
          ) : (
            <p>No specific strengths identified.</p>
          )}
        </div>

        <div className="gaps-list">
          <h3>⚠️ Missing Skills / Gaps</h3>
          {result.gaps.length > 0 ? (
            <ul>
              {result.gaps.map((gap, idx) => (
                <li key={idx}>{gap}</li>
              ))}
            </ul>
          ) : (
            <p>No significant gaps identified.</p>
          )}
        </div>
      </div>

      <div className="assessment">
        <h3>📊 Overall Assessment</h3>
        <p>{result.assessment}</p>
      </div>
    </div>
  )
}

