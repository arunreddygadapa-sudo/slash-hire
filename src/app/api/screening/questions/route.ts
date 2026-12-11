import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: Request) {
  try {
    const { screeningId } = (await req.json()) as { screeningId: string };

    // 1. Load screening session
    const { data: screening, error: sErr } = await supabase
      .from('ai_screenings')
      .select('*')
      .eq('id', screeningId)
      .single();

    if (sErr || !screening) {
      return NextResponse.json({ error: 'Screening not found' }, { status: 404 });
    }

    // Return cached questions if already generated (prevents regenerating on refresh)
    if (Array.isArray(screening.questions) && screening.questions.length >= 4) {
      return NextResponse.json({ questions: screening.questions });
    }

    // 2. Load Job (JD + required skills) and Application (resume_url)
    const [jobRes, appRes, profileRes] = await Promise.all([
      supabase
        .from('jobs')
        .select('title, description, required_skills')
        .eq('id', screening.job_id)
        .single(),
      supabase
        .from('applications')
        .select('candidate_name, resume_url')
        .eq('id', screening.application_id)
        .single(),
      supabase
        .from('candidate_profiles')
        .select('skills')
        .eq('email', screening.candidate_email)
        .single(),
    ]);

    const job = jobRes.data;
    const app = appRes.data;
    const candidateSkills: string[] = profileRes.data?.skills || [];

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    let generatedQuestions: string[] = [];
    const apiKey = process.env.GEMINI_API_KEY;

    // 3. Use Gemini 2.5 Flash to read the actual Resume PDF + JD
    if (apiKey) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const parts: any[] = [];

        // Attach the candidate's PDF resume if available
        if (app?.resume_url) {
          const pdfRes = await fetch(app.resume_url);
          if (pdfRes.ok) {
            const pdfBuffer = await pdfRes.arrayBuffer();
            const base64Pdf = Buffer.from(pdfBuffer).toString('base64');
            parts.push({
              inline_data: {
                mime_type: 'application/pdf',
                data: base64Pdf,
              },
            });
          }
        }

        const prompt = `You are a senior technical interviewer conducting a Round 1 Video AI Screening.

Job Title: ${job.title}
Required Skills: ${(job.required_skills || []).join(', ')}
Job Description:
${job.description}

Candidate Name: ${app?.candidate_name || 'Candidate'}
Candidate Listed Skills: ${candidateSkills.join(', ')}

Task:
Generate exactly 4 concise, spoken-friendly technical interview questions:
- Questions 1 and 2 MUST reference specific projects, roles, or tools found in the candidate's attached resume PDF and connect them to this job.
- Questions 3 and 4 MUST test core technical requirements and real-world scenarios directly from the Job Description and Required Skills.

Return ONLY a valid JSON array of 4 strings (no markdown, no backticks, no numbering). Example:
["Question 1...", "Question 2...", "Question 3...", "Question 4..."]`;

        parts.push({ text: prompt });

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts }] }),
          }
        );

        if (geminiRes.ok) {
          const geminiData = await geminiRes.json();
          const rawText =
            geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const cleaned = rawText.replace(/```json|```/g, '').trim();
          const parsed = JSON.parse(cleaned);
          if (Array.isArray(parsed) && parsed.length > 0) {
            generatedQuestions = parsed.slice(0, 4).map(String);
          }
        }
      } catch {
        // Fall through to structured fallback below
      }
    }

    // 4. Fallback if GEMINI_API_KEY is not set yet
    if (generatedQuestions.length === 0) {
      const jdSkill1 = job.required_skills?.[0] || job.title;
      const jdSkill2 = job.required_skills?.[1] || 'architecture and debugging';
      const resumeSkill = candidateSkills[0] || jdSkill1;

      generatedQuestions = [
        `Looking at your resume, walk me through a key project where you used ${resumeSkill} and explain the toughest technical challenge you solved.`,
        `How does your past hands-on experience align with our ${job.title} responsibilities described in the job posting?`,
        `This role heavily relies on ${jdSkill1}—how do you ensure code quality, performance, and maintainability when working with it?`,
        `Describe a production issue or complex requirement involving ${jdSkill2} and how you would approach solving it for our team.`,
      ];
    }

    // 5. Save generated questions to ai_screenings so they persist
    await supabase
      .from('ai_screenings')
      .update({ questions: generatedQuestions })
      .eq('id', screeningId);

    return NextResponse.json({ questions: generatedQuestions });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate questions';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}