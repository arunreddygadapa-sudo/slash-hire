import { NextResponse } from 'next/server';
import { extractText, getDocumentProxy } from 'unpdf';
import { supabase } from '@/lib/supabase';

// Safely escape special characters for skills like "C++", "C#", "Node.js", or ".NET"
function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function POST(request: Request) {
  try {
    const { applicationId, resumeUrl, requiredSkills } = await request.json();

    if (!applicationId || !resumeUrl || !Array.isArray(requiredSkills)) {
      return NextResponse.json(
        { error: 'Missing applicationId, resumeUrl, or requiredSkills' },
        { status: 400 }
      );
    }

    // 1. Download the uploaded PDF from Supabase Storage
    const pdfResponse = await fetch(resumeUrl);
    if (!pdfResponse.ok) {
      throw new Error('Failed to fetch PDF from storage');
    }
    const arrayBuffer = await pdfResponse.arrayBuffer();

    // 2. Extract raw text from all pages of the PDF
    const pdf = await getDocumentProxy(new Uint8Array(arrayBuffer));
    const { text } = await extractText(pdf, { mergePages: true });
    const normalizedText = (text || '').toLowerCase();

    // 3. Match required ATS skills against the resume text
    const matchedSkills: string[] = [];

    for (const skill of requiredSkills) {
      const cleanSkill = skill.trim();
      if (!cleanSkill) continue;

      // Match whole words/tokens (handles C++, Node.js, React, SQL, etc.)
      const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegex(cleanSkill.toLowerCase())}([^a-z0-9]|$)`, 'i');
      if (pattern.test(normalizedText)) {
        matchedSkills.push(cleanSkill);
      }
    }

    // 4. Calculate 0-100% ATS Match Score
    const totalRequired = requiredSkills.filter((s: string) => s.trim().length > 0).length;
    const atsScore =
      totalRequired > 0 ? Math.round((matchedSkills.length / totalRequired) * 100) : 0;

    // 5. Save the score and matched skills back to Supabase
    const { error: updateError } = await supabase
      .from('applications')
      .update({
        ats_match_score: atsScore,
        parsed_skills: matchedSkills,
      })
      .eq('id', applicationId);

    if (updateError) {
      throw updateError;
    }

    return NextResponse.json({
      success: true,
      ats_match_score: atsScore,
      matched_skills: matchedSkills,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to parse resume';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}