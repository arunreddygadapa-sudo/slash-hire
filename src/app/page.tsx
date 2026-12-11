'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  Search,
  MapPin,
  DollarSign,
  Sparkles,
  ArrowRight,
  Briefcase,
} from 'lucide-react';

interface Job {
  id: string;
  title: string;
  location: string | null;
  salary_range?: string | null;
  salary?: string | null;
  description: string | null;
  skills: string[] | null;
  created_at: string;
}

export default function HomePage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');

  useEffect(() => {
    async function fetchJobs() {
      setLoading(true);
      const { data } = await supabase
        .from('jobs')
        .select('*')
        .order('created_at', { ascending: false });

      if (data) setJobs(data as Job[]);
      setLoading(false);
    }

    fetchJobs();
  }, []);

  const filteredJobs = jobs.filter((job) => {
    const q = searchQuery.toLowerCase().trim();
    const loc = locationQuery.toLowerCase().trim();

    const matchesQuery =
      !q ||
      (job.title || '').toLowerCase().includes(q) ||
      (job.description || '').toLowerCase().includes(q) ||
      (job.skills || []).some((s) => s.toLowerCase().includes(q));

    const matchesLocation =
      !loc || (job.location || '').toLowerCase().includes(loc);

    return matchesQuery && matchesLocation;
  });

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-10 space-y-10">
        {/* iOS 27 Glassy Hero Section */}
        <section className="glass-card p-8 md:p-10 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50/80 border border-teal-200/80 text-teal-800 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            AI-Verified Recruitment Platform
          </div>

          <div className="space-y-2 max-w-2xl mx-auto">
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-slate-900">
              Find Your Next Role on{' '}
              <span className="text-teal-700">Slash</span>{' '}
              <span className="text-amber-600">Hire</span>
            </h1>
            <p className="text-sm md:text-base text-slate-600">
              Apply in seconds, complete instant AI Video Screening, and get fast-tracked directly to hiring managers.
            </p>
          </div>

          {/* Integrated Glass Search Bar */}
          <div className="max-w-3xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-3 pt-2">
            <div className="md:col-span-7 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search role or skill (e.g., Python, React, Next.js)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 text-sm bg-white/80 backdrop-blur-md border border-white/90 rounded-full shadow-sm focus:ring-2 focus:ring-teal-600 outline-none text-slate-900"
              />
            </div>

            <div className="md:col-span-5 relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Location (e.g., Hyderabad, Remote)..."
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 text-sm bg-white/80 backdrop-blur-md border border-white/90 rounded-full shadow-sm focus:ring-2 focus:ring-teal-600 outline-none text-slate-900"
              />
            </div>
          </div>
        </section>

        {/* Open Positions List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-teal-700" />
              Open Positions
            </h2>
            <span className="text-xs font-semibold text-teal-800 bg-teal-50/80 border border-teal-200/80 px-3 py-1 rounded-full">
              {filteredJobs.length} {filteredJobs.length === 1 ? 'role' : 'roles'} available
            </span>
          </div>

          {loading ? (
            <div className="glass-card p-12 text-center text-slate-500">
              Loading open positions...
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="glass-card p-12 text-center space-y-2">
              <p className="text-slate-700 font-semibold">No matching roles found.</p>
              <p className="text-xs text-slate-500">
                Try clearing your search filters to view all open positions.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredJobs.map((job) => {
                const salaryDisplay = job.salary_range || job.salary;

                return (
                  <div
                    key={job.id}
                    className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 transition hover:-translate-y-0.5"
                  >
                    <div className="space-y-2.5">
                      <h3 className="text-lg font-bold text-slate-900 capitalize">
                        {job.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 font-medium">
                        {job.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-teal-600" />
                            {job.location}
                          </span>
                        )}
                        {salaryDisplay && (
                          <span className="inline-flex items-center gap-1">
                            <DollarSign className="w-3.5 h-3.5 text-amber-600" />
                            {salaryDisplay}
                          </span>
                        )}
                      </div>

                      {job.description && (
                        <p className="text-sm text-slate-600 line-clamp-2 max-w-2xl">
                          {job.description}
                        </p>
                      )}

                      {Array.isArray(job.skills) && job.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {job.skills.map((skill) => (
                            <span
                              key={skill}
                              className="px-2.5 py-0.5 text-xs font-medium bg-teal-50/90 text-teal-800 border border-teal-200/70 rounded-full"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <Link
                      href={`/jobs/${job.id}`}
                      className="glass-btn-primary inline-flex items-center justify-center gap-2 text-white text-sm font-semibold px-5 py-2.5 rounded-full shrink-0"
                    >
                      Apply Now
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}