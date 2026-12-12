'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  ShieldCheck,
  Award,
  MapPin,
  FileText,
  Video,
  Sparkles,
  Share2,
  Check,
  ExternalLink,
} from 'lucide-react';

interface CandidateProfile {
  id: string;
  full_name: string;
  email: string;
  location: string | null;
  skills: string[] | null;
  resume_url: string | null;
  created_at: string;
}

interface VerifiedScreening {
  ai_score: number;
  ai_feedback: string | null;
  video_url: string | null;
  status: string;
  jobTitle: string;
}

function SkillPassportContent() {
  const params = useParams();
  const id = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [bestScreening, setBestScreening] = useState<VerifiedScreening | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadPassport() {
      if (!id) return;
      setLoading(true);

      const { data: prof } = await supabase
        .from('candidate_profiles')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (prof) {
        setProfile(prof as CandidateProfile);

        // Fetch candidate's applications + AI screenings to find their best verified score
        const { data: apps } = await supabase
          .from('applications')
          .select('jobs(title), ai_screenings(ai_score, ai_feedback, video_url, status)')
          .eq('candidate_email', prof.email);

        if (apps && apps.length > 0) {
          let top: VerifiedScreening | null = null;
          for (const app of apps as unknown as {
            jobs?: { title?: string } | null;
            ai_screenings?: {
              ai_score: number;
              ai_feedback: string | null;
              video_url: string | null;
              status: string;
            }[];
          }[]) {
            for (const s of app.ai_screenings || []) {
              if (
                (s.status === 'passed' || s.ai_score > 0) &&
                (!top || s.ai_score > top.ai_score)
              ) {
                top = {
                  ai_score: s.ai_score,
                  ai_feedback: s.ai_feedback,
                  video_url: s.video_url,
                  status: s.status,
                  jobTitle: app.jobs?.title || 'Technical Assessment',
                };
              }
            }
          }
          setBestScreening(top);
        }
      }

      setLoading(false);
    }

    loadPassport();
  }, [id]);

  const handleCopyLink = () => {
    if (typeof window === 'undefined') return;
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        Loading Slash Hire Verified Skill Passport...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-3">
        <h1 className="text-xl font-bold text-slate-900">Skill Passport Not Found</h1>
        <p className="text-sm text-slate-600">
          This verified profile link does not exist or has been removed.
        </p>
        <Link
          href="/"
          className="glass-btn-primary text-white text-sm font-semibold px-5 py-2.5 rounded-full"
        >
          Explore Slash Hire
        </Link>
      </div>
    );
  }

  const linkedInShareUrl =
    typeof window !== 'undefined'
      ? `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
          window.location.href
        )}`
      : '#';

  return (
    <div className="min-h-screen bg-transparent py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/logo.png" alt="Slash Hire" className="h-8 w-8 object-contain" />
            <span className="text-lg font-bold text-teal-800">
              Slash <span className="text-amber-600">Hire</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 bg-white/80 hover:bg-white border border-teal-200 px-3.5 py-2 rounded-full transition"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Link Copied!
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  Copy Passport Link
                </>
              )}
            </button>

            <a
              href={linkedInShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-btn-primary inline-flex items-center gap-1.5 text-white text-xs font-semibold px-4 py-2 rounded-full"
            >
              Share on LinkedIn
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Passport Hero Card */}
        <section className="glass-card p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-teal-700 text-white text-2xl font-extrabold flex items-center justify-center uppercase shrink-0">
              {profile.full_name.charAt(0)}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 capitalize">
                  {profile.full_name}
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Slash Hire Verified
                </span>
              </div>
              {profile.location && (
                <p className="text-sm text-slate-600 inline-flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-amber-600" />
                  {profile.location}
                </p>
              )}
            </div>
          </div>

          {/* Verified Score Badge */}
          <div className="flex items-center gap-3 bg-white/75 dark:bg-slate-800/75 border border-teal-200/80 rounded-2xl px-5 py-3.5 shrink-0">
            <Award className="w-8 h-8 text-amber-600" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Top AI Score
              </p>
              <p className="text-2xl font-extrabold text-teal-800">
                {bestScreening ? `${bestScreening.ai_score}/100` : 'Verified'}
              </p>
            </div>
          </div>
        </section>

        {/* Skills & Video Highlight Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 glass-card p-6 space-y-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600" />
                Verified Skills
              </h2>
              {profile.skills && profile.skills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {profile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-3 py-1 text-xs font-semibold rounded-full bg-teal-50 text-teal-800 border border-teal-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">Skills will appear after profile update.</p>
              )}
            </div>

            {bestScreening && (
              <div className="pt-4 border-t border-slate-200/70 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-teal-700" />
                    AI Screening Highlight — {bestScreening.jobTitle}
                  </h2>
                  <span className="text-xs font-bold text-emerald-700">
                    {bestScreening.ai_score}/100
                  </span>
                </div>

                {bestScreening.video_url && (
                  <video
                    src={bestScreening.video_url}
                    controls
                    className="w-full rounded-2xl border border-slate-200/80 bg-black aspect-video"
                  />
                )}

                {bestScreening.ai_feedback && (
                  <p className="text-xs text-slate-700 bg-teal-50/70 border border-teal-200/70 rounded-xl p-3.5 leading-relaxed">
                    <strong>AI Evaluation:</strong> {bestScreening.ai_feedback}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right Sidebar: Resume & Verification */}
          <div className="space-y-4">
            <div className="glass-card p-5 space-y-3">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <FileText className="w-4 h-4 text-teal-700" />
                Verified Resume
              </div>
              {profile.resume_url ? (
                <a
                  href={profile.resume_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-btn-primary w-full inline-flex items-center justify-center gap-2 text-white text-xs font-semibold px-4 py-2.5 rounded-full"
                >
                  Open Resume PDF
                </a>
              ) : (
                <p className="text-xs text-slate-500">No resume uploaded yet.</p>
              )}
            </div>

            <div className="glass-card p-5 space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Tamper-Proof Profile
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                This Skill Passport is hosted on <strong>slashhire.in</strong> and reflects
                AI-evaluated screening results.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function SkillPassportPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
          Loading Verified Skill Passport...
        </div>
      }
    >
      <SkillPassportContent />
    </Suspense>
  );
}