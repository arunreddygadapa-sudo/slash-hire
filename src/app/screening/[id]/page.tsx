'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import { Sparkles, CheckCircle2, XCircle, Send, Loader2 } from 'lucide-react';

interface ScreeningRecord {
  id: string;
  application_id: string;
  job_id: string;
  status: string;
  ai_score: number;
  ai_feedback: string | null;
}

interface JobRecord {
  id: string;
  title: string;
  required_skills: string[];
}

function buildQuestions(job: JobRecord): string[] {
  const skills = job.required_skills || [];
  const primarySkill = skills[0] || job.title;
  const secondarySkill = skills[1] || 'system design and debugging';

  return [
    `Briefly describe your hands-on experience with ${primarySkill} and a challenging problem you solved using it.`,
    `How do you approach performance, scalability, or error handling when working with ${secondarySkill}?`,
    `Walk through a recent project relevant to the ${job.title} role—what was your exact contribution?`,
    `If you had to ship a critical feature under a tight deadline with incomplete requirements, how would you prioritize and execute?`,
  ];
}

function AIScreeningContent() {
  const params = useParams();
  const screeningId = params.id as string;

  const [screening, setScreening] = useState<ScreeningRecord | null>(null);
  const [job, setJob] = useState<JobRecord | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<string[]>(['', '', '', '']);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    status: string;
    feedback: string;
  } | null>(null);

  useEffect(() => {
    async function loadScreening() {
      const { data: sData } = await supabase
        .from('ai_screenings')
        .select('*')
        .eq('id', screeningId)
        .single();

      if (!sData) {
        setLoading(false);
        return;
      }

      setScreening(sData);

      if (sData.status === 'passed' || sData.status === 'failed') {
        setResult({
          score: sData.ai_score,
          status: sData.status,
          feedback: sData.ai_feedback || '',
        });
      }

      const { data: jData } = await supabase
        .from('jobs')
        .select('id, title, required_skills')
        .eq('id', sData.job_id)
        .single();

      if (jData) {
        setJob(jData);
        setQuestions(buildQuestions(jData));
      }

      setLoading(false);
    }

    if (screeningId) loadScreening();
  }, [screeningId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!screening || !job) return;

    setSubmitting(true);

    const qaPairs = questions.map((q, idx) => ({
      question: q,
      answer: answers[idx] || '',
    }));

    const res = await fetch('/api/screening/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        screeningId: screening.id,
        applicationId: screening.application_id,
        jobTitle: job.title,
        requiredSkills: job.required_skills || [],
        qaPairs,
      }),
    });

    const data = await res.json();
    setSubmitting(false);

    if (res.ok) {
      setResult(data);
    } else {
      alert('Evaluation error: ' + (data.error || 'Please try again.'));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-slate-500">
          Preparing your Round 1 AI Screening...
        </div>
      </div>
    );
  }

  if (!screening || !job) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <p className="text-slate-600">Screening session not found.</p>
          <Link href="/" className="text-blue-600 hover:underline text-sm">
            Back to Open Positions
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-3xl w-full mx-auto py-10 px-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
          <div className="flex items-center gap-3 pb-6 border-b border-slate-100">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Round 1: AI Technical Screening
              </h1>
              <p className="text-sm text-slate-500">
                Role: <strong className="text-slate-800">{job.title}</strong>
              </p>
            </div>
          </div>

          {result ? (
            <div className="py-8 text-center space-y-4">
              {result.status === 'passed' ? (
                <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
              ) : (
                <XCircle className="w-14 h-14 text-rose-500 mx-auto" />
              )}

              <div>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                    result.status === 'passed'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {result.status === 'passed'
                    ? 'Passed Round 1 — Shortlisted'
                    : 'Did Not Meet Round 1 Cutoff'}
                </span>
                <h2 className="text-3xl font-bold text-slate-900 mt-3">
                  AI Score: {result.score} / 100
                </h2>
              </div>

              <p className="text-sm text-slate-600 max-w-lg mx-auto bg-slate-50 p-4 rounded-xl border border-slate-100">
                {result.feedback}
              </p>

              {result.status === 'passed' && (
                <div className="pt-2">
                  <Link
                    href="/download-agent"
                    className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition"
                  >
                    Download C-Agent for Round 2 Interview
                  </Link>
                </div>
              )}

              <div className="pt-2">
                <Link href="/" className="text-sm text-slate-500 hover:text-slate-800">
                  Return to Open Positions
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-6">
              <p className="text-sm text-slate-600">
                Answer all 4 questions below. Our AI evaluator will grade your responses
                immediately—candidates scoring <strong>60% or higher</strong> are
                automatically shortlisted for the recruiter interview.
              </p>

              {questions.map((q, idx) => (
                <div key={idx} className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-800">
                    {idx + 1}. {q}
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Write a clear, specific technical response..."
                    className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-600 outline-none text-slate-900"
                    value={answers[idx] || ''}
                    onChange={(e) => {
                      const next = [...answers];
                      next[idx] = e.target.value;
                      setAnswers(next);
                    }}
                  />
                </div>
              ))}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl transition disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> AI is evaluating your answers...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> Submit Round 1 AI Screening
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export default function AIScreeningPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
          Loading AI Screening...
        </div>
      }
    >
      <AIScreeningContent />
    </Suspense>
  );
}