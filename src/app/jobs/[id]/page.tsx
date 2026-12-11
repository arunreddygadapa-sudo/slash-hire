'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, MapPin, DollarSign, Upload, CheckCircle2, FileText } from 'lucide-react';

interface Job {
  id: string;
  title: string;
  location: string;
  salary_range: string;
  description: string;
  required_skills: string[];
}

function JobDetailContent() {
  const params = useParams();
  const jobId = params.id as string;

  const [job, setJob] = useState<Job | null>(null);
  const [loadingJob, setLoadingJob] = useState(true);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
  });
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function fetchJob() {
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', jobId)
        .single();

      if (!error && data) {
        setJob(data);
      }
      setLoadingJob(false);
    }

    if (jobId) fetchJob();
  }, [jobId]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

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

      // 4. Trigger automatic PDF parsing & ATS keyword scoring
      await fetch('/api/ats/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: newApp.id,
          resumeUrl: urlData.publicUrl,
          requiredSkills: job?.required_skills || [],
        }),
      });

      setSubmitted(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingJob) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
        Loading job details...
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4">
        <p className="text-slate-600">Job not found.</p>
        <Link href="/" className="text-blue-600 hover:underline">
          Back to Open Positions
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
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
            <h1 className="text-2xl font-bold text-slate-900">{job.title}</h1>

            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 mt-3 pb-6 border-b border-slate-100">
              <span className="flex items-center gap-1">
                <MapPin className="w-4 h-4" /> {job.location}
              </span>
              <span className="flex items-center gap-1">
                <DollarSign className="w-4 h-4" /> {job.salary_range}
              </span>
            </div>

            <div className="mt-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Required ATS Skills
              </h2>
              <div className="flex flex-wrap gap-2">
                {job.required_skills?.map((skill, idx) => (
                  <span
                    key={idx}
                    className="bg-blue-50 text-blue-700 text-xs font-medium px-3 py-1 rounded-full"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-8">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Job Description
              </h2>
              <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                {job.description}
              </p>
            </div>
          </div>

          {/* Right Column: Application Form */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit">
            {submitted ? (
              <div className="text-center py-8 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto" />
                <h2 className="text-xl font-bold text-slate-900">Application Sent!</h2>
                <p className="text-sm text-slate-600">
                  Your resume has been uploaded and scored for ATS screening.
                </p>
                <Link
                  href="/"
                  className="inline-block mt-4 text-sm font-medium text-blue-600 hover:underline"
                >
                  Browse more jobs
                </Link>
              </div>
            ) : (
              <>
                <h2 className="text-lg font-bold text-slate-900 mb-1">Apply for this Role</h2>
                <p className="text-xs text-slate-500 mb-5">
                  Upload your PDF resume for instant ATS matching.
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none text-slate-900"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none text-slate-900"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none text-slate-900"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Resume (PDF only)
                    </label>
                    <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition">
                      {resumeFile ? (
                        <div className="flex items-center gap-2 text-sm text-blue-600 font-medium px-3 text-center">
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
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2.5 rounded-lg transition disabled:opacity-50"
                  >
                    {submitting ? 'Uploading & Scoring...' : 'Submit Application'}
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
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
          Loading job details...
        </div>
      }
    >
      <JobDetailContent />
    </Suspense>
  );
}