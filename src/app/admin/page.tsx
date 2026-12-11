'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  Shield,
  Users,
  Briefcase,
  Sparkles,
  FileText,
  Trash2,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

interface Profile {
  id: string;
  email?: string;
  full_name?: string;
  role: string;
}

interface Job {
  id: string;
  title: string;
  location: string;
  status: string;
  created_at: string;
}

interface Candidate {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  location: string | null;
  skills: string[];
  resume_url: string | null;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'users' | 'jobs' | 'talent'>('users');

  const [stats, setStats] = useState({
    users: 0,
    jobs: 0,
    candidates: 0,
    passedScreenings: 0,
  });

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);

  useEffect(() => {
    async function initAdmin() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      const { data: myProfile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (myProfile?.role !== 'admin') {
        setAuthorized(false);
        setLoading(false);
        return;
      }

      setAuthorized(true);
      await loadAllData();
      setLoading(false);
    }

    initAdmin();
  }, [router]);

  async function loadAllData() {
    const [profilesRes, jobsRes, candidatesRes, screeningsRes] = await Promise.all([
      supabase.from('profiles').select('*').order('id'),
      supabase.from('jobs').select('*').order('created_at', { ascending: false }),
      supabase.from('candidate_profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('ai_screenings').select('id').eq('status', 'passed'),
    ]);

    const pData = profilesRes.data || [];
    const jData = jobsRes.data || [];
    const cData = candidatesRes.data || [];
    const sData = screeningsRes.data || [];

    setProfiles(pData);
    setJobs(jData);
    setCandidates(cData);
    setStats({
      users: pData.length,
      jobs: jData.length,
      candidates: cData.length,
      passedScreenings: sData.length,
    });
  }

  const handleRoleChange = async (userId: string, newRole: string) => {
    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', userId);

    if (!error) {
      setProfiles((prev) =>
        prev.map((p) => (p.id === userId ? { ...p, role: newRole } : p))
      );
    } else {
      alert('Failed to update role: ' + error.message);
    }
  };

  const handleToggleJobStatus = async (job: Job) => {
    const nextStatus = job.status === 'open' ? 'closed' : 'open';
    const { error } = await supabase
      .from('jobs')
      .update({ status: nextStatus })
      .eq('id', job.id);

    if (!error) {
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, status: nextStatus } : j))
      );
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    if (!confirm('Delete this job permanently?')) return;
    const { error } = await supabase.from('jobs').delete().eq('id', jobId);
    if (!error) {
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-slate-500">
          Verifying Admin access...
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center p-6">
          <Shield className="w-12 h-12 text-rose-500" />
          <h1 className="text-xl font-bold text-slate-900">Access Denied</h1>
          <p className="text-sm text-slate-600">
            This portal is restricted to Slash Hire Administrators.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto py-8 px-4 space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-slate-900 text-white rounded-xl">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Slash Hire Admin Portal</h1>
            <p className="text-sm text-slate-500">
              Manage recruiters, jobs, and the central candidate database.
            </p>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase">Registered Users</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stats.users}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase">Total Jobs</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stats.jobs}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase">Talent Pool Profiles</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1">{stats.candidates}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase">AI Round 1 Passed</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.passedScreenings}</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 border-b border-slate-200 pb-2">
          <button
            onClick={() => setActiveTab('users')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition ${
              activeTab === 'users'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Users className="w-4 h-4" /> Users & Roles
          </button>
          <button
            onClick={() => setActiveTab('jobs')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition ${
              activeTab === 'jobs'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Briefcase className="w-4 h-4" /> All Jobs
          </button>
          <button
            onClick={() => setActiveTab('talent')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition ${
              activeTab === 'talent'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4" /> Talent Pool
          </button>
        </div>

        {/* Tab 1: Users & Roles */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-5 py-3 font-semibold">User ID</th>
                  <th className="px-5 py-3 font-semibold">Current Role</th>
                  <th className="px-5 py-3 font-semibold">Change Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {profiles.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3 font-mono text-xs text-slate-700">{p.id}</td>
                    <td className="px-5 py-3">
                      <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-slate-100 text-slate-700 capitalize">
                        {p.role}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <select
                        value={p.role}
                        onChange={(e) => handleRoleChange(p.id, e.target.value)}
                        className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
                      >
                        <option value="candidate">Candidate</option>
                        <option value="recruiter">Recruiter</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: All Jobs */}
        {activeTab === 'jobs' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-5 py-3 font-semibold">Job Title</th>
                  <th className="px-5 py-3 font-semibold">Location</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="px-5 py-3 font-medium text-slate-900">{job.title}</td>
                    <td className="px-5 py-3 text-slate-600">{job.location}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                          job.status === 'open'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {job.status === 'open' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {job.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right space-x-2">
                      <button
                        onClick={() => handleToggleJobStatus(job)}
                        className="text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                      >
                        {job.status === 'open' ? 'Close' : 'Reopen'}
                      </button>
                      <button
                        onClick={() => handleDeleteJob(job.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Central Talent Pool */}
        {activeTab === 'talent' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-5 py-3 font-semibold">Candidate</th>
                  <th className="px-5 py-3 font-semibold">Contact</th>
                  <th className="px-5 py-3 font-semibold">Skills</th>
                  <th className="px-5 py-3 font-semibold text-right">Resume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {candidates.map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{c.full_name}</div>
                      <div className="text-xs text-slate-500">{c.location || '—'}</div>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      <div>{c.email}</div>
                      <div>{c.phone || '—'}</div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(c.skills || []).map((s) => (
                          <span
                            key={s}
                            className="px-2 py-0.5 text-xs bg-indigo-50 text-indigo-700 rounded"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      {c.resume_url ? (
                        <a
                          href={c.resume_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                        >
                          <FileText className="w-3.5 h-3.5" /> View PDF
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}