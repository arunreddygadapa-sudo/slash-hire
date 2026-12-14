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
} from 'lucide-react';

export default function RecruiterPortalPage() {
  const [loading, setLoading] = useState(true);
  const [isRecruiter, setIsRecruiter] = useState(false);
  const [recruiterName, setRecruiterName] = useState('Recruiter');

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
        .select('role, full_name')
        .eq('id', user.id)
        .single();

      if (profile?.role === 'recruiter' || profile?.role === 'admin') {
        setIsRecruiter(true);
        setRecruiterName(profile.full_name || user.email?.split('@')[0] || 'Recruiter');

        const [jobsRes, appsRes, poolRes] = await Promise.all([
          supabase.from('jobs').select('id', { count: 'exact', head: true }),
          supabase.from('applications').select('id', { count: 'exact', head: true }),
          supabase.from('candidate_profiles').select('id', { count: 'exact', head: true }),
        ]);

        setStats({
          jobs: jobsRes.count || 0,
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
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full mb-2">
                  <ShieldCheck className="w-3.5 h-3.5" /> Recruiter Command Center
                </div>
                <h1 className="text-2xl font-extrabold text-slate-900 capitalize">
                  Welcome back, {recruiterName}
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Manage your open roles, AI-screened candidates, and client dossiers from one workspace.
                </p>
              </div>

              <Link
                href="/employer/jobs/new"
                className="glass-btn-primary inline-flex items-center gap-2 text-white text-sm font-semibold px-5 py-2.5 rounded-full"
              >
                <PlusCircle className="w-4 h-4" /> Post a New Job
              </Link>
            </div>

            {/* Quick Live Stats */}
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="glass-card p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">Total Jobs</p>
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
                    Manage your Slash Hire subscription and Razorpay upgrades.
                  </p>
                </div>
              </Link>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}