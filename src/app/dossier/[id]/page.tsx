'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  ShieldCheck,
  Sparkles,
  FileText,
  Video,
  CheckCircle2,
  XCircle,
  MapPin,
  Mail,
  Briefcase,
  Award,
} from 'lucide-react';

interface DossierApp {
  id: string;
  candidate_name?: string | null;
  full_name?: string | null;
  candidate_email?: string | null;
  email?: string | null;
  stage?: string | null;
  status?: string | null;
  ats_match_score?: number | null;
  resume_url?: string | null;
  created_at: string;
  jobs?: {
    title?: string | null;
    location?: string | null;
  } | null;
  ai_screenings?: {
    ai_score?: number | null;
    ai_feedback?: string | null;
    video_url?: string | null;
  }[];
}

function ClientDossierContent() {
  const params = useParams();
  const id = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [app, setApp] = useState<DossierApp | null>(null);
  const [decisionStatus, setDecisionStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadDossier() {
      if (!id) return;
      setLoading(true);

      const { data } = await supabase
        .from('applications')
        .select('*, jobs(title, location), ai_screenings(*)')
        .eq('id', id)
        .single();

      if (data) {
        setApp(data as DossierApp);
        setDecisionStatus(data.stage || data.status || null);
      }
      setLoading(false);
    }

    loadDossier();
  }, [id]);

  const handleDecision = async (decision: 'interview' | 'rejected') => {
    if (!app) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/dossier/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId: app.id, decision }),
      });
      if (res.ok) {
        setDecisionStatus(decision);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        Loading Verified Candidate Dossier...
      </div>
    );
  }

  if (!app) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-3">
        <h1 className="text-xl font-bold text-slate-900">Dossier Not Found</h1>
        <p className="text-sm text-slate-600">
          This candidate link may have expired or been removed.
        </p>
        <Link
          href="/"
          className="glass-btn-primary text-white text-sm font-semibold px-5 py-2.5 rounded-full"
        >
          Go to Slash Hire
        </Link>
      </div>
    );
  }

  const latestScreening =
    app.ai_screenings && app.ai_screenings.length > 0
      ? app.ai_screenings[app.ai_screenings.length - 1]
      : null;

  const name = app.candidate_name || app.full_name || 'Verified Candidate';
  const email = app.candidate_email || app.email || '';
  const score = latestScreening?.ai_score ?? app.ats_match_score ?? null;
  const videoUrl = latestScreening?.video_url || null;
  const aiSummary = latestScreening?.ai_feedback || null;

  return (
    <div className="min-h-screen bg-transparent py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Brand Bar */}
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/logo.png" alt="Slash Hire" className="h-8 w-8 object-contain" />
            <span className="text-lg font-bold text-teal-800">
              Slash <span className="text-amber-600">Hire</span>
            </span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50/90 border border-teal-200 px-3 py-1.5 rounded-full">
            <ShieldCheck className="w-4 h-4 text-teal-700" />
            Client-Ready Verified Dossier
          </span>
        </div>

        {/* Candidate Header Card */}
        <section className="glass-card p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 capitalize">
              {name}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
              {app.jobs?.title && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-teal-800">
                  <Briefcase className="w-4 h-4" />
                  {app.jobs.title}
                </span>
              )}
              {app.jobs?.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-amber-600" />
                  {app.jobs.location}
                </span>
              )}
              {email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-4 h-4 text-slate-500" />
                  {email}
                </span>
              )}
            </div>
          </div>

          {/* AI Score Badge */}
          <div className="flex items-center gap-3 bg-white/75 dark:bg-slate-800/75 border border-teal-200/80 rounded-2xl px-5 py-3.5 shrink-0">
            <Award className="w-8 h-8 text-amber-600" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                AI Screening Score
              </p>
              <p className="text-2xl font-extrabold text-teal-800">
                {score !== null ? `${score}%` : 'Pending'}
              </p>
            </div>
          </div>
        </section>

        {/* Screening Video & Resume Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 glass-card p-6 space-y-4">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Video className="w-5 h-5 text-teal-700" />
              AI Video Screening Recording
            </div>

            {videoUrl ? (
              <video
                src={videoUrl}
                controls
                className="w-full rounded-2xl border border-slate-200/80 bg-black aspect-video"
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
                Video screening has not been submitted yet.
              </div>
            )}

            {aiSummary && (
              <div className="rounded-2xl bg-teal-50/70 dark:bg-slate-800/70 border border-teal-200/70 p-4 space-y-1">
                <p className="text-xs font-bold text-teal-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  AI Evaluation Summary
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{aiSummary}</p>
              </div>
            )}
          </div>

          {/* Right Sidebar: Resume & Integrity */}
          <div className="space-y-4">
            <div className="glass-card p-5 space-y-3">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <FileText className="w-4 h-4 text-teal-700" />
                Candidate Resume
              </div>
              {app.resume_url ? (
                <a
                  href={app.resume_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-btn-primary w-full inline-flex items-center justify-center gap-2 text-white text-xs font-semibold px-4 py-2.5 rounded-full"
                >
                  Open Resume PDF
                </a>
              ) : (
                <p className="text-xs text-slate-500">No resume file attached.</p>
              )}
            </div>

            <div className="glass-card p-5 space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Integrity Status
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Verified via Slash Hire screening pipeline. Ready for client review.
              </p>
            </div>
          </div>
        </section>

        {/* Zero-Login Client Decision Bar */}
        <section className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-slate-900">Hiring Manager Decision</h2>
            <p className="text-xs text-slate-600">
              No login required. Your decision updates the recruiter&apos;s ATS pipeline instantly.
            </p>
          </div>

          {decisionStatus === 'interview' ? (
            <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-full">
              <CheckCircle2 className="w-4 h-4" />
              Approved for Final Interview
            </span>
          ) : decisionStatus === 'rejected' ? (
            <span className="inline-flex items-center gap-2 text-sm font-bold text-rose-700 bg-rose-50 border border-rose-200 px-4 py-2.5 rounded-full">
              <XCircle className="w-4 h-4" />
              Marked as Not a Fit
            </span>
          ) : (
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('rejected')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-4 py-2.5 rounded-full transition disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" />
                Pass
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('interview')}
                className="glass-btn-primary inline-flex items-center gap-1.5 text-white text-sm font-semibold px-5 py-2.5 rounded-full disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve for Interview
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function ClientDossierPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
          Loading Verified Candidate Dossier...
        </div>
      }
    >
      <ClientDossierContent />
    </Suspense>
  );
}