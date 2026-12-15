'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  Search,
  MapPin,
  Mail,
  Phone,
  FileText,
  UserPlus,
  CheckCircle2,
  Users,
  MessageCircle,
  Sparkles,
  Loader2,
  X,
  ShieldCheck,
} from 'lucide-react';

interface Candidate {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  location: string | null;
  skills: string[] | null;
  resume_url: string | null;
  created_at: string;
}

interface Job {
  id: string;
  title: string;
}

interface AIMatchResult {
  id: string;
  matchScore: number;
  reason: string;
}

export default function TalentPoolPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');

  // AI Reverse-Match State
  const [jdText, setJdText] = useState('');
  const [matching, setMatching] = useState(false);
  const [matchError, setMatchError] = useState('');
  const [aiMatches, setAiMatches] = useState<Record<string, AIMatchResult>>({});
  const [isAiRanked, setIsAiRanked] = useState(false);

  // Track which job is selected per candidate card & added state
  const [selectedJobByCandidate, setSelectedJobByCandidate] = useState<Record<string, string>>({});
  const [addedStatus, setAddedStatus] = useState<Record<string, boolean>>({});
  const [addingId, setAddingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const [candRes, jobsRes] = await Promise.all([
        supabase
          .from('candidate_profiles')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('jobs')
          .select('id, title')
          .eq('status', 'open')
          .order('created_at', { ascending: false }),
      ]);

      if (candRes.data) setCandidates(candRes.data as Candidate[]);
      if (jobsRes.data) setJobs(jobsRes.data as Job[]);
      setLoading(false);
    }

    loadData();
  }, []);

  const handleAiMatch = async () => {
    if (!jdText.trim()) return;
    setMatching(true);
    setMatchError('');

    try {
      const payload = candidates.map((c) => ({
        id: c.id,
        name: c.full_name,
        role: c.location ? `Location: ${c.location}` : 'Candidate',
        skills: c.skills || [],
      }));

      const res = await fetch('/api/talent-pool/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jd: jdText.trim(), candidates: payload }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMatchError(data.error || 'Could not rank candidates right now.');
      } else {
        const map: Record<string, AIMatchResult> = {};
        for (const m of (data.matches || []) as AIMatchResult[]) {
          map[m.id] = m;
        }
        setAiMatches(map);
        setIsAiRanked(true);
      }
    } catch {
      setMatchError('Network error while matching candidates.');
    } finally {
      setMatching(false);
    }
  };

  const clearAiMatch = () => {
    setIsAiRanked(false);
    setAiMatches({});
    setMatchError('');
  };

  const filteredCandidates = candidates
    .filter((c) => {
      if (isAiRanked && !aiMatches[c.id]) return false;

      const q = searchQuery.toLowerCase().trim();
      const loc = locationFilter.toLowerCase().trim();

      const matchesQuery =
        !q ||
        (c.full_name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.skills || []).some((s) => s.toLowerCase().includes(q));

      const matchesLocation =
        !loc || (c.location || '').toLowerCase().includes(loc);

      return matchesQuery && matchesLocation;
    })
    .sort((a, b) => {
      if (!isAiRanked) return 0;
      return (aiMatches[b.id]?.matchScore || 0) - (aiMatches[a.id]?.matchScore || 0);
    });

  const handleAddToPipeline = async (candidate: Candidate) => {
    const jobId = selectedJobByCandidate[candidate.id] || jobs[0]?.id;
    if (!jobId) {
      alert('Please post an open job first before adding candidates to a pipeline.');
      return;
    }

    setAddingId(candidate.id);
    const { error } = await supabase.from('applications').insert([
      {
        job_id: jobId,
        candidate_name: candidate.full_name,
        candidate_email: candidate.email,
        candidate_phone: candidate.phone,
        resume_url: candidate.resume_url || '',
        ats_match_score: aiMatches[candidate.id]?.matchScore ?? null,
        stage: 'applied',
      },
    ]);

    setAddingId(null);

    if (!error) {
      setAddedStatus((prev) => ({ ...prev, [candidate.id]: true }));
    } else {
      alert('Could not add candidate: ' + error.message);
    }
  };

  const getWhatsAppLink = (phone: string | null, name: string) => {
    const digits = (phone || '').replace(/\D/g, '');
    const formatted = digits.length === 10 ? `91${digits}` : digits;
    const msg = `Hi ${name}, we came across your profile in our Slash Hire Talent Pool and have an exciting opportunity that matches your skills. Are you available for a quick chat?`;
    return `https://wa.me/${formatted}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto py-8 px-4 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-6 h-6 text-teal-600" />
              Slash Hire Talent Pool
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Search all {candidates.length} candidates or paste a client JD to AI-rank your best matches instantly.
            </p>
          </div>
        </div>

        {/* AI Reverse-Match Panel */}
        <section className="glass-card p-5 space-y-3 border border-teal-200/70">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-600" />
              <h2 className="text-sm font-bold text-slate-900">
                AI Reverse-Match (Paste Client JD → Top Ranked Candidates)
              </h2>
            </div>
            {isAiRanked && (
              <button
                type="button"
                onClick={clearAiMatch}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-rose-600 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-rose-50 transition"
              >
                <X className="w-3.5 h-3.5" /> Clear AI Ranking
              </button>
            )}
          </div>

          <textarea
            rows={3}
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            placeholder="Paste a client Job Description or required skills here (e.g., 'Looking for a Senior React & Node.js Engineer in Hyderabad with 4+ years experience in TypeScript and PostgreSQL')..."
            className="w-full p-3 text-sm border border-slate-300 rounded-xl bg-white/80 text-slate-900 focus:ring-2 focus:ring-teal-600 outline-none"
          />

          {matchError && (
            <p className="text-xs font-medium text-rose-600">{matchError}</p>
          )}

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {isAiRanked
                ? `Showing top ${filteredCandidates.length} AI-ranked matches sorted by fit score.`
                : 'Gemini will score and rank your Talent Pool against this JD in seconds.'}
            </p>
            <button
              type="button"
              disabled={matching || !jdText.trim() || candidates.length === 0}
              onClick={handleAiMatch}
              className="glass-btn-primary inline-flex items-center gap-2 text-white text-xs font-semibold px-4 py-2.5 rounded-full disabled:opacity-50 shrink-0"
            >
              {matching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Matching...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> AI Match Candidates
                </>
              )}
            </button>
          </div>
        </section>

        {/* Search & Filter Bar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by skill (e.g., Python, React, Next.js), name, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none text-slate-900"
            />
          </div>

          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter by location (e.g., Hyderabad)..."
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none text-slate-900"
            />
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="glass-card p-12 text-center text-slate-500">
            Loading Talent Pool...
          </div>
        ) : filteredCandidates.length === 0 ? (
          <div className="glass-card p-12 text-center space-y-2">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-slate-700 font-medium">No matching candidates found.</p>
            <p className="text-xs text-slate-500">
              Try clearing your search filters or AI ranking.
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredCandidates.map((c) => {
              const aiMatch = aiMatches[c.id];

              return (
                <div
                  key={c.id}
                  className="glass-card p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  {/* Candidate Info */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-base font-bold text-slate-900">{c.full_name}</h2>
                      {aiMatch && (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                            aiMatch.matchScore >= 75
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          {aiMatch.matchScore}% JD Match
                        </span>
                      )}
                      {c.location && (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                          <MapPin className="w-3 h-3 text-slate-400" /> {c.location}
                        </span>
                      )}
                    </div>

                    {aiMatch?.reason && (
                      <p className="text-xs text-teal-800 bg-teal-50/80 border border-teal-200/70 rounded-lg px-3 py-1.5">
                        <strong>AI Fit:</strong> {aiMatch.reason}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400" /> {c.email}
                      </span>
                      {c.phone && (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" /> {c.phone}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(c.skills || []).map((skill) => (
                        <span
                          key={skill}
                          className="px-2 py-0.5 text-xs bg-teal-50 text-teal-700 rounded-md font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {c.resume_url && (
                      <a
                        href={c.resume_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                      >
                        <FileText className="w-3.5 h-3.5 text-red-500" /> Resume
                      </a>
                    )}

                    <Link
                      href={`/u/${c.id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-teal-700" /> Passport
                    </Link>

                    {c.phone && (
                      <a
                        href={getWhatsAppLink(c.phone, c.full_name)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}

                    {jobs.length > 0 && (
                      <div className="flex items-center gap-2">
                        <select
                          value={selectedJobByCandidate[c.id] || jobs[0].id}
                          onChange={(e) =>
                            setSelectedJobByCandidate((prev) => ({
                              ...prev,
                              [c.id]: e.target.value,
                            }))
                          }
                          className="text-xs border border-slate-300 rounded-lg px-2.5 py-2 bg-white text-slate-800 max-w-[160px]"
                        >
                          {jobs.map((j) => (
                            <option key={j.id} value={j.id}>
                              {j.title}
                            </option>
                          ))}
                        </select>

                        {addedStatus[c.id] ? (
                          <span className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Added
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={addingId === c.id}
                            onClick={() => handleAddToPipeline(c)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition disabled:opacity-50"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            {addingId === c.id ? 'Adding...' : 'Add to Pipeline'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}