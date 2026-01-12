/**
 * Service for calculating match score between resume and job description
 * Uses LLM to analyze and provide structured assessment
 */

import OpenAI from "openai";
import { logger } from "../utils/logger";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface MatchScoreResult {
  score: number; // 0-100
  strengths: string[];
  gaps: string[];
  assessment: string;
}

/**
 * Calculate match score using LLM analysis
 * Returns structured JSON with score, strengths, gaps, and assessment
 */
export async function calculateMatchScore(
  resumeText: string,
  jobDescriptionText: string
): Promise<MatchScoreResult> {
  const startTime = Date.now();
  logger.info("Calculating match score", {
    resumeLength: resumeText.length,
    jdLength: jobDescriptionText.length,
  });

  const prompt = `You are an expert resume screening assistant. Analyze the match between a resume and a job description.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescriptionText}

Analyze the match and return a JSON object with the following structure:
{
  "score": <number between 0 and 100>,
  "strengths": [<array of strings describing key strengths and matches>],
  "gaps": [<array of strings describing missing skills or qualifications>],
  "assessment": "<a brief overall assessment in 2-3 sentences>"
}

Be specific and factual. Base your analysis only on the information provided.
Return ONLY valid JSON, no additional text.`;

  try {
    logger.debug("Calling OpenAI API for match scoring");
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a resume screening assistant. Always return valid JSON only, no markdown formatting, no code blocks.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.3,
      response_format: { type: "json_object" },
    });

    const responseText = completion.choices[0].message.content;
    if (!responseText) {
      logger.error("Empty response from OpenAI");
      throw new Error("Empty response from OpenAI");
    }

    // Parse JSON response
    const result = JSON.parse(responseText) as MatchScoreResult;

    // Validate and normalize the result
    const normalizedResult = {
      score: Math.max(0, Math.min(100, result.score || 0)),
      strengths: Array.isArray(result.strengths) ? result.strengths : [],
      gaps: Array.isArray(result.gaps) ? result.gaps : [],
      assessment: result.assessment || "Assessment not available",
    };

    logger.info("Match score calculated successfully", {
      score: normalizedResult.score,
      strengthsCount: normalizedResult.strengths.length,
      gapsCount: normalizedResult.gaps.length,
      processingTime: `${Date.now() - startTime}ms`,
    });

    return normalizedResult;
  } catch (error) {
    logger.error("Error calculating match score", error instanceof Error ? error : new Error(String(error)));

    // Fallback response
    const fallbackResult = {
      score: 0,
      strengths: [],
      gaps: ["Error analyzing match"],
      assessment: "Unable to analyze the match at this time.",
    };

    logger.warn("Returning fallback match score result");
    return fallbackResult;
  }
}

