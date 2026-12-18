'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  Briefcase,
  Users,
  BarChart3,
  CreditCard,
  PlusCircle,
  Kanban,
  ShieldCheck,
  Loader2,
  ArrowRight,
  Lock,
  Clock,
  MapPin,
  Trash2,
  XCircle,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';

interface RecruiterPlanInfo {
  role: string;
  full_name: string | null;
  company_name: string | null;
  plan_tier: string | null;
  plan_status: string | null;
  plan_expires_at: string | null;
  job_limit: number | null;
}

interface PostedJob {
  id: string;
  title: string;
  company_name?: string | null;
  location?: string | null;
  salary?: string | null;
  salary_disclosed?: boolean | null;
  closes_at?: string | null;
  created_at: string;
}

export default function RecruiterPortalPage() {
  const [loading, setLoading] = useState(true);
  const [isRecruiter, setIsRecruiter] = useState(false);
  const [recruiterName, setRecruiterName] = useState('Recruiter');
  const [planInfo, setPlanInfo] = useState<RecruiterPlanInfo | null>(null);
  const [myJobs, setMyJobs] = useState<PostedJob[]>([]);
  const [jobActionId, setJobActionId] = useState<string | null>(null);

  // Recruiter Login State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  // Quick Stats
  const [stats, setStats] = useState({ jobs: 0, applicants: 0, talentPool: 0 });

  const checkSession = async () => {
    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, full_name, company_name, plan_tier, plan_status, plan_expires_at, job_limit')
        .eq('id', user.id)
        .single();

      if (profile?.role === 'recruiter' || profile?.role === 'admin') {
        setIsRecruiter(true);
        setPlanInfo(profile as RecruiterPlanInfo);
        setRecruiterName(profile.full_name || user.email?.split('@')[0] || 'Recruiter');

        const jobsQuery =
          profile.role === 'admin'
            ? supabase
                .from('jobs')
                .select('id, title, company_name, location, salary, salary_disclosed, closes_at, created_at')
                .order('created_at', { ascending: false })
            : supabase
                .from('jobs')
                .select('id, title, company_name, location, salary, salary_disclosed, closes_at, created_at')
                .eq('recruiter_id', user.id)
                .order('created_at', { ascending: false });

        const [myJobsRes, jobsCountRes, appsRes, poolRes] = await Promise.all([
          jobsQuery,
          supabase.from('jobs').select('id', { count: 'exact', head: true }),
          supabase.from('applications').select('id', { count: 'exact', head: true }),
          supabase.from('candidate_profiles').select('id', { count: 'exact', head: true }),
        ]);

        if (myJobsRes.data) setMyJobs(myJobsRes.data as PostedJob[]);

        setStats({
          jobs: profile.role === 'admin' ? jobsCountRes.count || 0 : myJobsRes.data?.length || 0,
          applicants: appsRes.count || 0,
          talentPool: poolRes.count || 0,
        });
      } else {
        setIsRecruiter(false);
      }
    } else {
      setIsRecruiter(false);
    }

    setLoading(false);
  };

  useEffect(() => {
    checkSession();
  }, []);

  const handleRecruiterLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setSigningIn(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.user) {
      setAuthError(error?.message || 'Invalid credentials.');
      setSigningIn(false);
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    if (profile?.role !== 'recruiter' && profile?.role !== 'admin') {
      await supabase.auth.signOut();
      setAuthError('This portal is for Recruiter accounts only. Candidates can sign in on the main site.');
      setSigningIn(false);
      return;
    }

    setSigningIn(false);
    window.location.reload();
  };

  const handleCloseJobNow = async (jobId: string) => {
    setJobActionId(jobId);
    const closedTime = new Date(Date.now() - 60 * 1000).toISOString();
    const { error } = await supabase
      .from('jobs')
      .update({ closes_at: closedTime })
      .eq('id', jobId);

    if (!error) {
      setMyJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, closes_at: closedTime } : j))
      );
    }
    setJobActionId(null);
  };

  const handleReopenJob = async (jobId: string) => {
    setJobActionId(jobId);
    const nextDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString();
    const { error } = await supabase
      .from('jobs')
      .update({ closes_at: nextDate })
      .eq('id', jobId);

    if (!error) {
      setMyJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, closes_at: nextDate } : j))
      );
    }
    setJobActionId(null);
  };

  const handleDeleteJob = async (jobId: string) => {
    if (!confirm('Delete this job posting permanently?')) return;
    setJobActionId(jobId);
    const { error } = await supabase.from('jobs').delete().eq('id', jobId);
    if (!error) {
      setMyJobs((prev) => prev.filter((j) => j.id !== jobId));
      setStats((prev) => ({ ...prev, jobs: Math.max(0, prev.jobs - 1) }));
    }
    setJobActionId(null);
  };

  const isPlanActive =
    planInfo?.role === 'admin' ||
    (planInfo?.plan_status === 'active' &&
      Boolean(
        planInfo?.plan_expires_at &&
          new Date(planInfo.plan_expires_at).getTime() > Date.now()
      ));

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto py-10 px-4">
        {loading ? (
          <div className="glass-card p-12 text-center text-sm text-slate-500">
            Loading Recruiter Portal...
          </div>
        ) : !isRecruiter ? (
          <div className="max-w-md mx-auto glass-card p-8 space-y-6 mt-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Slash Hire Recruiter Portal
              </h1>
              <p className="text-xs text-slate-500">
                Sign in with your employer credentials to manage pipelines, AI dossiers, and C-Agent interviews.
              </p>
            </div>

            <form onSubmit={handleRecruiterLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="recruiter@company.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white text-slate-900 focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white text-slate-900 focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              {authError && (
                <p className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="glass-btn-primary w-full inline-flex items-center justify-center gap-2 text-white text-sm font-semibold py-2.5 rounded-full disabled:opacity-50"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Signing in...
                  </>
                ) : (
                  <>Sign In to Recruiter Portal</>
                )}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Welcome Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5" /> Recruiter Command Center
                  </span>
                  {planInfo && (
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full uppercase ${
                        isPlanActive
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {planInfo.plan_tier || 'Starter'} · {isPlanActive ? 'Active' : planInfo.plan_status || 'Inactive'}
                      {planInfo.plan_expires_at && isPlanActive
                        ? ` (Until ${new Date(planInfo.plan_expires_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })})`
                        : ''}
                    </span>
                  )}
                </div>
                <h1 className="text-2xl font-extrabold text-slate-900 capitalize">
                  Welcome back, {recruiterName}
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Manage your open roles, AI-screened candidates, and client dossiers from one workspace.
                </p>
              </div>

              <Link
                href="/recruiter/post-job"
                className="glass-btn-primary inline-flex items-center gap-2 text-white text-sm font-semibold px-5 py-2.5 rounded-full"
              >
                <PlusCircle className="w-4 h-4" /> Post a New Job
              </Link>
            </div>

            {/* Inactive / Pending Plan Banner */}
            {!isPlanActive && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-amber-900 font-medium">
                  Your recruiter plan is currently <strong>{planInfo?.plan_status || 'inactive'}</strong>. Activate or renew your 30-day / 365-day plan to unlock job posting.
                </p>
                <Link
                  href="/employer/billing"
                  className="px-4 py-1.5 rounded-full text-xs font-bold bg-slate-900 text-white hover:bg-slate-800"
                >
                  View Plans &amp; Renew
                </Link>
              </div>
            )}

            {/* Quick Live Stats */}
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="glass-card p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">Your Posted Jobs</p>
                <p className="text-3xl font-extrabold text-slate-900 mt-1">{stats.jobs}</p>
              </div>
              <div className="glass-card p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">Pipeline Applicants</p>
                <p className="text-3xl font-extrabold text-teal-800 mt-1">{stats.applicants}</p>
              </div>
              <div className="glass-card p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">Talent Pool Profiles</p>
                <p className="text-3xl font-extrabold text-amber-600 mt-1">{stats.talentPool}</p>
              </div>
            </section>

            {/* Quick Navigation Cards */}
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link
                href="/employer/pipeline"
                className="glass-card p-5 hover:border-teal-400 transition group space-y-3"
              >
                <Kanban className="w-6 h-6 text-teal-700" />
                <div>
                  <h2 className="font-bold text-slate-900 flex items-center justify-between">
                    ATS Pipeline
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 transition" />
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Review screenings, send Client Dossiers, and launch C-Agent interviews.
                  </p>
                </div>
              </Link>

              <Link
                href="/employer/talent-pool"
                className="glass-card p-5 hover:border-teal-400 transition group space-y-3"
              >
                <Users className="w-6 h-6 text-amber-600" />
                <div>
                  <h2 className="font-bold text-slate-900 flex items-center justify-between">
                    AI Talent Pool
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 transition" />
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Paste any client JD to AI-rank candidates and inspect Skill Passports.
                  </p>
                </div>
              </Link>

              <Link
                href="/employer/analytics"
                className="glass-card p-5 hover:border-teal-400 transition group space-y-3"
              >
                <BarChart3 className="w-6 h-6 text-emerald-600" />
                <div>
                  <h2 className="font-bold text-slate-900 flex items-center justify-between">
                    Analytics
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 transition" />
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Track conversion funnels, AI screening pass rates, and Trust Scores.
                  </p>
                </div>
              </Link>

              <Link
                href="/employer/billing"
                className="glass-card p-5 hover:border-teal-400 transition group space-y-3"
              >
                <CreditCard className="w-6 h-6 text-slate-700" />
                <div>
                  <h2 className="font-bold text-slate-900 flex items-center justify-between">
                    Plans &amp; Billing
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 transition" />
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage your Slash Hire subscription and plan renewals.
                  </p>
                </div>
              </Link>
            </section>

            {/* Manage Posted Jobs */}
            <section className="glass-card p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-teal-700" />
                  Manage Posted Jobs ({myJobs.length})
                </h2>
                <Link
                  href="/recruiter/post-job"
                  className="text-xs font-bold text-teal-700 hover:underline"
                >
                  + New Job
                </Link>
              </div>

              {myJobs.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  You haven&apos;t posted any jobs yet. Click <strong>Post a New Job</strong> to publish your first role.
                </p>
              ) : (
                <div className="divide-y divide-slate-200/70">
                  {myJobs.map((job) => {
                    const isClosed = Boolean(
                      job.closes_at && new Date(job.closes_at).getTime() < Date.now()
                    );
                    const isBusy = jobActionId === job.id;

                    return (
                      <div
                        key={job.id}
                        className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900">{job.title}</span>
                            <span
                              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                                isClosed
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {isClosed ? 'Closed' : 'Open'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            {job.location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5" /> {job.location}
                              </span>
                            )}
                            <span>
                              {job.salary_disclosed === false
                                ? 'Salary: Not Disclosed'
                                : job.salary || 'Salary: Competitive'}
                            </span>
                            {job.closes_at && (
                              <span className="inline-flex items-center gap-1">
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

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Link
                            href={`/jobs/${job.id}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> View
                          </Link>

                          {isClosed ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReopenJob(job.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white disabled:opacity-50"
                            >
                              <RefreshCw className="w-3.5 h-3.5" /> Reopen (+15d)
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleCloseJobNow(job.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Close Now
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteJob(job.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}