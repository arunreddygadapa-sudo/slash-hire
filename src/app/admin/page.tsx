'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Lock,
  Loader2,
  ShieldCheck,
  LogOut,
  CheckCircle2,
  XCircle,
  Building2,
  Mail,
  Phone,
  Globe,
  Clock,
  RefreshCw,
} from 'lucide-react';

interface RecruiterRecord {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  company_name: string | null;
  company_logo_url: string | null;
  company_website: string | null;
  company_details: string | null;
  plan_tier: string | null;
  billing_cycle: string | null;
  plan_status: string | null;
  plan_expires_at: string | null;
  created_at?: string;
}

export default function StandaloneAdminPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // Login State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  // Recruiters Review State
  const [recruiters, setRecruiters] = useState<RecruiterRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'active' | 'inactive'>('pending');

  const loadRecruiters = async () => {
    setLoadingData(true);
    const { data } = await supabase
      .from('profiles')
      .select(
        'id, email, full_name, phone, company_name, company_logo_url, company_website, company_details, plan_tier, billing_cycle, plan_status, plan_expires_at'
      )
      .eq('role', 'recruiter')
      .order('id', { ascending: false });

    if (data) setRecruiters(data as RecruiterRecord[]);
    setLoadingData(false);
  };

  useEffect(() => {
    const init = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();

        if (profile?.role === 'admin') {
          setIsAdmin(true);
          await loadRecruiters();
        }
      }
      setCheckingAuth(false);
    };

    init();
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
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

    if (profile?.role !== 'admin') {
      await supabase.auth.signOut();
      setAuthError('Access denied. Admin credentials required.');
      setSigningIn(false);
      return;
    }

    setIsAdmin(true);
    setSigningIn(false);
    await loadRecruiters();
  };

  const handleUpdatePlan = async (rec: RecruiterRecord, status: 'active' | 'inactive', days = 30) => {
    setActionId(rec.id);
    const expiresAt =
      status === 'active'
        ? new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
        : null;

    const jobLimit =
      rec.plan_tier === 'agency' ? 9999 : rec.plan_tier === 'growth' ? 15 : 5;

    const { error } = await supabase
      .from('profiles')
      .update({
        plan_status: status,
        plan_expires_at: expiresAt,
        job_limit: jobLimit,
      })
      .eq('id', rec.id);

    if (!error) {
      setRecruiters((prev) =>
        prev.map((r) =>
          r.id === rec.id
            ? { ...r, plan_status: status, plan_expires_at: expiresAt }
            : r
        )
      );
    }
    setActionId(null);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsAdmin(false);
  };

  const filteredRecruiters = recruiters.filter((r) => {
    const st = (r.plan_status || 'pending').toLowerCase();
    if (filter === 'all') return true;
    return st === filter;
  });

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Verifying admin session...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-black text-slate-900">Slash Hire Admin</h1>
            <p className="text-xs text-slate-500">Restricted to platform administrators.</p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <input
              type="email"
              required
              placeholder="Admin Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 text-slate-900"
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 text-slate-900"
            />

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {signingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Signing in...
                </>
              ) : (
                'Sign In as Admin'
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Standalone Admin-Only Top Bar */}
      <header className="bg-slate-950 text-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <span className="font-black tracking-tight">Slash Hire Admin Portal</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadRecruiters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-black text-slate-900">
            Recruiter Registrations &amp; Approvals
          </h1>
          <div className="flex items-center gap-2">
            {(['pending', 'active', 'inactive', 'all'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize transition ${
                  filter === tab
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Recruiter Cards */}
        {loadingData ? (
          <div className="bg-white rounded-2xl p-10 text-center text-sm text-slate-500 border border-slate-200">
            Loading recruiter applications...
          </div>
        ) : filteredRecruiters.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center text-sm text-slate-500 border border-slate-200">
            No recruiters found in <strong>{filter}</strong> status.
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredRecruiters.map((rec) => {
              const busy = actionId === rec.id;
              const status = (rec.plan_status || 'pending').toLowerCase();

              return (
                <div
                  key={rec.id}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      {rec.company_logo_url ? (
                        <img
                          src={rec.company_logo_url}
                          alt={rec.company_name || 'Logo'}
                          className="w-14 h-14 rounded-xl object-contain border border-slate-200 bg-white p-1 shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                          <Building2 className="w-6 h-6" />
                        </div>
                      )}

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-extrabold text-slate-900">
                            {rec.company_name || 'Unnamed Company'}
                          </h2>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                              status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : status === 'pending'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {status}
                          </span>
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 uppercase">
                            {rec.plan_tier || 'starter'} · {rec.billing_cycle || 'monthly'}
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-slate-700">
                          Display Name: {rec.full_name || 'N/A'}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5" /> {rec.email}
                          </span>
                          {rec.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3.5 h-3.5" /> {rec.phone}
                            </span>
                          )}
                          {rec.company_website && (
                            <a
                              href={rec.company_website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-teal-700 hover:underline"
                            >
                              <Globe className="w-3.5 h-3.5" /> Website
                            </a>
                          )}
                          {rec.plan_expires_at && status === 'active' && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                              <Clock className="w-3.5 h-3.5" />
                              Expires{' '}
                              {new Date(rec.plan_expires_at).toLocaleDateString('en-IN')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleUpdatePlan(rec, 'active', 30)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve (+30d)
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleUpdatePlan(rec, 'active', 365)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve (+365d)
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleUpdatePlan(rec, 'inactive')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject / Disable
                      </button>
                    </div>
                  </div>

                  {rec.company_details && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 whitespace-pre-line">
                      <strong className="block text-slate-900 mb-1">Company Details:</strong>
                      {rec.company_details}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}