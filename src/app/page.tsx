import { Suspense } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { MapPin, DollarSign } from 'lucide-react';
import Navbar from '@/components/Navbar';

async function JobList() {
  const { data: jobs, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('status', 'open')
    .order('created_at', { ascending: false });

  if (error) {
    return (
      <div className="p-4 bg-red-50 text-red-700 rounded-lg border border-red-200">
        Error loading jobs: {error.message}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {jobs && jobs.length > 0 ? (
        jobs.map((job) => (
          <div
            key={job.id}
            className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:border-teal-300 transition"
          >
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">{job.title}</h2>
                <div className="flex items-center gap-4 text-sm text-slate-500 mt-2">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> {job.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <DollarSign className="w-4 h-4" /> {job.salary_range}
                  </span>
                </div>
              </div>
              <Link
                href={`/jobs/${job.id}`}
                className="bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
              >
                Apply Now
              </Link>
            </div>

            <p className="text-slate-600 text-sm mt-4 line-clamp-2">{job.description}</p>

            <div className="flex flex-wrap gap-2 mt-4">
              {job.required_skills?.map((skill: string, idx: number) => (
                <span
                  key={idx}
                  className="bg-teal-50 text-teal-700 text-xs font-medium px-2.5 py-1 rounded-full"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        ))
      ) : (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
          <p className="text-slate-500">
            No jobs posted yet. Sign in as a Recruiter to post your first listing.
          </p>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="max-w-4xl mx-auto py-10 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Open Positions</h1>
          <p className="text-slate-600 mt-1">Find your next role powered by AI-verified hiring.</p>
        </div>

        <Suspense fallback={<div className="text-slate-500">Loading open positions...</div>}>
          <JobList />
        </Suspense>
      </main>
    </div>
  );
}