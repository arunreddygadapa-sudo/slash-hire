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
  Loader2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  ShieldCheck,
  LogIn,
} from 'lucide-react';

interface JobItem {
  id: string;
  title: string;
  location?: string | null;
  required_skills?: string[] | null;
  description?: string | null;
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

interface JobMatchXRay {
  jobId: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  tip: string;
}

const STATUS_STYLES: Record<string, { label: string; badge: string }> = {
  applied: { label: 'Applied', badge: 'bg-slate-100/90 text-slate-700 border-slate-200' },
  new: { label: 'Applied', badge: 'bg-slate-100/90 text-slate-700 border-slate-200' },
  screening: { label: 'AI Screening', badge: 'bg-amber-50/90 text-amber-800 border-amber-200' },
  screened: { label: 'AI Screened', badge: 'bg-teal-50/90 text-teal-800 border-teal-200' },
  shortlisted: { label: 'Shortlisted', badge: 'bg-teal-100/90 text-teal-900 border-teal-300' },
  interview: { label: 'Interview Stage', badge: 'bg-emerald-50/90 text-emerald-800 border-emerald-200' },
  offered: { label: 'Offered', badge: 'bg-emerald-100/90 text-emerald-900 border-emerald-300' },
  hired: { label: 'Selected / Hired', badge: 'bg-emerald-100/90 text-emerald-900 border-emerald-300' },
  rejected: { label: 'Not Selected', badge: 'bg-rose-50/90 text-rose-700 border-rose-200' },
};

function CandidateHomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [loading, setLoading] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [userName, setUserName] = useState('Guest');
  const [userEmail, setUserEmail] = useState('');
  const [profileId, setProfileId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<'recommended' | 'applies' | 'pending'>('recommended');
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);

  // Live AI Match & Skill-Gap X-Ray State
  const [skillsInput, setSkillsInput] = useState('');
  const [matchingJobs, setMatchingJobs] = useState(false);
  const [matchError, setMatchError] = useState('');
  const [jobMatches, setJobMatches] = useState<Record<string, JobMatchXRay>>({});
  const [expandedXrayId, setExpandedXrayId] = useState<string | null>(null);

  useEffect(() => {
    setSearchTerm(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    async function loadPortal() {
      setLoading(true);

      // Always load open jobs first so visitors see jobs immediately
      const jobsRes = await supabase
        .from('jobs')
        .select('id, title, location, required_skills, description, created_at')
        .order('created_at', { ascending: false });

      if (jobsRes.data) setJobs(jobsRes.data as JobItem[]);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        const saved = localStorage.getItem('slash-hire-skills-guest');
        if (saved) setSkillsInput(saved);
        setLoggedIn(false);
        setLoading(false);
        return;
      }

      // If logged-in user is a recruiter, route them to the dedicated Recruiter Portal
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('role, full_name')
        .eq('id', user.id)
        .single();

      if (userProfile?.role === 'recruiter') {
        router.replace('/recruiter');
        return;
      }

      setLoggedIn(true);
      const email = user.email || '';
      setUserEmail(email);
      setUserName(
        userProfile?.full_name || user.user_metadata?.full_name || email.split('@')[0] || 'Candidate'
      );

      const { data: candidateProfile } = await supabase
        .from('candidate_profiles')
        .select('id, skills')
        .eq('email', email)
        .maybeSingle();

      if (candidateProfile?.id) setProfileId(candidateProfile.id);

      if (candidateProfile?.skills && Array.isArray(candidateProfile.skills)) {
        setSkillsInput(candidateProfile.skills.join(', '));
      } else {
        const saved = localStorage.getItem(`slash-hire-skills-${email}`);
        if (saved) setSkillsInput(saved);
      }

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

  const handleRunAiMatch = async () => {
    const parsedSkills = skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (parsedSkills.length === 0) {
      setMatchError('Enter your skills first (e.g., React, Node.js, SQL).');
      return;
    }

    setMatchError('');
    setMatchingJobs(true);
    localStorage.setItem(
      `slash-hire-skills-${userEmail || 'guest'}`,
      parsedSkills.join(', ')
    );

    try {
      const res = await fetch('/api/candidate/match-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateSkills: parsedSkills, jobs }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMatchError(data.error || 'Could not calculate match scores.');
      } else {
        const map: Record<string, JobMatchXRay> = {};
        for (const m of (data.matches || []) as JobMatchXRay[]) {
          map[m.jobId] = m;
        }
        setJobMatches(map);
      }
    } catch {
      setMatchError('Network error while calculating AI matches.');
    } finally {
      setMatchingJobs(false);
    }
  };

  const appliedJobIds = new Set(applications.map((a) => a.job_id));
  const pendingApps = applications.filter(
    (a) => !(a.video_url || a.screening_video_url || a.ai_score != null || a.screening_score != null)
  );
  const screenedCount = applications.length - pendingApps.length;

  const q = searchTerm.trim().toLowerCase();
  const filteredJobs = jobs
    .filter((job) => {
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        (job.location || '').toLowerCase().includes(q) ||
        (job.required_skills || []).some((s) => s.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      const scoreA = jobMatches[a.id]?.matchScore ?? -1;
      const scoreB = jobMatches[b.id]?.matchScore ?? -1;
      return scoreB - scoreA;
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
        {/* LEFT SIDEBAR: Profile Card / Sign In + AI Skill-Gap X-Ray */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="glass-card p-6 text-center space-y-4">
            {loggedIn ? (
              <>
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
              </>
            ) : (
              <div className="space-y-3 py-2">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Find Verified Tech Jobs
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Sign in to track your applications, complete AI video screenings, and unlock your Verified Skill Passport.
                </p>
                <Link
                  href="/login"
                  className="glass-btn-primary w-full inline-flex items-center justify-center gap-2 text-white text-xs font-semibold py-2.5 rounded-full"
                >
                  <LogIn className="w-4 h-4" /> Candidate Sign In
                </Link>
              </div>
            )}

            {/* Live AI Match & Skill-Gap X-Ray Box */}
            <div className="rounded-2xl bg-teal-50/70 dark:bg-slate-800/70 border border-teal-200/80 p-3.5 text-left space-y-2.5">
              <p className="text-xs font-bold text-teal-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                AI Skill-Gap X-Ray
              </p>
              <textarea
                rows={2}
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="Your skills (e.g. React, Next.js, Python, SQL)"
                className="w-full p-2 text-xs rounded-xl border border-teal-200 bg-white/90 text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              {matchError && <p className="text-[11px] text-rose-600">{matchError}</p>}
              <button
                type="button"
                disabled={matchingJobs || jobs.length === 0}
                onClick={handleRunAiMatch}
                className="glass-btn-primary w-full inline-flex items-center justify-center gap-1.5 text-white text-xs font-semibold py-2 rounded-full disabled:opacity-50"
              >
                {matchingJobs ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Scoring Jobs...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" /> Calculate AI Match %
                  </>
                )}
              </button>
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
                Open Jobs ({jobs.length})
              </button>
              {loggedIn && (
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
              )}
              {profileId && (
                <Link
                  href={`/u/${profileId}`}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-emerald-800 hover:bg-emerald-50/70 transition"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  My Skill Passport
                </Link>
              )}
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

        {/* CENTER FEED: Search + Jobs / Applications Tabs */}
        <section className="lg:col-span-6 space-y-5">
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

          <div className="glass-card p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-lg font-extrabold text-slate-900">
                Recommended jobs for you
              </h1>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-5 border-b border-slate-200/80 text-sm">
              <button
                onClick={() => setActiveTab('recommended')}
                className={`pb-2.5 font-semibold transition border-b-2 ${
                  activeTab === 'recommended'
                    ? 'border-teal-700 text-teal-800'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Open Jobs ({filteredJobs.length})
              </button>
              {loggedIn && (
                <>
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
                </>
              )}
            </div>

            {/* Tab Content */}
            {loading ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Loading jobs...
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
                    const xray = jobMatches[job.id];
                    const isExpanded = expandedXrayId === job.id;

                    return (
                      <div
                        key={job.id}
                        className="p-4 rounded-2xl bg-white/65 dark:bg-slate-800/60 border border-slate-200/70 dark:border-white/10 space-y-3 hover:border-teal-300 transition"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-bold text-slate-900 capitalize">{job.title}</h3>
                              {xray && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedXrayId(isExpanded ? null : job.id)
                                  }
                                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border transition ${
                                    xray.matchScore >= 75
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : xray.matchScore >= 50
                                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                                      : 'bg-rose-50 text-rose-700 border-rose-200'
                                  }`}
                                >
                                  <Sparkles className="w-3 h-3" />
                                  {xray.matchScore}% Match
                                  {isExpanded ? (
                                    <ChevronUp className="w-3 h-3" />
                                  ) : (
                                    <ChevronDown className="w-3 h-3" />
                                  )}
                                </button>
                              )}
                            </div>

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

                        {xray && isExpanded && (
                          <div className="pt-3 border-t border-slate-200/70 space-y-2.5 text-xs">
                            {xray.matchedSkills?.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-emerald-800">Strong Match:</span>
                                {xray.matchedSkills.map((s) => (
                                  <span
                                    key={s}
                                    className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            )}

                            {xray.missingSkills?.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-amber-800 flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5" /> Skill Gaps:
                                </span>
                                {xray.missingSkills.map((s) => (
                                  <span
                                    key={s}
                                    className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            )}

                            {xray.tip && (
                              <p className="text-slate-700 bg-teal-50/70 border border-teal-200/70 rounded-xl p-2.5">
                                <strong>AI Screening Tip:</strong> {xray.tip}
                              </p>
                            )}
                          </div>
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
                    const rawStatus = (app.stage || app.status || 'applied').toLowerCase();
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

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
          Loading Slash Hire...
        </div>
      }
    >
      <CandidateHomeContent />
    </Suspense>
  );
}