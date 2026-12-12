import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { jobTitle, question, answer } = await req.json();

    if (!question || !answer) {
      return NextResponse.json(
        { error: 'Missing question or answer' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { followUp: 'Can you walk me through a specific challenge you faced while implementing that?' }
      );
    }

    const prompt = `You are a sharp, professional technical interviewer hiring for the role: "${jobTitle || 'Software / IT Role'}".
The candidate was asked: "${question}"
The candidate answered: "${answer}"

Generate ONE concise, insightful follow-up question (max 25 words) that probes deeper into what they actually said to verify real hands-on depth. Return ONLY the question text, with no quotes or preamble.`;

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
    const followUp =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      'Can you share a concrete example or metric from that experience?';

    return NextResponse.json({ followUp });
  } catch {
    return NextResponse.json(
      { followUp: 'Can you walk me through a specific challenge you faced while implementing that?' }
    );
  }
}