'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  Briefcase,
  Video,
  CheckCircle2,
  Clock,
  MapPin,
  ArrowRight,
  Download,
  Search,
  Home,
  Sparkles,
  BookOpen,
} from 'lucide-react';

interface JobItem {
  id: string;
  title: string;
  location?: string | null;
  salary?: string | null;
  experience?: string | null;
  created_at: string;
}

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
  applied: { label: 'Applied', badge: 'bg-slate-100/90 text-slate-700 border-slate-200' },
  new: { label: 'Applied', badge: 'bg-slate-100/90 text-slate-700 border-slate-200' },
  screening: { label: 'AI Screening', badge: 'bg-amber-50/90 text-amber-800 border-amber-200' },
  screened: { label: 'AI Screened', badge: 'bg-teal-50/90 text-teal-800 border-teal-200' },
  shortlisted: { label: 'Shortlisted', badge: 'bg-teal-100/90 text-teal-900 border-teal-300' },
  interview: { label: 'Interview Stage', badge: 'bg-emerald-50/90 text-emerald-800 border-emerald-200' },
  hired: { label: 'Selected / Hired', badge: 'bg-emerald-100/90 text-emerald-900 border-emerald-300' },
  rejected: { label: 'Not Selected', badge: 'bg-rose-50/90 text-rose-700 border-rose-200' },
};

function CandidateDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('Candidate');
  const [userEmail, setUserEmail] = useState('');
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<'recommended' | 'applies' | 'pending'>('recommended');
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);

  useEffect(() => {
    setSearchTerm(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    async function loadPortal() {
      setLoading(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      const email = user.email || '';
      setUserEmail(email);
      setUserName(user.user_metadata?.full_name || email.split('@')[0] || 'Candidate');

      // Load open jobs
      const { data: jobsData } = await supabase
        .from('jobs')
        .select('id, title, location, created_at')
        .order('created_at', { ascending: false });

      if (jobsData) setJobs(jobsData as JobItem[]);

      // Load candidate applications
      let { data: appsData, error } = await supabase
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
        appsData = fallback.data;
      }

      if (appsData) setApplications(appsData as ApplicationItem[]);
      setLoading(false);
    }

    loadPortal();
  }, [router]);

  const appliedJobIds = new Set(applications.map((a) => a.job_id));
  const pendingApps = applications.filter(
    (a) => !(a.video_url || a.screening_video_url || a.ai_score != null || a.screening_score != null)
  );
  const screenedCount = applications.length - pendingApps.length;

  const q = searchTerm.trim().toLowerCase();
  const filteredJobs = jobs.filter((job) => {
    if (!q) return true;
    return (
      job.title.toLowerCase().includes(q) ||
      (job.location || '').toLowerCase().includes(q)
    );
  });

  const filteredApps = applications.filter((app) => {
    if (!q) return true;
    return (
      (app.jobs?.title || '').toLowerCase().includes(q) ||
      (app.jobs?.location || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT SIDEBAR: Profile Card & Navigation */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="glass-card p-6 text-center space-y-4">
            <div className="relative w-20 h-20 mx-auto rounded-full border-4 border-teal-600/80 bg-teal-50/90 flex items-center justify-center text-2xl font-extrabold text-teal-800 uppercase">
              {userName.charAt(0)}
              <span className="absolute -bottom-2 bg-teal-700 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                Active
              </span>
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900 capitalize">{userName}</h2>
              <p className="text-xs text-slate-600 truncate">{userEmail}</p>
            </div>

            {/* Profile Performance Mini-Box */}
            <div className="rounded-2xl bg-white/60 dark:bg-slate-800/60 border border-slate-200/70 dark:border-white/10 p-3.5 text-left space-y-2">
              <p className="text-xs font-bold text-slate-800">Profile performance</p>
              <div className="grid grid-cols-2 gap-2 divide-x divide-slate-200/80">
                <div>
                  <p className="text-[11px] text-slate-600">Applications</p>
                  <p className="text-lg font-extrabold text-teal-700">{applications.length}</p>
                </div>
                <div className="pl-3">
                  <p className="text-[11px] text-slate-600">AI Screened</p>
                  <p className="text-lg font-extrabold text-amber-600">{screenedCount}</p>
                </div>
              </div>
            </div>

            {/* Quick Sidebar Links */}
            <nav className="pt-2 border-t border-slate-200/70 space-y-1 text-left">
              <button
                onClick={() => setActiveTab('recommended')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition ${
                  activeTab === 'recommended'
                    ? 'bg-teal-50/90 text-teal-800 font-semibold'
                    : 'text-slate-700 hover:bg-white/60'
                }`}
              >
                <Home className="w-4 h-4" />
                My Home
              </button>
              <button
                onClick={() => setActiveTab('applies')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition ${
                  activeTab === 'applies'
                    ? 'bg-teal-50/90 text-teal-800 font-semibold'
                    : 'text-slate-700 hover:bg-white/60'
                }`}
              >
                <Briefcase className="w-4 h-4" />
                My Applications ({applications.length})
              </button>
              <Link
                href="/download-agent"
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-white/60 transition"
              >
                <Download className="w-4 h-4 text-amber-600" />
                Download C-Agent
              </Link>
            </nav>
          </div>
        </aside>

        {/* CENTER FEED: Search + Recommended Jobs / Applications Tabs */}
        <section className="lg:col-span-6 space-y-5">
          {/* Mobile / Inline Search Bar */}
          <div className="glass-card p-3 flex items-center gap-2.5">
            <Search className="w-4 h-4 text-teal-700 ml-2 shrink-0" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search jobs by role, skill, or location..."
              className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none !border-0 !bg-transparent"
            />
          </div>

          {/* Tabbed Feed Card */}
          <div className="glass-card p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-lg font-extrabold text-slate-900">
                Recommended jobs for you
              </h1>
              <Link href="/" className="text-xs font-semibold text-teal-700 hover:underline">
                View all
              </Link>
            </div>

            {/* Naukri-style Tabs */}
            <div className="flex items-center gap-5 border-b border-slate-200/80 text-sm">
              <button
                onClick={() => setActiveTab('recommended')}
                className={`pb-2.5 font-semibold transition border-b-2 ${
                  activeTab === 'recommended'
                    ? 'border-teal-700 text-teal-800'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Recommended ({filteredJobs.length})
              </button>
              <button
                onClick={() => setActiveTab('applies')}
                className={`pb-2.5 font-semibold transition border-b-2 ${
                  activeTab === 'applies'
                    ? 'border-teal-700 text-teal-800'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Applies ({filteredApps.length})
              </button>
              <button
                onClick={() => setActiveTab('pending')}
                className={`pb-2.5 font-semibold transition border-b-2 ${
                  activeTab === 'pending'
                    ? 'border-amber-600 text-amber-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Pending Screening ({pendingApps.length})
              </button>
            </div>

            {/* Tab Content */}
            {loading ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Loading your feed...
              </div>
            ) : activeTab === 'recommended' ? (
              filteredJobs.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No open jobs match your search right now.
                </p>
              ) : (
                <div className="grid gap-3.5">
                  {filteredJobs.map((job) => {
                    const alreadyApplied = appliedJobIds.has(job.id);
                    return (
                      <div
                        key={job.id}
                        className="p-4 rounded-2xl bg-white/65 dark:bg-slate-800/60 border border-slate-200/70 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-teal-300 transition"
                      >
                        <div className="space-y-1.5">
                          <h3 className="font-bold text-slate-900 capitalize">{job.title}</h3>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                            {job.location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-teal-600" />
                                {job.location}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              {new Date(job.created_at).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                              })}
                            </span>
                          </div>
                        </div>

                        {alreadyApplied ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-full shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Applied
                          </span>
                        ) : (
                          <Link
                            href={`/jobs/${job.id}`}
                            className="glass-btn-primary inline-flex items-center justify-center gap-1.5 text-white text-xs font-semibold px-4 py-2 rounded-full shrink-0"
                          >
                            Apply Now
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              <div className="grid gap-3.5">
                {(activeTab === 'pending' ? pendingApps : filteredApps).length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    {activeTab === 'pending'
                      ? 'All caught up! No pending AI screenings.'
                      : 'No applications found yet.'}
                  </p>
                ) : (
                  (activeTab === 'pending' ? pendingApps : filteredApps).map((app) => {
                    const rawStatus = (app.status || app.stage || 'applied').toLowerCase();
                    const statusInfo = STATUS_STYLES[rawStatus] || {
                      label: rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1),
                      badge: 'bg-slate-100/90 text-slate-700 border-slate-200',
                    };
                    const done = Boolean(
                      app.video_url ||
                        app.screening_video_url ||
                        app.ai_score != null ||
                        app.screening_score != null
                    );

                    return (
                      <div
                        key={app.id}
                        className="p-4 rounded-2xl bg-white/65 dark:bg-slate-800/60 border border-slate-200/70 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-slate-900 capitalize">
                              {app.jobs?.title || 'Open Position'}
                            </h3>
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusInfo.badge}`}
                            >
                              {statusInfo.label}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">
                            Applied{' '}
                            {new Date(app.created_at).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </p>
                        </div>

                        {!done ? (
                          <Link
                            href={`/screening/${app.id}`}
                            className="glass-btn-primary inline-flex items-center justify-center gap-1.5 text-white text-xs font-semibold px-4 py-2 rounded-full shrink-0"
                          >
                            <Video className="w-3.5 h-3.5" />
                            Start AI Screening
                          </Link>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Screened
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT SIDEBAR: C-Agent Download & Free Interview Tips */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="glass-card p-5 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 bg-amber-50/90 border border-amber-200 px-2.5 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              Desktop Companion
            </div>
            <h3 className="font-bold text-slate-900">Install C-Agent</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Required for verified AI video screenings and smoother camera &amp; mic performance during interviews.
            </p>
            <Link
              href="/download-agent"
              className="glass-btn-primary w-full inline-flex items-center justify-center gap-2 text-white text-xs font-semibold px-4 py-2.5 rounded-full"
            >
              <Download className="w-4 h-4" />
              Download C-Agent
            </Link>
          </div>

          <div className="glass-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-teal-800 font-bold text-sm">
              <BookOpen className="w-4 h-4" />
              AI Screening Tips
            </div>
            <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
              <li>• Keep your camera at eye level with clear front lighting.</li>
              <li>• Structure answers using Situation, Action, and Result.</li>
              <li>• Use a quiet space and test your microphone before recording.</li>
            </ul>
          </div>
        </aside>
      </main>
    </div>
  );
}

export default function CandidateDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
          Loading Candidate Portal...
        </div>
      }
    >
      <CandidateDashboardContent />
    </Suspense>
  );
}