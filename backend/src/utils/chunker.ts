/**
 * Utility to chunk resume text into meaningful sections:
 * - Skills
 * - Experience
 * - Education
 * - Projects
 */

export interface ResumeChunk {
  section: string;
  text: string;
}

/**
 * Chunk resume text into structured sections
 * Uses pattern matching to identify sections
 */
export function chunkResume(resumeText: string): ResumeChunk[] {
  const chunks: ResumeChunk[] = [];
  const text = resumeText.trim();

  // Normalize text for better matching
  const normalizedText = text.toLowerCase();

  // Define section patterns (case-insensitive)
  const sectionPatterns = [
    {
      name: "Skills",
      patterns: [
        /^(skills|technical skills|core competencies|technologies|tools|programming languages)/im,
        /^skills\s*:?/im,
      ],
    },
    {
      name: "Experience",
      patterns: [
        /^(work experience|professional experience|employment|experience|career history)/im,
        /^experience\s*:?/im,
      ],
    },
    {
      name: "Education",
      patterns: [
        /^(education|academic background|qualifications|degrees)/im,
        /^education\s*:?/im,
      ],
    },
    {
      name: "Projects",
      patterns: [
        /^(projects|personal projects|key projects|notable projects)/im,
        /^projects\s*:?/im,
      ],
    },
  ];

  // Split text by common delimiters (newlines, section headers)
  const lines = text.split(/\n+/);
  let currentSection = "Other";
  let currentText: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Check if this line matches a section header
    let matchedSection: string | null = null;
    for (const section of sectionPatterns) {
      for (const pattern of section.patterns) {
        if (pattern.test(line)) {
          matchedSection = section.name;
          break;
        }
      }
      if (matchedSection) break;
    }

    if (matchedSection) {
      // Save previous section if it has content
      if (currentText.length > 0) {
        chunks.push({
          section: currentSection,
          text: currentText.join("\n").trim(),
        });
      }
      // Start new section
      currentSection = matchedSection;
      currentText = [line];
    } else {
      // Continue current section
      currentText.push(line);
    }
  }

  // Add the last section
  if (currentText.length > 0) {
    chunks.push({
      section: currentSection,
      text: currentText.join("\n").trim(),
    });
  }

  // If no sections were found, chunk by paragraphs
  if (chunks.length === 0 || (chunks.length === 1 && chunks[0].section === "Other")) {
    const paragraphs = text.split(/\n\s*\n+/).filter((p) => p.trim().length > 50);
    return paragraphs.map((para, idx) => ({
      section: `Section ${idx + 1}`,
      text: para.trim(),
    }));
  }

  // Filter out very short chunks (likely false positives)
  return chunks.filter((chunk) => chunk.text.length > 20);
}

/**
 * Split long text into smaller chunks with overlap
 * Useful for very long sections
 */
export function splitIntoChunks(
  text: string,
  maxChunkSize: number = 1000,
  overlap: number = 200
): string[] {
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = start + maxChunkSize;
    if (end >= text.length) {
      chunks.push(text.slice(start));
      break;
    }

    // Try to break at sentence boundary
    const lastPeriod = text.lastIndexOf(".", end);
    const lastNewline = text.lastIndexOf("\n", end);
    const breakPoint = Math.max(lastPeriod, lastNewline);

    if (breakPoint > start) {
      end = breakPoint + 1;
    }

    chunks.push(text.slice(start, end).trim());
    start = end - overlap; // Overlap for context
  }

  return chunks.filter((chunk) => chunk.length > 0);
}

