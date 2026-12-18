'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import ExternalJobsSection, {
  type ExternalApplicationItem,
} from '@/components/ExternalJobsSection';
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
  Mail,
  Phone,
  Layers,
  UserCheck,
  ExternalLink,
  Building2,
} from 'lucide-react';

interface JobItem {
  id: string;
  title: string;
  company_name?: string | null;
  company_logo_url?: string | null;
  location?: string | null;
  salary?: string | null;
  salary_disclosed?: boolean | null;
  employment_type?: string | null;
  work_mode?: string | null;
  experience_range?: string | null;
  closes_at?: string | null;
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
  applied: { label: 'Applied', badge: 'bg-white/80 text-neutral-800 border-black/15' },
  new: { label: 'Applied', badge: 'bg-white/80 text-neutral-800 border-black/15' },
  screening: { label: 'AI Screening', badge: 'bg-neutral-100 text-black border-black/20' },
  screened: { label: 'AI Screened', badge: 'bg-neutral-200 text-black border-black/25' },
  shortlisted: { label: 'Shortlisted', badge: 'bg-black text-white border-black' },
  interview: { label: 'Interview Stage', badge: 'bg-black text-white border-black' },
  offered: { label: 'Offered', badge: 'bg-black text-white border-black' },
  hired: { label: 'Selected / Hired', badge: 'bg-black text-white border-black' },
  rejected: { label: 'Not Selected', badge: 'bg-neutral-100 text-neutral-500 border-black/10' },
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

  // Indeed-style dual search bar state
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [locationTerm, setLocationTerm] = useState('');
  const [externalSearchTrigger, setExternalSearchTrigger] = useState(0);

  const [activeTab, setActiveTab] = useState<'recommended' | 'applies' | 'pending'>('recommended');
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [externalApps, setExternalApps] = useState<ExternalApplicationItem[]>([]);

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

      const jobsRes = await supabase
        .from('jobs')
        .select(
          'id, title, company_name, company_logo_url, location, salary, salary_disclosed, employment_type, work_mode, experience_range, closes_at, required_skills, description, created_at'
        )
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

      const { data: extAppsData } = await supabase
        .from('external_applications')
        .select('*')
        .eq('candidate_email', email.toLowerCase().trim())
        .order('created_at', { ascending: false });

      if (extAppsData) setExternalApps(extAppsData as ExternalApplicationItem[]);

      setLoading(false);
    }

    loadPortal();
  }, [router]);

  const handleUnifiedSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveTab('recommended');
    if (searchTerm.trim()) {
      setExternalSearchTrigger((prev) => prev + 1);
    }
  };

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
  const totalApplicationsCount = applications.length + externalApps.length;

  const q = searchTerm.trim().toLowerCase();
  const loc = locationTerm.trim().toLowerCase();

  const filteredJobs = jobs
    .filter((job) => {
      const matchesKeyword =
        !q ||
        job.title.toLowerCase().includes(q) ||
        (job.company_name || '').toLowerCase().includes(q) ||
        (job.required_skills || []).some((s) => s.toLowerCase().includes(q)) ||
        (job.description || '').toLowerCase().includes(q);

      const matchesLocation =
        !loc || (job.location || '').toLowerCase().includes(loc);

      return matchesKeyword && matchesLocation;
    })
    .sort((a, b) => {
      const scoreA = jobMatches[a.id]?.matchScore ?? -1;
      const scoreB = jobMatches[b.id]?.matchScore ?? -1;
      return scoreB - scoreA;
    });

  const filteredApps = applications.filter((app) => {
    const matchesKeyword = !q || (app.jobs?.title || '').toLowerCase().includes(q);
    const matchesLocation = !loc || (app.jobs?.location || '').toLowerCase().includes(loc);
    return matchesKeyword && matchesLocation;
  });

  const filteredExternalApps = externalApps.filter((app) => {
    const matchesKeyword =
      !q ||
      app.job_title.toLowerCase().includes(q) ||
      app.company.toLowerCase().includes(q);
    const matchesLocation = !loc || (app.location || '').toLowerCase().includes(loc);
    return matchesKeyword && matchesLocation;
  });

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      {/* Indeed-Style Monochrome Hero & Dual Search Bar */}
      <section className="max-w-5xl w-full mx-auto px-4 pt-10 pb-4 text-center space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 glass-pill px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest text-teal-800 dark:text-teal-300">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            A Cognisys IT Solutions Product
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-teal-800 dark:text-teal-400">
            Slash <span className="text-amber-600 dark:text-amber-400">Hire</span>
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600 max-w-xl mx-auto">
            AI-verified jobs, instant Skill-Gap X-Ray, adaptive video screening, and full-screen C-Agent interview integrity.
          </p>
        </div>

        {/* Indeed-Style Split Pill Search Bar */}
        <form
          onSubmit={handleUnifiedSearch}
          className="glass-pill rounded-2xl sm:rounded-full p-2 max-w-3xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <div className="flex items-center gap-2.5 flex-1 px-3 py-2">
            <Search className="w-4 h-4 text-neutral-500 shrink-0" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Job title, keywords, or skills"
              className="w-full bg-transparent text-sm text-black placeholder:text-neutral-500 focus:outline-none !border-0 !bg-transparent"
            />
          </div>

          <span className="hidden sm:block h-6 w-px bg-black/15" />

          <div className="flex items-center gap-2.5 flex-1 px-3 py-2 border-t sm:border-t-0 border-black/10">
            <MapPin className="w-4 h-4 text-neutral-500 shrink-0" />
            <input
              type="text"
              value={locationTerm}
              onChange={(e) => setLocationTerm(e.target.value)}
              placeholder='City, state, or "remote"'
              className="w-full bg-transparent text-sm text-black placeholder:text-neutral-500 focus:outline-none !border-0 !bg-transparent"
            />
          </div>

          <button
            type="submit"
            className="glass-btn-primary text-xs sm:text-sm font-semibold px-6 py-2.5 rounded-xl sm:rounded-full shrink-0"
          >
            Find jobs
          </button>
        </form>
      </section>

      {/* Main 3-Column Job Portal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT SIDEBAR: Profile Card / Sign In + AI Skill-Gap X-Ray */}
        <aside className="order-2 lg:order-1 lg:col-span-3 space-y-4">
          <div className="glass-card p-6 text-center space-y-4">
            {loggedIn ? (
              <>
                <div className="relative w-20 h-20 mx-auto rounded-full border-4 border-black dark:border-white bg-white/80 dark:bg-neutral-900 flex items-center justify-center text-2xl font-black text-black uppercase">
                  {userName.charAt(0)}
                  <span className="absolute -bottom-2 bg-black text-white dark:bg-white dark:text-black text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                    Active
                  </span>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-black capitalize">{userName}</h2>
                  <p className="text-xs text-neutral-600 truncate">{userEmail}</p>
                </div>

                <div className="rounded-2xl bg-white/60 dark:bg-neutral-900/60 border border-black/10 dark:border-white/15 p-3.5 text-left space-y-2">
                  <p className="text-xs font-bold text-black">Profile performance</p>
                  <div className="grid grid-cols-2 gap-2 divide-x divide-black/10">
                    <div>
                      <p className="text-[11px] text-neutral-600">Applications</p>
                      <p className="text-lg font-black text-black">{totalApplicationsCount}</p>
                    </div>
                    <div className="pl-3">
                      <p className="text-[11px] text-neutral-600">AI Screened</p>
                      <p className="text-lg font-black text-black">{screenedCount}</p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-3 py-2">
                <h2 className="text-lg font-extrabold text-black">
                  Find Verified Tech Jobs
                </h2>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Sign in to track your applications, complete AI video screenings, and unlock your Verified Skill Passport.
                </p>
                <Link
                  href="/login"
                  className="glass-btn-primary w-full inline-flex items-center justify-center gap-2 text-xs font-semibold py-2.5 rounded-full"
                >
                  <LogIn className="w-4 h-4" /> Candidate Sign In
                </Link>
              </div>
            )}

            {/* Live AI Match & Skill-Gap X-Ray Box */}
            <div className="rounded-2xl bg-white/60 dark:bg-neutral-900/60 border border-black/15 dark:border-white/15 p-3.5 text-left space-y-2.5">
              <p className="text-xs font-bold text-black flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-black" />
                AI Skill-Gap X-Ray
              </p>
              <textarea
                rows={2}
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="Your skills (e.g. React, Next.js, Python, SQL)"
                className="w-full p-2 text-xs rounded-xl border border-black/15 bg-white/90 text-black focus:outline-none focus:ring-2 focus:ring-black"
              />
              {matchError && <p className="text-[11px] font-semibold text-black">{matchError}</p>}
              <button
                type="button"
                disabled={matchingJobs || jobs.length === 0}
                onClick={handleRunAiMatch}
                className="glass-btn-primary w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold py-2 rounded-full disabled:opacity-50"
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
            <nav className="pt-2 border-t border-black/10 space-y-1 text-left">
              <button
                onClick={() => setActiveTab('recommended')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition ${
                  activeTab === 'recommended'
                    ? 'bg-black text-white dark:bg-white dark:text-black font-semibold'
                    : 'text-neutral-700 hover:bg-black/5'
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
                      ? 'bg-black text-white dark:bg-white dark:text-black font-semibold'
                      : 'text-neutral-700 hover:bg-black/5'
                  }`}
                >
                  <Briefcase className="w-4 h-4" />
                  My Applications ({totalApplicationsCount})
                </button>
              )}
              {profileId && (
                <Link
                  href={`/u/${profileId}`}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-neutral-800 hover:bg-black/5 transition"
                >
                  <ShieldCheck className="w-4 h-4 text-black" />
                  My Skill Passport
                </Link>
              )}
              <Link
                href="/download-agent"
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-neutral-800 hover:bg-black/5 transition"
              >
                <Download className="w-4 h-4 text-black" />
                Download C-Agent
              </Link>
            </nav>
          </div>
        </aside>

        {/* CENTER FEED: Jobs / Applications Tabs + External Web Jobs */}
        <section className="order-1 lg:order-2 lg:col-span-6 space-y-5">
          <div className="glass-card p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-black">
                Recommended jobs for you
              </h2>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-5 border-b border-black/10 text-sm">
              <button
                onClick={() => setActiveTab('recommended')}
                className={`pb-2.5 font-semibold transition border-b-2 ${
                  activeTab === 'recommended'
                    ? 'border-black dark:border-white text-black'
                    : 'border-transparent text-neutral-500 hover:text-black'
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
                        ? 'border-black dark:border-white text-black'
                        : 'border-transparent text-neutral-500 hover:text-black'
                    }`}
                  >
                    Applies ({filteredApps.length + filteredExternalApps.length})
                  </button>
                  <button
                    onClick={() => setActiveTab('pending')}
                    className={`pb-2.5 font-semibold transition border-b-2 ${
                      activeTab === 'pending'
                        ? 'border-black dark:border-white text-black'
                        : 'border-transparent text-neutral-500 hover:text-black'
                    }`}
                  >
                    Pending Screening ({pendingApps.length})
                  </button>
                </>
              )}
            </div>

            {/* Tab Content */}
            {loading ? (
              <div className="py-12 text-center text-sm text-neutral-500">
                Loading jobs...
              </div>
            ) : activeTab === 'recommended' ? (
              filteredJobs.length === 0 ? (
                <p className="py-10 text-center text-sm text-neutral-500">
                  No open jobs match your search right now.
                </p>
              ) : (
                <div className="grid gap-3.5">
                  {filteredJobs.map((job) => {
                    const alreadyApplied = appliedJobIds.has(job.id);
                    const isClosed = Boolean(
                      job.closes_at && new Date(job.closes_at).getTime() < Date.now()
                    );
                    const xray = jobMatches[job.id];
                    const isExpanded = expandedXrayId === job.id;

                    return (
                      <div
                        key={job.id}
                        className="p-4 rounded-2xl bg-white/70 dark:bg-neutral-900/65 border border-black/10 dark:border-white/15 space-y-3 hover:border-black/40 transition"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3">
                            {job.company_logo_url && (
                              <img
                                src={job.company_logo_url}
                                alt={job.company_name || 'Company logo'}
                                className="w-11 h-11 rounded-xl object-contain border border-black/10 bg-white p-1 shrink-0"
                              />
                            )}

                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-bold text-black capitalize">{job.title}</h3>
                                {xray && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedXrayId(isExpanded ? null : job.id)
                                    }
                                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border bg-black text-white border-black transition"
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

                              {job.company_name && (
                                <p className="text-xs font-semibold text-neutral-700 flex items-center gap-1">
                                  <Building2 className="w-3.5 h-3.5 text-neutral-500" />
                                  {job.company_name}
                                </p>
                              )}

                              <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-600">
                                {job.location && (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5 text-black" />
                                    {job.location}
                                  </span>
                                )}
                                {job.work_mode && (
                                  <span className="px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700 font-medium">
                                    {job.work_mode}
                                  </span>
                                )}
                                <span className="font-semibold text-black">
                                  {job.salary_disclosed === false
                                    ? 'Salary: Not Disclosed'
                                    : job.salary || 'Salary: Competitive'}
                                </span>
                                {job.closes_at && (
                                  <span
                                    className={`inline-flex items-center gap-1 font-medium ${
                                      isClosed ? 'text-rose-600' : 'text-teal-800'
                                    }`}
                                  >
                                    <Clock className="w-3.5 h-3.5" />
                                    {isClosed
                                      ? 'Closed'
                                      : `Closes ${new Date(job.closes_at).toLocaleDateString('en-IN', {
                                          day: 'numeric',
                                          month: 'short',
                                        })}`}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {alreadyApplied ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-black bg-white border border-black/20 px-3.5 py-2 rounded-full shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Applied
                            </span>
                          ) : isClosed ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 bg-neutral-200 px-3.5 py-2 rounded-full shrink-0 cursor-not-allowed">
                              Applications Closed
                            </span>
                          ) : (
                            <Link
                              href={`/jobs/${job.id}`}
                              className="glass-btn-primary inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-full shrink-0"
                            >
                              Apply Now
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          )}
                        </div>

                        {xray && isExpanded && (
                          <div className="pt-3 border-t border-black/10 space-y-2.5 text-xs">
                            {xray.matchedSkills?.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-black">Strong Match:</span>
                                {xray.matchedSkills.map((s) => (
                                  <span
                                    key={s}
                                    className="px-2 py-0.5 rounded-full bg-black text-white"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            )}

                            {xray.missingSkills?.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-neutral-700 flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5" /> Skill Gaps:
                                </span>
                                {xray.missingSkills.map((s) => (
                                  <span
                                    key={s}
                                    className="px-2 py-0.5 rounded-full bg-white text-neutral-800 border border-black/20"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            )}

                            {xray.tip && (
                              <p className="text-neutral-800 bg-white/80 border border-black/15 rounded-xl p-2.5">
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
            ) : activeTab === 'pending' ? (
              <div className="grid gap-3.5">
                {pendingApps.length === 0 ? (
                  <p className="py-10 text-center text-sm text-neutral-500">
                    All caught up! No pending AI screenings.
                  </p>
                ) : (
                  pendingApps.map((app) => {
                    const rawStatus = (app.stage || app.status || 'applied').toLowerCase();
                    const statusInfo = STATUS_STYLES[rawStatus] || {
                      label: rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1),
                      badge: 'bg-white text-neutral-800 border-black/15',
                    };

                    return (
                      <div
                        key={app.id}
                        className="p-4 rounded-2xl bg-white/70 dark:bg-neutral-900/65 border border-black/10 dark:border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-black capitalize">
                              {app.jobs?.title || 'Open Position'}
                            </h3>
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusInfo.badge}`}
                            >
                              {statusInfo.label}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-600">
                            Applied{' '}
                            {new Date(app.created_at).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </p>
                        </div>

                        <Link
                          href={`/screening/${app.id}`}
                          className="glass-btn-primary inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-full shrink-0"
                        >
                          <Video className="w-3.5 h-3.5" />
                          Start AI Screening
                        </Link>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="grid gap-3.5">
                {filteredApps.length === 0 && filteredExternalApps.length === 0 ? (
                  <p className="py-10 text-center text-sm text-neutral-500">
                    No applications found yet.
                  </p>
                ) : (
                  <>
                    {filteredApps.map((app) => {
                      const rawStatus = (app.stage || app.status || 'applied').toLowerCase();
                      const statusInfo = STATUS_STYLES[rawStatus] || {
                        label: rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1),
                        badge: 'bg-white text-neutral-800 border-black/15',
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
                          className="p-4 rounded-2xl bg-white/70 dark:bg-neutral-900/65 border border-black/10 dark:border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-bold text-black capitalize">
                                {app.jobs?.title || 'Open Position'}
                              </h3>
                              <span
                                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusInfo.badge}`}
                              >
                                {statusInfo.label}
                              </span>
                            </div>
                            <p className="text-xs text-neutral-600">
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
                              className="glass-btn-primary inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-full shrink-0"
                            >
                              <Video className="w-3.5 h-3.5" />
                              Start AI Screening
                            </Link>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-black bg-white border border-black/20 px-3 py-1.5 rounded-full shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Screened
                            </span>
                          )}
                        </div>
                      );
                    })}

                    {filteredExternalApps.map((ext) => (
                      <div
                        key={ext.id}
                        className="p-4 rounded-2xl bg-white/70 dark:bg-neutral-900/65 border border-black/10 dark:border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-black">{ext.job_title}</h3>
                            <span className="glass-pill px-2.5 py-0.5 rounded-full text-[11px] font-bold text-amber-700 dark:text-amber-400">
                              External · via {ext.via}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-600">
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="w-3.5 h-3.5" /> {ext.company}
                            </span>
                            {ext.location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5" /> {ext.location}
                              </span>
                            )}
                            <span>
                              Clicked{' '}
                              {new Date(ext.created_at).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                        </div>

                        <a
                          href={ext.apply_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="glass-btn-secondary inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-full shrink-0"
                        >
                          View Listing <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Live External Portal Search (Naukri, LinkedIn, Indeed via SERPHouse) */}
          <ExternalJobsSection
            query={searchTerm}
            location={locationTerm}
            searchTrigger={externalSearchTrigger}
            userEmail={userEmail}
            candidateSkills={skillsInput}
            onExternalApply={(newApp) =>
              setExternalApps((prev) => [newApp, ...prev])
            }
          />
        </section>

        {/* RIGHT SIDEBAR: C-Agent Download & Free Interview Tips */}
        <aside className="order-3 lg:col-span-3 space-y-4">
          <div className="glass-card p-5 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-black bg-white/80 border border-black/15 px-2.5 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              Desktop Companion
            </div>
            <h3 className="font-bold text-black">Install C-Agent</h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Full-screen interview integrity companion required for verified AI video screenings and smoother camera &amp; mic performance.
            </p>
            <Link
              href="/download-agent"
              className="glass-btn-primary w-full inline-flex items-center justify-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-full"
            >
              <Download className="w-4 h-4" />
              Download C-Agent
            </Link>
          </div>

          <div className="glass-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-black font-bold text-sm">
              <BookOpen className="w-4 h-4" />
              AI Screening Tips
            </div>
            <ul className="space-y-2 text-xs text-neutral-600 leading-relaxed">
              <li>• Keep your camera at eye level with clear front lighting.</li>
              <li>• Structure answers using Situation, Action, and Result.</li>
              <li>• Use a quiet space and launch C-Agent in full-screen before recording.</li>
            </ul>
          </div>
        </aside>
      </main>

      {/* INFORMATIVE PLATFORM SECTION: How Slash Hire Works & Why It's Different */}
      <section className="max-w-7xl w-full mx-auto px-4 pt-12 pb-6 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">
            Inside Slash Hire
          </p>
          <h2 className="text-2xl sm:text-3xl font-black text-black tracking-tight">
            Hiring Built on Verified Proof, Not Resume Spam
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600">
            Engineered by Cognisys IT Solutions to give genuine candidates a fast lane to hiring managers while protecting employers from proxy interviews.
          </p>
        </div>

        {/* 3 Core Product Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-black text-white flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-black">1. AI Skill-Gap X-Ray</h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Before you apply, Slash Hire analyzes your skills against the role, highlights matched strengths and missing gaps, and gives tailored screening tips.
            </p>
          </div>

          <div className="glass-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-black text-white flex items-center justify-center">
              <Video className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-black">2. Adaptive Video Screening</h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Skip repetitive L1 recruiter calls. Record a structured AI screening once to generate a Verified Skill Passport and Zero-Login Client Dossier.
            </p>
          </div>

          <div className="glass-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-black text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-black">3. Full-Screen C-Agent Shield</h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Our desktop companion runs in full-screen during active interviews to verify authenticity and generate a live 0–100% Trust Score for employers.
            </p>
          </div>
        </div>

        {/* How It Works for Candidates vs Recruiters */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-black font-extrabold text-base">
              <UserCheck className="w-5 h-5" /> For Candidates
            </div>
            <ul className="space-y-2.5 text-xs text-neutral-700 leading-relaxed">
              <li><strong>• Verified Profile:</strong> Build your profile once with skills, CTC, notice period, and resume.</li>
              <li><strong>• Real-Time ATS Status:</strong> Never get ghosted—track every stage from Applied to Interview.</li>
              <li><strong>• Shareable Skill Passport:</strong> Stand out to top employers with AI-verified proof of skill.</li>
            </ul>
            <Link
              href="/profile"
              className="glass-btn-secondary inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-full"
            >
              Complete Your Profile <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="glass-card p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-black font-extrabold text-base">
              <Layers className="w-5 h-5" /> For Recruiters &amp; Hiring Teams
            </div>
            <ul className="space-y-2.5 text-xs text-neutral-700 leading-relaxed">
              <li><strong>• Pre-Verified Talent Pool:</strong> Review AI-screened candidates with Trust Scores in 60 seconds.</li>
              <li><strong>• End-to-End ATS Pipeline:</strong> Manage jobs, stages, analytics, and client submissions in one place.</li>
              <li><strong>• Dedicated Onboarding:</strong> Fast callback setup with flexible monthly plans.</li>
            </ul>
            <Link
              href="/recruiter/signup"
              className="glass-btn-primary inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-full"
            >
              Request Recruiter Callback <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Direct Contact Strip */}
        <div className="glass-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-extrabold text-black">
              Have Questions? Talk to the Slash Hire Team
            </h3>
            <p className="text-xs text-neutral-600">
              A Cognisys IT Solutions Product — Candidate &amp; Employer Support
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-black">
            <a href="mailto:Support@slashhire.in" className="inline-flex items-center gap-1.5 hover:underline">
              <Mail className="w-4 h-4" /> Support@slashhire.in
            </a>
            <a href="tel:+919885550735" className="inline-flex items-center gap-1.5 hover:underline">
              <Phone className="w-4 h-4" /> +91 9885550735
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-neutral-500 text-sm">
          Loading Slash Hire...
        </div>
      }
    >
      <CandidateHomeContent />
    </Suspense>
  );
}