'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  Briefcase,
  Video,
  CheckCircle2,
  Clock,
  MapPin,
  ArrowRight,
  Sparkles,
  FileText,
  XCircle,
} from 'lucide-react';

interface ApplicationItem {
  id: string;
  job_id: string;
  status?: string | null;
  stage?: string | null;
  ai_score?: number | null;
  screening_score?: number | null;
  video_url?: string | null;
  screening_video_url?: string | null;
  created_at: string;
  jobs?: {
    id: string;
    title: string;
    location?: string | null;
  } | null;
}

const STATUS_STYLES: Record<string, { label: string; badge: string }> = {
  applied: {
    label: 'Applied',
    badge: 'bg-slate-100/90 text-slate-700 border-slate-200',
  },
  new: {
    label: 'Applied',
    badge: 'bg-slate-100/90 text-slate-700 border-slate-200',
  },
  screening: {
    label: 'AI Screening',
    badge: 'bg-amber-50/90 text-amber-800 border-amber-200',
  },
  screened: {
    label: 'AI Screened',
    badge: 'bg-teal-50/90 text-teal-800 border-teal-200',
  },
  shortlisted: {
    label: 'Shortlisted',
    badge: 'bg-teal-100/90 text-teal-900 border-teal-300',
  },
  interview: {
    label: 'Interview Stage',
    badge: 'bg-emerald-50/90 text-emerald-800 border-emerald-200',
  },
  hired: {
    label: 'Selected / Hired',
    badge: 'bg-emerald-100/90 text-emerald-900 border-emerald-300',
  },
  rejected: {
    label: 'Not Selected',
    badge: 'bg-rose-50/90 text-rose-700 border-rose-200',
  },
};

export default function CandidateDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string>('');
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setErrorMsg(null);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      const email = user.email || '';
      setUserEmail(email);

      // Try matching by candidate_email first, fall back to email column if schema differs
      let { data, error } = await supabase
        .from('applications')
        .select('*, jobs(id, title, location)')
        .eq('candidate_email', email)
        .order('created_at', { ascending: false });

      if (error && error.code === '42703') {
        const fallback = await supabase
          .from('applications')
          .select('*, jobs(id, title, location)')
          .eq('email', email)
          .order('created_at', { ascending: false });
        data = fallback.data;
        error = fallback.error;
      }

      if (error) {
        setErrorMsg('Unable to load your applications right now.');
      } else if (data) {
        setApplications(data as ApplicationItem[]);
      }

      setLoading(false);
    }

    loadDashboard();
  }, [router]);

  const totalApplied = applications.length;
  const screenedCount = applications.filter(
    (a) => a.video_url || a.screening_video_url || a.ai_score != null || a.screening_score != null
  ).length;
  const pendingScreeningCount = totalApplied - screenedCount;

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-10 space-y-8">
        {/* Header Glass Card */}
        <section className="glass-card p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 bg-teal-50/80 border border-teal-200/80 px-3 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              Candidate Portal
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
              My Applications
            </h1>
            <p className="text-sm text-slate-600">
              Tracking applications linked to <span className="font-semibold text-slate-800">{userEmail}</span>
            </p>
          </div>

          <Link
            href="/"
            className="glass-btn-primary inline-flex items-center justify-center gap-2 text-white text-sm font-semibold px-5 py-2.5 rounded-full shrink-0"
          >
            Browse Open Roles
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>

        {/* Quick Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="glass-card p-5 flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-teal-50/90 text-teal-700 border border-teal-200/70">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-600">Total Applied</p>
              <p className="text-2xl font-bold text-slate-900">{totalApplied}</p>
            </div>
          </div>

          <div className="glass-card p-5 flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-amber-50/90 text-amber-700 border border-amber-200/70">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-600">Pending AI Screening</p>
              <p className="text-2xl font-bold text-slate-900">{pendingScreeningCount}</p>
            </div>
          </div>

          <div className="glass-card p-5 flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-emerald-50/90 text-emerald-700 border border-emerald-200/70">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-600">Screenings Completed</p>
              <p className="text-2xl font-bold text-slate-900">{screenedCount}</p>
            </div>
          </div>
        </section>

        {/* Applications List */}
        <section className="space-y-4">
          {loading ? (
            <div className="glass-card p-12 text-center text-slate-500">
              Loading your applications...
            </div>
          ) : errorMsg ? (
            <div className="glass-card p-8 text-center text-rose-600 flex flex-col items-center gap-2">
              <XCircle className="w-6 h-6" />
              <p className="text-sm font-medium">{errorMsg}</p>
            </div>
          ) : applications.length === 0 ? (
            <div className="glass-card p-12 text-center space-y-3">
              <FileText className="w-8 h-8 text-teal-700 mx-auto opacity-80" />
              <p className="text-base font-bold text-slate-900">No applications yet</p>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Apply to an open role using <span className="font-semibold">{userEmail}</span> and your live status will appear here automatically.
              </p>
              <div className="pt-2">
                <Link
                  href="/"
                  className="glass-btn-primary inline-flex items-center gap-2 text-white text-sm font-semibold px-5 py-2.5 rounded-full"
                >
                  Explore Jobs
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-4">
              {applications.map((app) => {
                const rawStatus = (app.status || app.stage || 'applied').toLowerCase();
                const statusInfo = STATUS_STYLES[rawStatus] || {
                  label: rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1),
                  badge: 'bg-slate-100/90 text-slate-700 border-slate-200',
                };
                const hasCompletedScreening = Boolean(
                  app.video_url ||
                    app.screening_video_url ||
                    app.ai_score != null ||
                    app.screening_score != null
                );
                const appliedDate = new Date(app.created_at).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });

                return (
                  <div
                    key={app.id}
                    className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-lg font-bold text-slate-900 capitalize">
                          {app.jobs?.title || 'Open Position'}
                        </h2>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${statusInfo.badge}`}
                        >
                          {statusInfo.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 font-medium">
                        {app.jobs?.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-teal-600" />
                            {app.jobs.location}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          Applied {appliedDate}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {!hasCompletedScreening ? (
                        <Link
                          href={`/screening/${app.id}`}
                          className="glass-btn-primary inline-flex items-center gap-2 text-white text-sm font-semibold px-4 py-2 rounded-full"
                        >
                          <Video className="w-4 h-4" />
                          Start AI Screening
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50/90 border border-emerald-200 px-3.5 py-2 rounded-full">
                          <CheckCircle2 className="w-4 h-4" />
                          Screening Submitted
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}