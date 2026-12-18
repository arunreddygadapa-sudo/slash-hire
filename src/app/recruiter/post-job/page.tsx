'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  Briefcase,
  Building2,
  MapPin,
  IndianRupee,
  CalendarClock,
  Upload,
  Loader2,
  CheckCircle2,
  Lock,
  Sparkles,
} from 'lucide-react';

interface RecruiterProfile {
  id: string;
  role: string;
  company_name: string | null;
  plan_tier: string | null;
  plan_status: string | null;
  plan_expires_at: string | null;
  job_limit: number | null;
}

function addDaysToIsoDate(days: number) {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return d.toISOString().split('T')[0];
}

export default function PostJobPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<RecruiterProfile | null>(null);
  const [isPlanActive, setIsPlanActive] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>('');
  const [location, setLocation] = useState('');
  const [salaryDisclosed, setSalaryDisclosed] = useState(true);
  const [salary, setSalary] = useState('');
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [workMode, setWorkMode] = useState('Hybrid');
  const [experienceRange, setExperienceRange] = useState('');
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [niceToHave, setNiceToHave] = useState('');
  const [closesAt, setClosesAt] = useState('');
  const [minCloseDate, setMinCloseDate] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    setClosesAt(addDaysToIsoDate(15));
    setMinCloseDate(addDaysToIsoDate(1));

    const loadProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from('profiles')
        .select('id, role, company_name, plan_tier, plan_status, plan_expires_at, job_limit')
        .eq('id', user.id)
        .single();

      if (data) {
        const rec = data as RecruiterProfile;
        setProfile(rec);
        if (rec.company_name) setCompanyName(rec.company_name);

        const now = new Date();
        const expiresAt = rec.plan_expires_at ? new Date(rec.plan_expires_at) : null;
        const active =
          rec.role === 'admin' ||
          (rec.plan_status === 'active' && Boolean(expiresAt && expiresAt.getTime() > now.getTime()));

        setIsPlanActive(active);
      }
      setLoading(false);
    };

    loadProfile();
  }, []);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        setErrorMsg('Please sign in to post a job.');
        setSubmitting(false);
        return;
      }

      // 1. Upload Company Logo to Supabase Storage if selected
      let companyLogoUrl: string | null = null;
      if (logoFile) {
        const ext = logoFile.name.split('.').pop() || 'png';
        const filePath = `${session.user.id}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('company-logos')
          .upload(filePath, logoFile, { upsert: true });

        if (uploadError) {
          setErrorMsg(`Logo upload failed: ${uploadError.message}`);
          setSubmitting(false);
          return;
        }

        const { data: publicUrlData } = supabase.storage
          .from('company-logos')
          .getPublicUrl(filePath);
        companyLogoUrl = publicUrlData.publicUrl;
      }

      // 2. Submit Job to Server API (enforces plan & expiry)
      const res = await fetch('/api/recruiter/jobs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          title,
          companyName,
          companyLogoUrl,
          location,
          salary,
          salaryDisclosed,
          employmentType,
          workMode,
          experienceRange,
          description,
          requirements,
          niceToHave,
          closesAt: `${closesAt}T23:59:59.000Z`,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not publish job.');
      } else {
        setSuccessMsg('Job published successfully! Candidates can now apply until the closing date.');
        setTitle('');
        setLocation('');
        setSalary('');
        setExperienceRange('');
        setDescription('');
        setRequirements('');
        setNiceToHave('');
        setLogoFile(null);
        setLogoPreview('');
      }
    } catch {
      setErrorMsg('Network error while publishing job.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-10">
        {loading ? (
          <div className="glass-card p-12 text-center text-sm text-slate-500">
            Checking your recruiter plan status...
          </div>
        ) : !profile ? (
          <div className="glass-card p-8 text-center space-y-4 max-w-md mx-auto">
            <Lock className="w-8 h-8 text-slate-700 mx-auto" />
            <h1 className="text-xl font-extrabold text-slate-900">Recruiter Login Required</h1>
            <p className="text-xs text-slate-600">
              Please sign in with your recruiter account to post jobs on Slash Hire.
            </p>
            <Link
              href="/login"
              className="glass-btn-primary inline-flex items-center justify-center px-6 py-2.5 rounded-full text-xs font-bold"
            >
              Sign In
            </Link>
          </div>
        ) : !isPlanActive ? (
          <div className="glass-card p-8 text-center space-y-4 max-w-lg mx-auto border-2 border-amber-300">
            <Lock className="w-9 h-9 text-amber-600 mx-auto" />
            <h1 className="text-2xl font-black text-slate-900">
              Job Posting Locked ({profile.plan_status?.toUpperCase() || 'INACTIVE'})
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your <strong>{profile.plan_tier?.toUpperCase() || 'Starter'}</strong> plan is currently{' '}
              <strong>{profile.plan_status || 'inactive'}</strong>
              {profile.plan_expires_at
                ? ` (expired on ${new Date(profile.plan_expires_at).toLocaleDateString('en-IN')})`
                : ''}
              . Activate or renew your 30-day or 365-day plan to unlock job posting.
            </p>
            <div className="pt-2">
              <Link
                href="/employer/billing"
                className="glass-btn-primary inline-flex items-center justify-center px-6 py-2.5 rounded-full text-xs font-bold"
              >
                View Plans &amp; Renew Access
              </Link>
            </div>
          </div>
        ) : (
          <div className="glass-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-800">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  {profile.plan_tier || 'Starter'} Plan Active
                  {profile.plan_expires_at &&
                    ` · Valid until ${new Date(profile.plan_expires_at).toLocaleDateString('en-IN')}`}
                </div>
                <h1 className="text-2xl font-black text-black mt-1">Post a Verified Job</h1>
              </div>
              <Link
                href="/recruiter"
                className="glass-btn-secondary px-4 py-2 rounded-full text-xs font-bold"
              >
                Back to Dashboard
              </Link>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {successMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Company Logo + Company Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-bold text-black mb-1">
                    Company Name *
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Cognisys IT Solutions"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-black mb-1">
                    Company Logo (PNG / JPG)
                  </label>
                  <div className="flex items-center gap-3">
                    {logoPreview && (
                      <img
                        src={logoPreview}
                        alt="Company logo preview"
                        className="w-10 h-10 rounded-lg object-contain border border-black/10 bg-white p-1"
                      />
                    )}
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-black/15 bg-white text-xs font-bold text-black hover:bg-neutral-50">
                      <Upload className="w-3.5 h-3.5" />
                      {logoFile ? 'Change Logo' : 'Upload Logo'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Job Title + Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-black mb-1">Job Title *</label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Senior React Developer"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-black mb-1">Location *</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Hyderabad / Remote"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black"
                    />
                  </div>
                </div>
              </div>

              {/* Employment Type + Work Mode + Experience */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-black mb-1">Employment Type</label>
                  <select
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Internship">Internship</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-black mb-1">Work Mode</label>
                  <select
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black"
                  >
                    <option value="On-site">On-site</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Remote">Remote</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-black mb-1">Experience Range</label>
                  <input
                    type="text"
                    placeholder="e.g. 2–5 Years"
                    value={experienceRange}
                    onChange={(e) => setExperienceRange(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black"
                  />
                </div>
              </div>

              {/* Salary + Non-Disclosure Toggle + Closes In */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-black">Salary / CTC</label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!salaryDisclosed}
                        onChange={(e) => setSalaryDisclosed(!e.target.checked)}
                        className="rounded"
                      />
                      Non-Disclosure (Hide Salary)
                    </label>
                  </div>
                  <div className="relative">
                    <IndianRupee className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      disabled={!salaryDisclosed}
                      placeholder={salaryDisclosed ? 'e.g. ₹8 LPA – ₹14 LPA' : 'Not Disclosed'}
                      value={salaryDisclosed ? salary : 'Not Disclosed'}
                      onChange={(e) => setSalary(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black disabled:bg-neutral-100 disabled:text-neutral-500"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-black">Applications Close On *</label>
                    <div className="flex gap-1">
                      {[7, 15, 30].map((days) => (
                        <button
                          key={days}
                          type="button"
                          onClick={() => setClosesAt(addDaysToIsoDate(days))}
                          className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-neutral-100 hover:bg-black hover:text-white text-neutral-700 transition"
                        >
                          {days}d
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="relative">
                    <CalendarClock className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
                    <input
                      type="date"
                      required
                      min={minCloseDate}
                      value={closesAt}
                      onChange={(e) => setClosesAt(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black"
                    />
                  </div>
                </div>
              </div>

              {/* Job Description */}
              <div>
                <label className="block text-xs font-bold text-black mb-1">
                  Complete Job Description *
                </label>
                <textarea
                  required
                  rows={5}
                  placeholder="Describe the role, day-to-day responsibilities, and team..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 text-sm rounded-xl border border-black/15 bg-white text-black"
                />
              </div>

              {/* Requirements + Nice to Have */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-black mb-1">
                    Requirements (Must-Have Skills)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="• 3+ years in React & TypeScript&#10;• Experience with REST APIs & SQL"
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    className="w-full p-3 text-sm rounded-xl border border-black/15 bg-white text-black"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-black mb-1">
                    Nice to Have (Bonus Skills)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="• Next.js App Router & Tailwind CSS&#10;• Cloud deployment experience"
                    value={niceToHave}
                    onChange={(e) => setNiceToHave(e.target.value)}
                    className="w-full p-3 text-sm rounded-xl border border-black/15 bg-white text-black"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="glass-btn-primary w-full py-3 rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Publishing Job...
                  </>
                ) : (
                  'Publish Verified Job'
                )}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}