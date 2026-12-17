'use client';

import { useEffect, useState } from 'react';
import {
  ExternalLink,
  Globe,
  Clock,
  MapPin,
  Building2,
  Loader2,
  Search,
  CheckCircle2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { ExternalJob } from '@/app/api/jobs/external/route';

export interface ExternalApplicationItem {
  id: string;
  candidate_email: string;
  job_title: string;
  company: string;
  location?: string | null;
  via: string;
  apply_url: string;
  created_at: string;
}

interface ExternalJobMatch {
  jobId: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  tip: string;
}

interface Props {
  query: string;
  location: string;
  searchTrigger?: number;
  userEmail?: string;
  candidateSkills?: string;
  onExternalApply?: (app: ExternalApplicationItem) => void;
}

export default function ExternalJobsSection({
  query,
  location,
  searchTrigger = 0,
  userEmail = '',
  candidateSkills = '',
  onExternalApply,
}: Props) {
  const [jobs, setJobs] = useState<ExternalJob[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  const [trackedIds, setTrackedIds] = useState<Record<string, boolean>>({});

  // Per-card AI Match & Skill-Gap X-Ray state
  const [matches, setMatches] = useState<Record<string, ExternalJobMatch>>({});
  const [matchingId, setMatchingId] = useState<string | null>(null);
  const [expandedMatchId, setExpandedMatchId] = useState<string | null>(null);
  const [matchError, setMatchError] = useState('');

  const fetchExternalJobs = async () => {
    const q = query.trim();
    if (!q) {
      setError('Enter a job title or skill (e.g. Java Developer) in the search bar first.');
      return;
    }

    setLoading(true);
    setError('');
    setMatchError('');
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

  const handleTrackApply = async (job: ExternalJob, applyUrl: string, viaLabel: string) => {
    setTrackedIds((prev) => ({ ...prev, [job.id]: true }));

    if (!userEmail) return;

    const cleanVia =
      viaLabel
        .replace(/^Apply\s+(directly\s+)?on\s+/i, '')
        .replace(/^via\s+/i, '')
        .trim() || job.via;

    const { data, error: insertError } = await supabase
      .from('external_applications')
      .insert([
        {
          candidate_email: userEmail.toLowerCase().trim(),
          job_title: job.title,
          company: job.company,
          location: job.location,
          via: cleanVia,
          apply_url: applyUrl,
        },
      ])
      .select('*')
      .single();

    if (!insertError && data && onExternalApply) {
      onExternalApply(data as ExternalApplicationItem);
    }
  };

  const handleCheckMatch = async (job: ExternalJob) => {
    const parsedSkills = candidateSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (parsedSkills.length === 0) {
      setMatchError(
        'Enter your skills in the AI Skill-Gap X-Ray box on the left first (e.g. Java, Spring Boot, SQL).'
      );
      return;
    }

    setMatchError('');
    setMatchingId(job.id);

    try {
      const res = await fetch('/api/candidate/match-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateSkills: parsedSkills,
          jobs: [
            {
              id: job.id,
              title: job.title,
              description: job.description,
              required_skills: [],
            },
          ],
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMatchError(data.error || 'Could not calculate match score.');
      } else if (Array.isArray(data.matches) && data.matches[0]) {
        const result = data.matches[0] as ExternalJobMatch;
        setMatches((prev) => ({ ...prev, [job.id]: result }));
        setExpandedMatchId(job.id);
      }
    } catch {
      setMatchError('Network error while calculating AI match.');
    } finally {
      setMatchingId(null);
    }
  };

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
            Discover recently posted roles across external portals and check your AI skill match before applying.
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

      {matchError && (
        <div className="p-3 rounded-xl bg-neutral-900 text-white text-xs">{matchError}</div>
      )}

      {searched && !loading && !error && jobs.length === 0 && (
        <p className="text-xs text-neutral-600 text-center py-4">
          No recent external listings found for &ldquo;{query}&rdquo; in {location || 'India'}. Try a broader keyword.
        </p>
      )}

      {jobs.length > 0 && (
        <div className="space-y-3">
          {jobs.map((job) => {
            const xray = matches[job.id];
            const isExpanded = expandedMatchId === job.id;
            const isScoring = matchingId === job.id;

            return (
              <div
                key={job.id}
                className="p-4 rounded-2xl bg-white/80 dark:bg-neutral-900/80 border border-black/10 dark:border-white/10 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-extrabold text-black">{job.title}</h3>
                      {xray && (
                        <button
                          type="button"
                          onClick={() => setExpandedMatchId(isExpanded ? null : job.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border bg-black text-white border-black transition"
                        >
                          <Sparkles className="w-3 h-3" />
                          {xray.matchScore}% Match
                          {isExpanded ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>
                      )}
                    </div>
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

                  <div className="flex items-center gap-1.5">
                    {trackedIds[job.id] && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-black text-white">
                        <CheckCircle2 className="w-3 h-3" /> Tracked
                      </span>
                    )}
                    <span className="glass-pill px-2.5 py-1 rounded-full text-[11px] font-bold text-amber-700 dark:text-amber-400">
                      via {job.via}
                    </span>
                  </div>
                </div>

                {job.description && (
                  <p className="text-xs text-neutral-600 line-clamp-2">{job.description}...</p>
                )}

                {xray && isExpanded && (
                  <div className="pt-2.5 border-t border-black/10 space-y-2 text-xs">
                    {xray.matchedSkills?.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-black">Strong Match:</span>
                        {xray.matchedSkills.map((s) => (
                          <span
                            key={s}
                            className="px-2 py-0.5 rounded-full bg-black text-white"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}

                    {xray.missingSkills?.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-neutral-700 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" /> Skill Gaps:
                        </span>
                        {xray.missingSkills.map((s) => (
                          <span
                            key={s}
                            className="px-2 py-0.5 rounded-full bg-white text-neutral-800 border border-black/20"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}

                    {xray.tip && (
                      <p className="text-neutral-800 bg-white/80 border border-black/15 rounded-xl p-2.5">
                        <strong>AI Tip:</strong> {xray.tip}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {job.applyOptions.length > 0 ? (
                    job.applyOptions.slice(0, 3).map((opt, i) => (
                      <a
                        key={i}
                        href={opt.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => handleTrackApply(job, opt.link, opt.title)}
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
                      onClick={() => handleTrackApply(job, job.applyUrl, job.via)}
                      className="glass-btn-primary inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl"
                    >
                      Apply on {job.via} <ExternalLink className="w-3 h-3" />
                    </a>
                  )}

                  {!xray && (
                    <button
                      type="button"
                      disabled={isScoring}
                      onClick={() => handleCheckMatch(job)}
                      className="glass-btn-secondary inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl disabled:opacity-50"
                    >
                      {isScoring ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" /> Scoring...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3 h-3" /> Check Match %
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}