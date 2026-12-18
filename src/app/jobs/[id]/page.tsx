'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  ArrowLeft,
  MapPin,
  IndianRupee,
  Upload,
  FileText,
  Sparkles,
  Building2,
  Clock,
  Briefcase,
  Lock,
} from 'lucide-react';

interface Job {
  id: string;
  title: string;
  company_name?: string | null;
  company_logo_url?: string | null;
  location?: string | null;
  salary?: string | null;
  salary_range?: string | null;
  salary_disclosed?: boolean | null;
  employment_type?: string | null;
  work_mode?: string | null;
  experience_range?: string | null;
  description: string;
  requirements?: string | null;
  nice_to_have?: string | null;
  required_skills?: string[] | null;
  closes_at?: string | null;
  created_at?: string;
}

function buildJobPostingSchema(job: Job) {
  const datePosted = job.created_at
    ? new Date(job.created_at).toISOString()
    : new Date().toISOString();

  const validThroughDate = job.closes_at
    ? new Date(job.closes_at)
    : new Date(new Date(datePosted).getTime() + 60 * 24 * 60 * 60 * 1000);

  const isRemote =
    (job.location || '').toLowerCase().includes('remote') ||
    (job.work_mode || '').toLowerCase() === 'remote';

  return {
    '@context': 'https://schema.org/',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description || `${job.title} opening on Slash Hire.`,
    datePosted,
    validThrough: validThroughDate.toISOString(),
    employmentType: (job.employment_type || 'FULL_TIME').toUpperCase().replace('-', '_'),
    directApply: true,
    hiringOrganization: {
      '@type': 'Organization',
      name: job.company_name || 'Slash Hire — Cognisys IT Solutions',
      sameAs: 'https://slashhire.in',
      logo: job.company_logo_url || 'https://slashhire.in/icon.png',
    },
    ...(isRemote
      ? {
          jobLocationType: 'TELECOMMUTE',
          applicantLocationRequirements: {
            '@type': 'Country',
            name: 'India',
          },
        }
      : {
          jobLocation: {
            '@type': 'Place',
            address: {
              '@type': 'PostalAddress',
              addressLocality: job.location || 'Hyderabad',
              addressCountry: 'IN',
            },
          },
        }),
    ...(job.required_skills?.length
      ? { skills: job.required_skills.join(', ') }
      : {}),
  };
}

function JobDetailContent() {
  const params = useParams();
  const router = useRouter();
  const jobId = params.id as string;

  const [job, setJob] = useState<Job | null>(null);
  const [loadingJob, setLoadingJob] = useState(true);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    location: '',
    skills: '',
  });
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function fetchJob() {
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', jobId)
        .single();

      if (!error && data) {
        setJob(data as Job);
      }
      setLoadingJob(false);
    }

    if (jobId) fetchJob();
  }, [jobId]);

  const isClosed = Boolean(
    job?.closes_at && new Date(job.closes_at).getTime() < Date.now()
  );

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (isClosed) {
      setErrorMsg('Applications for this position are now closed.');
      return;
    }

    if (!resumeFile) {
      setErrorMsg('Please upload your PDF resume.');
      return;
    }

    if (resumeFile.type !== 'application/pdf') {
      setErrorMsg('Only PDF files are supported right now.');
      return;
    }

    setSubmitting(true);

    try {
      // 1. Upload PDF to Supabase Storage ('resumes' bucket)
      const fileExt = resumeFile.name.split('.').pop();
      const fileName = `${jobId}/${Date.now()}-${formData.fullName.replace(/\s+/g, '_')}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('resumes')
        .upload(fileName, resumeFile);

      if (uploadError) throw uploadError;

      // 2. Get the public URL of the uploaded resume
      const { data: urlData } = supabase.storage
        .from('resumes')
        .getPublicUrl(fileName);

      // 3. Save application record to PostgreSQL and return the new ID
      const { data: newApp, error: insertError } = await supabase
        .from('applications')
        .insert([
          {
            job_id: jobId,
            candidate_name: formData.fullName,
            candidate_email: formData.email,
            candidate_phone: formData.phone,
            resume_url: urlData.publicUrl,
            stage: 'applied',
          },
        ])
        .select('id')
        .single();

      if (insertError) throw insertError;

      // 4. Upsert candidate into the central Talent Pool (candidate_profiles)
      const skillsArray = formData.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await supabase.from('candidate_profiles').upsert(
        {
          full_name: formData.fullName,
          email: formData.email.toLowerCase().trim(),
          phone: formData.phone,
          location: formData.location,
          skills: skillsArray,
          resume_url: urlData.publicUrl,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'email' }
      );

      // 5. Trigger automatic PDF parsing & ATS keyword scoring
      await fetch('/api/ats/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: newApp.id,
          resumeUrl: urlData.publicUrl,
          requiredSkills: job?.required_skills || [],
        }),
      });

      // 6. Initialize Round 1 AI-Only Screening session
      const { data: screening, error: screeningError } = await supabase
        .from('ai_screenings')
        .insert([
          {
            application_id: newApp.id,
            job_id: jobId,
            candidate_email: formData.email.toLowerCase().trim(),
            status: 'pending',
          },
        ])
        .select('id')
        .single();

      if (screeningError) throw screeningError;

      // 7. Redirect candidate directly to their AI Round 1 Screening
      router.push(`/screening/${screening.id}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingJob) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center text-slate-500">
        Loading job details...
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-transparent flex flex-col items-center justify-center gap-4">
        <p className="text-slate-600">Job not found.</p>
        <Link href="/" className="text-teal-600 hover:underline">
          Back to Open Positions
        </Link>
      </div>
    );
  }

  const jobPostingSchema = buildJobPostingSchema(job);
  const salaryLabel =
    job.salary_disclosed === false
      ? 'Not Disclosed'
      : job.salary || job.salary_range || 'Competitive';

  return (
    <div className="min-h-screen bg-transparent py-10 px-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPostingSchema) }}
      />

      <div className="max-w-4xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Open Positions
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Full Job Description */}
          <div className="lg:col-span-2 bg-white p-8 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-start gap-4">
              {job.company_logo_url && (
                <img
                  src={job.company_logo_url}
                  alt={job.company_name || 'Company logo'}
                  className="w-14 h-14 rounded-xl object-contain border border-slate-200 bg-white p-1.5 shrink-0"
                />
              )}
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{job.title}</h1>
                {job.company_name && (
                  <p className="text-sm font-semibold text-slate-600 flex items-center gap-1.5 mt-1">
                    <Building2 className="w-4 h-4 text-slate-400" />
                    {job.company_name}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 mt-4 pb-6 border-b border-slate-100">
              {job.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-slate-400" /> {job.location}
                </span>
              )}
              <span className="flex items-center gap-1 font-medium text-slate-800">
                <IndianRupee className="w-4 h-4 text-slate-400" /> {salaryLabel}
              </span>
              {job.employment_type && (
                <span className="flex items-center gap-1">
                  <Briefcase className="w-4 h-4 text-slate-400" /> {job.employment_type}
                </span>
              )}
              {job.work_mode && (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                  {job.work_mode}
                </span>
              )}
              {job.experience_range && (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                  Exp: {job.experience_range}
                </span>
              )}
              {job.closes_at && (
                <span
                  className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                    isClosed
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-teal-50 text-teal-800 border border-teal-200'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {isClosed
                    ? 'Applications Closed'
                    : `Closes ${new Date(job.closes_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}`}
                </span>
              )}
            </div>

            {job.required_skills && job.required_skills.length > 0 && (
              <div className="mt-6">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Required ATS Skills
                </h2>
                <div className="flex flex-wrap gap-2">
                  {job.required_skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="bg-teal-50 text-teal-700 text-xs font-medium px-3 py-1 rounded-full"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-8">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Job Description
              </h2>
              <p className="text-slate-700 whitespace-pre-line leading-relaxed text-sm">
                {job.description}
              </p>
            </div>

            {job.requirements && (
              <div className="mt-8">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Requirements
                </h2>
                <p className="text-slate-700 whitespace-pre-line leading-relaxed text-sm">
                  {job.requirements}
                </p>
              </div>
            )}

            {job.nice_to_have && (
              <div className="mt-8">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Nice to Have
                </h2>
                <p className="text-slate-700 whitespace-pre-line leading-relaxed text-sm">
                  {job.nice_to_have}
                </p>
              </div>
            )}
          </div>

          {/* Right Column: Application Form or Closed Notice */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit">
            {isClosed ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                  <Lock className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">Applications Closed</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  The application deadline for this role has passed
                  {job.closes_at
                    ? ` (${new Date(job.closes_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })})`
                    : ''}
                  . Explore other open verified positions on Slash Hire.
                </p>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2.5 rounded-lg transition"
                >
                  Browse Open Jobs
                </Link>
              </div>
            ) : (
              <>
                <h2 className="text-lg font-bold text-slate-900 mb-1">Apply for this Role</h2>
                <p className="text-xs text-slate-500 mb-5">
                  Upload your PDF resume and complete your instant Round 1 AI Screening.
                </p>

                {errorMsg && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleApply} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none text-slate-900"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="rahul@example.com"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none text-slate-900"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none text-slate-900"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Current Location
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Hyderabad, India"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none text-slate-900"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Your Key Skills (comma-separated)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="React, Next.js, Node.js, SQL"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none text-slate-900"
                      value={formData.skills}
                      onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Resume (PDF only)
                    </label>
                    <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition">
                      {resumeFile ? (
                        <div className="flex items-center gap-2 text-sm text-teal-600 font-medium px-3 text-center">
                          <FileText className="w-5 h-5 shrink-0" />
                          <span className="truncate max-w-[180px]">{resumeFile.name}</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center text-slate-500">
                          <Upload className="w-5 h-5 mb-1" />
                          <span className="text-xs">Click to upload PDF</span>
                        </div>
                      )}
                      <input
                        type="file"
                        accept=".pdf"
                        className="hidden"
                        onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold py-2.5 rounded-lg transition disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4" />
                    {submitting ? 'Preparing AI Round 1...' : 'Apply & Start AI Screening'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function JobDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-transparent flex items-center justify-center text-slate-500">
          Loading job details...
        </div>
      }
    >
      <JobDetailContent />
    </Suspense>
  );
}