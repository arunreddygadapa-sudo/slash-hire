'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  User,
  Upload,
  CheckCircle2,
  Save,
  Loader2,
  FileText,
  ArrowLeft,
} from 'lucide-react';

export default function CandidateProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [userId, setUserId] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    current_location: '',
    dob: '',
    gender: '',
    headline: '',
    skills: '',
    experience_years: '0',
    current_ctc: '',
    expected_ctc: '',
    notice_period: 'Immediate',
    education: '',
    resume_url: '',
  });
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      setUserId(user.id);
      const email = user.email || '';

      const { data } = await supabase
        .from('candidate_profiles')
        .select('*')
        .eq('email', email)
        .maybeSingle();

      setForm({
        full_name: data?.full_name || user.user_metadata?.full_name || '',
        email,
        phone: data?.phone || '',
        current_location: data?.current_location || '',
        dob: data?.dob || '',
        gender: data?.gender || '',
        headline: data?.headline || '',
        skills: Array.isArray(data?.skills) ? data.skills.join(', ') : '',
        experience_years: String(data?.experience_years ?? 0),
        current_ctc: data?.current_ctc || '',
        expected_ctc: data?.expected_ctc || '',
        notice_period: data?.notice_period || 'Immediate',
        education: data?.education || '',
        resume_url: data?.resume_url || '',
      });

      setLoading(false);
    }

    loadProfile();
  }, [router]);

  // Calculate Naukri-style Profile Completion %
  const fieldsToScore = [
    form.full_name,
    form.phone,
    form.current_location,
    form.dob,
    form.gender,
    form.headline,
    form.skills,
    form.current_ctc,
    form.expected_ctc,
    form.education,
    form.resume_url || resumeFile,
  ];
  const completionPct = Math.round(
    (fieldsToScore.filter(Boolean).length / fieldsToScore.length) * 100
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');

    let resumeUrl = form.resume_url;
    if (resumeFile && userId) {
      const filePath = `${userId}/${Date.now()}-${resumeFile.name}`;
      const { error: uploadErr } = await supabase.storage
        .from('resumes')
        .upload(filePath, resumeFile, { upsert: true });

      if (!uploadErr) {
        const { data: pub } = supabase.storage.from('resumes').getPublicUrl(filePath);
        resumeUrl = pub.publicUrl;
      }
    }

    const skillsArray = form.skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const { error } = await supabase.from('candidate_profiles').upsert(
      {
        email: form.email,
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        current_location: form.current_location.trim(),
        dob: form.dob || null,
        gender: form.gender || null,
        headline: form.headline.trim(),
        skills: skillsArray,
        experience_years: Number(form.experience_years) || 0,
        current_ctc: form.current_ctc.trim(),
        expected_ctc: form.expected_ctc.trim(),
        notice_period: form.notice_period,
        education: form.education.trim(),
        resume_url: resumeUrl || null,
        profile_completion: completionPct,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'email' }
    );

    if (!error) {
      setForm((prev) => ({ ...prev, resume_url: resumeUrl }));
      setResumeFile(null);
      setSavedMsg('Profile updated successfully!');
    } else {
      setSavedMsg('Error saving profile. Please try again.');
    }

    setSaving(false);
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto py-8 px-4 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Jobs
            </Link>
            <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
              <User className="w-6 h-6 text-teal-700" />
              Complete Your Candidate Profile
            </h1>
          </div>

          <div className="text-right">
            <span className="text-xs font-semibold text-slate-500">Profile Strength</span>
            <p className="text-2xl font-extrabold text-teal-700">{completionPct}%</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-teal-600 transition-all duration-500 rounded-full"
            style={{ width: `${completionPct}%` }}
          />
        </div>

        {loading ? (
          <div className="glass-card p-10 text-center text-sm text-slate-500">
            Loading profile...
          </div>
        ) : (
          <form onSubmit={handleSave} className="glass-card p-6 sm:p-8 space-y-6">
            {savedMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> {savedMsg}
              </div>
            )}

            {/* Personal Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={form.email}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-slate-100 text-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current Location</label>
                <input
                  type="text"
                  placeholder="Hyderabad, Telangana"
                  value={form.current_location}
                  onChange={(e) => setForm({ ...form, current_location: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={form.dob}
                  onChange={(e) => setForm({ ...form, dob: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Non-binary">Non-binary</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
            </div>

            {/* Professional Details (Naukri-style) */}
            <div className="pt-4 border-t border-slate-200/70 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Resume Headline
                </label>
                <input
                  type="text"
                  placeholder="e.g. Full Stack Developer | React, Next.js, Node.js | 3+ Years"
                  value={form.headline}
                  onChange={(e) => setForm({ ...form, headline: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Key Skills (comma-separated)
                </label>
                <textarea
                  rows={2}
                  placeholder="React, TypeScript, Next.js, Supabase, Node.js, SQL"
                  value={form.skills}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Experience (Yrs)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={form.experience_years}
                    onChange={(e) => setForm({ ...form, experience_years: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Current CTC
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 8 LPA"
                    value={form.current_ctc}
                    onChange={(e) => setForm({ ...form, current_ctc: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expected CTC
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 12 LPA"
                    value={form.expected_ctc}
                    onChange={(e) => setForm({ ...form, expected_ctc: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Notice Period
                  </label>
                  <select
                    value={form.notice_period}
                    onChange={(e) => setForm({ ...form, notice_period: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                  >
                    <option value="Immediate">Immediate</option>
                    <option value="15 Days">15 Days</option>
                    <option value="30 Days">30 Days</option>
                    <option value="60 Days">60 Days</option>
                    <option value="90 Days">90 Days</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Highest Education
                </label>
                <input
                  type="text"
                  placeholder="e.g. B.Tech in Computer Science — JNTU Hyderabad"
                  value={form.education}
                  onChange={(e) => setForm({ ...form, education: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                />
              </div>

              {/* Resume Upload */}
              <div className="p-4 rounded-xl border border-dashed border-teal-300 bg-teal-50/40 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <FileText className="w-6 h-6 text-teal-700" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">Resume / CV</p>
                    <p className="text-xs text-slate-500">
                      {resumeFile
                        ? `Selected: ${resumeFile.name}`
                        : form.resume_url
                        ? 'Resume uploaded and active'
                        : 'Upload PDF or DOCX (max 5MB)'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {form.resume_url && (
                    <a
                      href={form.resume_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      View Current
                    </a>
                  )}
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white border border-teal-300 text-teal-800 rounded-full cursor-pointer hover:bg-teal-50 transition">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Resume
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="glass-btn-primary inline-flex items-center gap-2 text-white text-sm font-semibold px-6 py-2.5 rounded-full disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving Profile...' : 'Save Profile'}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}