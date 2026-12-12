import { NextResponse } from 'next/server';

interface CandidateInput {
  id: string;
  name: string;
  role?: string | null;
  skills?: string[] | string | null;
  ai_score?: number | null;
  ats_match_score?: number | null;
  ai_feedback?: string | null;
}

export async function POST(req: Request) {
  try {
    const { jd, candidates } = (await req.json()) as {
      jd: string;
      candidates: CandidateInput[];
    };

    if (!jd || !jd.trim() || !Array.isArray(candidates) || candidates.length === 0) {
      return NextResponse.json(
        { error: 'Please provide a job description and at least one candidate.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured.' },
        { status: 500 }
      );
    }

    const compactCandidates = candidates.slice(0, 40).map((c) => ({
      id: c.id,
      name: c.name,
      role: c.role || 'N/A',
      skills: c.skills || 'N/A',
      ai_score: c.ai_score ?? c.ats_match_score ?? 'N/A',
      summary: c.ai_feedback ? c.ai_feedback.slice(0, 220) : 'N/A',
    }));

    const prompt = `You are an expert technical recruiter. Rank the following candidates against this Job Description (JD).

JOB DESCRIPTION:
"""
${jd.slice(0, 3000)}
"""

CANDIDATES (JSON):
${JSON.stringify(compactCandidates)}

Return ONLY a valid JSON array (no markdown fences, no extra text) sorted from highest match to lowest match, with up to 10 best candidates in this exact format:
[
  {
    "id": "candidate_id_from_input",
    "matchScore": 92,
    "reason": "One concise sentence explaining why they fit this JD."
  }
]`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await res.json();
    const rawText: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '[]';

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const matches = JSON.parse(cleaned);
    return NextResponse.json({ matches: Array.isArray(matches) ? matches : [] });
  } catch {
    return NextResponse.json(
      { error: 'Failed to match candidates against JD.' },
      { status: 500 }
    );
  }
}