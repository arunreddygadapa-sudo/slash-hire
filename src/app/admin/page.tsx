'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  Shield,
  Users,
  CreditCard,
  CheckCircle2,
  XCircle,
  PhoneCall,
  Lock,
  Loader2,
  FileText,
} from 'lucide-react';

interface RecruiterReq {
  id: string;
  user_id: string | null;
  full_name: string;
  work_email: string;
  mobile: string;
  company_name: string;
  company_website: string | null;
  company_size: string | null;
  designation: string | null;
  hiring_needs: string | null;
  status: string;
  created_at: string;
}

interface SubRow {
  id: string;
  employer_email: string;
  plan_id: string;
  plan_name: string;
  amount_inr: number;
  status: string;
  razorpay_payment_id: string | null;
  updated_at: string;
}

interface CandidateRow {
  id: string;
  full_name: string | null;
  email: string;
  phone: string | null;
  current_location: string | null;
  profile_completion: number | null;
  resume_url: string | null;
  skills: string[] | null;
}

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState<'approvals' | 'billing' | 'candidates'>('approvals');

  // Admin Login State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  // Data
  const [requests, setRequests] = useState<RecruiterReq[]>([]);
  const [subs, setSubs] = useState<SubRow[]>([]);
  const [candidates, setCandidates] = useState<CandidateRow[]>([]);

  const loadAdminData = async () => {
    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    setIsAdmin(true);

    const [reqRes, subRes, candRes] = await Promise.all([
      supabase.from('recruiter_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('employer_subscriptions').select('*').order('updated_at', { ascending: false }),
      supabase.from('candidate_profiles').select('*').order('updated_at', { ascending: false }),
    ]);

    if (reqRes.data) setRequests(reqRes.data as RecruiterReq[]);
    if (subRes.data) setSubs(subRes.data as SubRow[]);
    if (candRes.data) setCandidates(candRes.data as CandidateRow[]);
    setLoading(false);
  };

  useEffect(() => {
    loadAdminData();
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

    setSigningIn(false);
    loadAdminData();
  };

  const handleDecision = async (req: RecruiterReq, status: 'approved' | 'rejected') => {
    await supabase.from('recruiter_requests').update({ status }).eq('id', req.id);

    if (status === 'approved') {
      await supabase
        .from('profiles')
        .update({ role: 'recruiter' })
        .eq('email', req.work_email);
    }

    setRequests((prev) => prev.map((r) => (r.id === req.id ? { ...r, status } : r)));
  };

  const handlePlanChange = async (sub: SubRow, planId: string) => {
    const map: Record<string, { name: string; amt: number }> = {
      starter: { name: 'Starter', amt: 0 },
      growth: { name: 'Growth', amt: 4999 },
      enterprise: { name: 'Enterprise', amt: 14999 },
    };
    const next = map[planId];
    if (!next) return;

    await supabase
      .from('employer_subscriptions')
      .update({
        plan_id: planId,
        plan_name: next.name,
        amount_inr: next.amt,
        updated_at: new Date().toISOString(),
      })
      .eq('id', sub.id);

    setSubs((prev) =>
      prev.map((s) =>
        s.id === sub.id ? { ...s, plan_id: planId, plan_name: next.name, amount_inr: next.amt } : s
      )
    );
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto py-8 px-4">
        {loading ? (
          <div className="glass-card p-12 text-center text-sm text-slate-500">
            Loading Admin Console...
          </div>
        ) : !isAdmin ? (
          <div className="max-w-md mx-auto glass-card p-8 space-y-5 mt-8">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <h1 className="text-xl font-extrabold text-slate-900">Slash Hire Admin</h1>
              <p className="text-xs text-slate-500">Restricted to platform administrators.</p>
            </div>

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <input
                type="email"
                required
                placeholder="Admin email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
              />
              <input
                type="password"
                required
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
              />
              {authError && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={signingIn}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2"
              >
                {signingIn && <Loader2 className="w-4 h-4 animate-spin" />}
                Sign In as Admin
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
                  <Shield className="w-6 h-6 text-teal-700" />
                  Admin Monitoring &amp; Approvals
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Approve recruiter callbacks, manage billing plans, and track registered candidates.
                </p>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setActiveTab('approvals')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition ${
                  activeTab === 'approvals'
                    ? 'bg-teal-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                <PhoneCall className="w-3.5 h-3.5" />
                Recruiter Approvals ({requests.filter((r) => r.status === 'pending').length} pending)
              </button>
              <button
                onClick={() => setActiveTab('billing')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition ${
                  activeTab === 'billing'
                    ? 'bg-teal-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                Billing &amp; Plans ({subs.length})
              </button>
              <button
                onClick={() => setActiveTab('candidates')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition ${
                  activeTab === 'candidates'
                    ? 'bg-teal-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Candidate Tracking ({candidates.length})
              </button>
            </div>

            {/* TAB 1: Recruiter Approvals */}
            {activeTab === 'approvals' && (
              <div className="glass-card p-6 space-y-4">
                {requests.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-8">No recruiter callback requests yet.</p>
                ) : (
                  <div className="divide-y divide-slate-200/70">
                    {requests.map((req) => (
                      <div key={req.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900">{req.full_name}</span>
                            <span className="text-xs text-slate-500">• {req.designation} at {req.company_name}</span>
                            <span
                              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                                req.status === 'approved'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : req.status === 'rejected'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {req.status}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">
                            Email: <strong>{req.work_email}</strong> | Mobile: <strong>{req.mobile}</strong> | Size: {req.company_size}
                          </p>
                          {req.hiring_needs && (
                            <p className="text-xs text-slate-500">Needs: {req.hiring_needs}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {req.status !== 'approved' && (
                            <button
                              onClick={() => handleDecision(req, 'approved')}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                          )}
                          {req.status !== 'rejected' && (
                            <button
                              onClick={() => handleDecision(req, 'rejected')}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: Billing & Subscriptions */}
            {activeTab === 'billing' && (
              <div className="glass-card p-6 space-y-4">
                {subs.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-8">No employer subscriptions recorded yet.</p>
                ) : (
                  <div className="divide-y divide-slate-200/70">
                    {subs.map((sub) => (
                      <div key={sub.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{sub.employer_email}</p>
                          <p className="text-xs text-slate-500">
                            Plan: <strong>{sub.plan_name}</strong> (₹{sub.amount_inr}) • Payment ID: {sub.razorpay_payment_id || 'Manual'}
                          </p>
                        </div>
                        <select
                          value={sub.plan_id}
                          onChange={(e) => handlePlanChange(sub, e.target.value)}
                          className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-xl bg-white text-slate-800"
                        >
                          <option value="starter">Starter (₹0)</option>
                          <option value="growth">Growth (₹4,999)</option>
                          <option value="enterprise">Enterprise (₹14,999)</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: Candidate Tracking */}
            {activeTab === 'candidates' && (
              <div className="glass-card p-6 space-y-4">
                {candidates.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-8">No candidates registered yet.</p>
                ) : (
                  <div className="divide-y divide-slate-200/70">
                    {candidates.map((c) => (
                      <div key={c.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-1">
                          <p className="font-bold text-slate-900 text-sm">
                            {c.full_name || c.email}
                          </p>
                          <p className="text-xs text-slate-600">
                            {c.email} • {c.phone || 'No phone'} • {c.current_location || 'Location N/A'}
                          </p>
                          {c.skills && c.skills.length > 0 && (
                            <p className="text-[11px] text-teal-800">
                              Skills: {c.skills.slice(0, 6).join(', ')}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                            {c.profile_completion ?? 20}% Complete
                          </span>
                          {c.resume_url && (
                            <a
                              href={c.resume_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                            >
                              <FileText className="w-3.5 h-3.5" /> Resume
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}