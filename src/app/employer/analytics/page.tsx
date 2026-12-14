'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  BarChart3,
  Briefcase,
  Users,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

interface JobRow {
  id: string;
  title: string;
  status?: string | null;
}

interface AppRow {
  id: string;
  job_id: string;
  stage: string;
  ats_match_score: number | null;
  created_at: string;
}

interface ScreeningRow {
  id: string;
  status: string;
  ai_score: number | null;
}

interface InterviewRow {
  id: string;
  trust_score: number | null;
  status: string;
}

export default function EmployerAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [apps, setApps] = useState<AppRow[]>([]);
  const [screenings, setScreenings] = useState<ScreeningRow[]>([]);
  const [interviews, setInterviews] = useState<InterviewRow[]>([]);

  useEffect(() => {
    async function loadMetrics() {
      setLoading(true);
      const [jobsRes, appsRes, screenRes, intRes] = await Promise.all([
        supabase.from('jobs').select('id, title, status'),
        supabase.from('applications').select('id, job_id, stage, ats_match_score, created_at'),
        supabase.from('ai_screenings').select('id, status, ai_score'),
        supabase.from('interviews').select('id, trust_score, status'),
      ]);

      if (jobsRes.data) setJobs(jobsRes.data as JobRow[]);
      if (appsRes.data) setApps(appsRes.data as AppRow[]);
      if (screenRes.data) setScreenings(screenRes.data as ScreeningRow[]);
      if (intRes.data) setInterviews(intRes.data as InterviewRow[]);
      setLoading(false);
    }

    loadMetrics();
  }, []);

  // KPI Calculations
  const totalJobs = jobs.length;
  const openJobs = jobs.filter((j) => (j.status || 'open') === 'open').length;
  const totalApps = apps.length;

  const scoredApps = apps.filter((a) => typeof a.ats_match_score === 'number');
  const avgAtsScore =
    scoredApps.length > 0
      ? Math.round(
          scoredApps.reduce((sum, a) => sum + (a.ats_match_score || 0), 0) /
            scoredApps.length
        )
      : 0;

  const completedScreenings = screenings.filter(
    (s) => s.status === 'passed' || s.status === 'failed'
  );
  const passedScreenings = completedScreenings.filter((s) => s.status === 'passed');
  const screeningPassRate =
    completedScreenings.length > 0
      ? Math.round((passedScreenings.length / completedScreenings.length) * 100)
      : 0;

  const scoredInterviews = interviews.filter((i) => typeof i.trust_score === 'number');
  const avgTrustScore =
    scoredInterviews.length > 0
      ? Math.round(
          scoredInterviews.reduce((sum, i) => sum + (i.trust_score || 100), 0) /
            scoredInterviews.length
        )
      : 100;

  // Pipeline Funnel Counts
  const funnel = [
    {
      label: 'Applied',
      count: apps.filter((a) => a.stage === 'applied').length,
      color: 'bg-slate-500',
    },
    {
      label: 'AI Screened / Shortlisted',
      count: apps.filter((a) => a.stage === 'screened' || a.stage === 'shortlisted').length,
      color: 'bg-teal-600',
    },
    {
      label: 'Interview',
      count: apps.filter((a) => a.stage === 'interview').length,
      color: 'bg-amber-500',
    },
    {
      label: 'Offered',
      count: apps.filter((a) => a.stage === 'offered').length,
      color: 'bg-emerald-600',
    },
    {
      label: 'Rejected',
      count: apps.filter((a) => a.stage === 'rejected').length,
      color: 'bg-rose-500',
    },
  ];

  // Top Jobs by Applicant Volume
  const jobStats = jobs
    .map((j) => {
      const jobApps = apps.filter((a) => a.job_id === j.id);
      const interviewed = jobApps.filter(
        (a) => a.stage === 'interview' || a.stage === 'offered'
      ).length;
      return {
        id: j.id,
        title: j.title,
        applicants: jobApps.length,
        interviewed,
      };
    })
    .sort((a, b) => b.applicants - a.applicants)
    .slice(0, 6);

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto py-8 px-4 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-teal-600" />
              Recruiter Analytics
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Live hiring funnel, AI screening conversion, and C-Agent integrity benchmarks.
            </p>
          </div>

          <Link
            href="/employer/pipeline"
            className="glass-btn-primary inline-flex items-center gap-1.5 text-white text-xs font-semibold px-4 py-2.5 rounded-full"
          >
            Open ATS Pipeline <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="glass-card p-12 text-center text-slate-500 text-sm">
            Loading live analytics...
          </div>
        ) : (
          <>
            {/* Top 4 KPI Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-card p-5 space-y-2">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold uppercase">Total Applicants</span>
                  <Users className="w-4 h-4 text-teal-600" />
                </div>
                <p className="text-3xl font-extrabold text-slate-900">{totalApps}</p>
                <p className="text-xs text-slate-500">
                  Across {openJobs} open / {totalJobs} total roles
                </p>
              </div>

              <div className="glass-card p-5 space-y-2">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold uppercase">Avg ATS Match</span>
                  <Sparkles className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-3xl font-extrabold text-teal-800">{avgAtsScore}%</p>
                <p className="text-xs text-slate-500">
                  Based on {scoredApps.length} AI-scored resumes
                </p>
              </div>

              <div className="glass-card p-5 space-y-2">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold uppercase">AI Screening Pass</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-3xl font-extrabold text-emerald-700">
                  {screeningPassRate}%
                </p>
                <p className="text-xs text-slate-500">
                  {passedScreenings.length} passed of {completedScreenings.length} completed
                </p>
              </div>

              <div className="glass-card p-5 space-y-2">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold uppercase">Avg Trust Score</span>
                  <ShieldCheck className="w-4 h-4 text-teal-700" />
                </div>
                <p className="text-3xl font-extrabold text-slate-900">{avgTrustScore}%</p>
                <p className="text-xs text-slate-500">
                  {interviews.length} C-Agent monitored interviews
                </p>
              </div>
            </section>

            {/* Funnel & Top Roles Grid */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Pipeline Funnel */}
              <div className="glass-card p-6 space-y-4">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <TrendingUp className="w-4 h-4 text-teal-700" />
                  Pipeline Conversion Funnel
                </div>

                <div className="space-y-3.5">
                  {funnel.map((stage) => {
                    const pct =
                      totalApps > 0 ? Math.round((stage.count / totalApps) * 100) : 0;
                    return (
                      <div key={stage.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">{stage.label}</span>
                          <span className="font-bold text-slate-900">
                            {stage.count}{' '}
                            <span className="text-slate-400 font-normal">({pct}%)</span>
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${stage.color}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Top Performing Roles */}
              <div className="glass-card p-6 space-y-4">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <Briefcase className="w-4 h-4 text-amber-600" />
                  Top Roles by Applicant Volume
                </div>

                {jobStats.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">
                    Post a job to see role-level analytics.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200/70">
                    {jobStats.map((job) => (
                      <div
                        key={job.id}
                        className="py-3 flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="font-semibold text-slate-800 truncate">
                          {job.title}
                        </span>
                        <div className="flex items-center gap-3 shrink-0 text-xs">
                          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
                            {job.applicants} applied
                          </span>
                          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                            {job.interviewed} advanced
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}