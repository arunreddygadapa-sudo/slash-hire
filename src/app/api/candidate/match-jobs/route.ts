import { NextResponse } from 'next/server';

interface JobInput {
  id: string;
  title: string;
  required_skills?: string[] | null;
  description?: string | null;
}

export async function POST(req: Request) {
  try {
    const { candidateSkills, jobs } = (await req.json()) as {
      candidateSkills: string[];
      jobs: JobInput[];
    };

    if (!Array.isArray(candidateSkills) || candidateSkills.length === 0 || !Array.isArray(jobs) || jobs.length === 0) {
      return NextResponse.json(
        { error: 'Please add at least one skill to calculate AI job matches.' },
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

    const compactJobs = jobs.slice(0, 20).map((j) => ({
      id: j.id,
      title: j.title,
      required_skills: j.required_skills || [],
      description: j.description ? j.description.slice(0, 300) : '',
    }));

    const prompt = `You are a career coach and ATS engine. Compare the candidate's skills against each open job.

CANDIDATE SKILLS:
${JSON.stringify(candidateSkills)}

OPEN JOBS:
${JSON.stringify(compactJobs)}

Return ONLY a valid JSON array (no markdown fences, no extra text) with one object per job in this exact format:
[
  {
    "jobId": "job_id_from_input",
    "matchScore": 86,
    "matchedSkills": ["React", "Next.js"],
    "missingSkills": ["Docker"],
    "tip": "Highlight your deployment experience during the AI screening to bridge the Docker gap."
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
      { error: 'Failed to calculate AI match scores.' },
      { status: 500 }
    );
  }
}