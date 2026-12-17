'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, Globe, Clock, MapPin, Building2, Loader2, Search } from 'lucide-react';
import type { ExternalJob } from '@/app/api/jobs/external/route';

interface Props {
  query: string;
  location: string;
  searchTrigger?: number;
}

export default function ExternalJobsSection({ query, location, searchTrigger = 0 }: Props) {
  const [jobs, setJobs] = useState<ExternalJob[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  const fetchExternalJobs = async () => {
    const q = query.trim();
    if (!q) {
      setError('Enter a job title or skill (e.g. Java Developer) in the search bar first.');
      return;
    }

    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const params = new URLSearchParams({
        q,
        loc: location.trim() || 'India',
      });
      const res = await fetch(`/api/jobs/external?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load external jobs.');
        setJobs([]);
      } else {
        setJobs(data.jobs || []);
      }
    } catch {
      setError('Network error while searching external portals.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchTrigger > 0 && query.trim()) {
      fetchExternalJobs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTrigger]);

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-400">
            <Globe className="w-3.5 h-3.5 text-amber-600" />
            Jobs Across the Web
          </div>
          <h2 className="text-base font-extrabold text-black">
            Live Openings on Naukri, LinkedIn, Indeed &amp; More
          </h2>
          <p className="text-xs text-neutral-600">
            Discover recently posted roles across external portals and jump straight to the apply page.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchExternalJobs}
          disabled={loading}
          className="glass-btn-primary inline-flex items-center justify-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-xl shrink-0 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Searching Web...
            </>
          ) : (
            <>
              <Search className="w-3.5 h-3.5" /> Refresh External
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-neutral-900 text-white text-xs">{error}</div>
      )}

      {searched && !loading && !error && jobs.length === 0 && (
        <p className="text-xs text-neutral-600 text-center py-4">
          No recent external listings found for &ldquo;{query}&rdquo; in {location || 'India'}. Try a broader keyword.
        </p>
      )}

      {jobs.length > 0 && (
        <div className="space-y-3">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="p-4 rounded-2xl bg-white/80 dark:bg-neutral-900/80 border border-black/10 dark:border-white/10 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-black">{job.title}</h3>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-600 mt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" /> {job.company}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1 text-teal-800 dark:text-teal-400 font-semibold">
                      <Clock className="w-3.5 h-3.5" /> {job.postedAt}
                    </span>
                  </div>
                </div>

                <span className="glass-pill px-2.5 py-1 rounded-full text-[11px] font-bold text-amber-700 dark:text-amber-400">
                  via {job.via}
                </span>
              </div>

              {job.description && (
                <p className="text-xs text-neutral-600 line-clamp-2">{job.description}...</p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {job.applyOptions.length > 0 ? (
                  job.applyOptions.slice(0, 3).map((opt, i) => (
                    <a
                      key={i}
                      href={opt.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={
                        i === 0
                          ? 'glass-btn-primary inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl'
                          : 'glass-btn-secondary inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl'
                      }
                    >
                      {opt.title} <ExternalLink className="w-3 h-3" />
                    </a>
                  ))
                ) : (
                  <a
                    href={job.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-btn-primary inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl"
                  >
                    Apply on {job.via} <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}