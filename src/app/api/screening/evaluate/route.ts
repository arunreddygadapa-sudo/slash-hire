import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface QAItem {
  question: string;
  answer: string;
}

export async function POST(req: Request) {
  try {
    const { screeningId, applicationId, jobTitle, requiredSkills, qaPairs } =
      (await req.json()) as {
        screeningId: string;
        applicationId: string;
        jobTitle: string;
        requiredSkills: string[];
        qaPairs: QAItem[];
      };

    let aiScore = 0;
    let aiFeedback = '';

    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      // Evaluate using Gemini API
      const prompt = `You are an expert technical recruiter conducting Round 1 AI screening for the role: "${jobTitle}".
Required skills: ${(requiredSkills || []).join(', ')}.

Evaluate the candidate's answers below strictly for technical accuracy, clarity, and relevance.
Return ONLY valid JSON in this exact format (no markdown, no backticks):
{"score": <integer 0 to 100>, "feedback": "<2-3 concise sentences summarizing strengths and gaps>"}

Candidate Q&A:
${qaPairs.map((qa, i) => `Q${i + 1}: ${qa.question}\nA${i + 1}: ${qa.answer}`).join('\n\n')}`;

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (geminiRes.ok) {
        const geminiData = await geminiRes.json();
        const rawText =
          geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleaned = rawText.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        aiScore = Math.min(100, Math.max(0, Number(parsed.score) || 0));
        aiFeedback = parsed.feedback || 'Evaluation completed.';
      }
    }

    // Fallback evaluator if GEMINI_API_KEY is not set or API fails
    if (!aiFeedback) {
      const combinedAnswers = qaPairs.map((q) => q.answer.toLowerCase()).join(' ');
      const totalWords = combinedAnswers.split(/\s+/).filter(Boolean).length;
      const skillHits = (requiredSkills || []).filter((skill) =>
        combinedAnswers.includes(skill.toLowerCase())
      ).length;

      const skillRatio =
        requiredSkills && requiredSkills.length > 0
          ? skillHits / requiredSkills.length
          : 0.5;
      const depthScore = Math.min(50, Math.round((totalWords / 80) * 50));
      aiScore = Math.min(100, Math.round(depthScore + skillRatio * 50));
      aiFeedback =
        aiScore >= 60
          ? `Candidate demonstrated solid alignment with ${jobTitle} requirements and referenced key domain concepts.`
          : `Candidate answers lacked sufficient technical depth or coverage of core required skills for ${jobTitle}.`;
    }

    const passed = aiScore >= 60;
    const screeningStatus = passed ? 'passed' : 'failed';

    // 1. Update ai_screenings record
    const { error: updateError } = await supabase
      .from('ai_screenings')
      .update({
        questions: qaPairs.map((q) => q.question),
        answers: qaPairs.map((q) => q.answer),
        ai_score: aiScore,
        ai_feedback: aiFeedback,
        status: screeningStatus,
        completed_at: new Date().toISOString(),
      })
      .eq('id', screeningId);

    if (updateError) throw updateError;

    // 2. Auto-update application stage in ATS pipeline
    if (applicationId) {
      await supabase
        .from('applications')
        .update({
          stage: passed ? 'shortlisted' : 'rejected',
        })
        .eq('id', applicationId);
    }

    return NextResponse.json({
      score: aiScore,
      status: screeningStatus,
      feedback: aiFeedback,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Evaluation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}