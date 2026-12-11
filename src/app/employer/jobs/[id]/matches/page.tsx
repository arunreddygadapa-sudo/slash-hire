'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  Users,
  Mail,
  Phone,
  MapPin,
  FileText,
  UserPlus,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';

interface Job {
  id: string;
  title: string;
  location?: string;
  skills?: string[];
  required_skills?: string[];
}

interface Candidate {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  location: string | null;
  skills: string[];
  experience_years: number;
  resume_url: string | null;
  matchScore: number;
  matchedSkills: string[];
}

function JobMatchesContent() {
  const params = useParams();
  const jobId = params.id as string;

  const [job, setJob] = useState<Job | null>(null);
  const [matches, setMatches] = useState<Candidate[]>([]);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMatches() {
      setLoading(true);

      // 1. Fetch the newly posted job
      const { data: jobData } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', jobId)
        .single();

      if (!jobData) {
        setLoading(false);
        return;
      }
      setJob(jobData);

      const jobSkills: string[] = (jobData.skills || jobData.required_skills || []).map(
        (s: string) => s.toLowerCase().trim()
      );

      // 2. Fetch all candidates from the central Talent Pool
      const { data: candidates } = await supabase
        .from('candidate_profiles')
        .select('*');

      if (candidates) {
        const scored: Candidate[] = candidates
          .map((c) => {
            const cSkills: string[] = (c.skills || []).map((s: string) =>
              s.toLowerCase().trim()
            );
            const matchedSkills = jobSkills.filter((js) =>
              cSkills.some((cs) => cs.includes(js) || js.includes(cs))
            );

            const matchScore =
              jobSkills.length > 0
                ? Math.round((matchedSkills.length / jobSkills.length) * 100)
                : 0;

            return {
              ...c,
              matchScore,
              matchedSkills,
            };
          })
          .filter((c) => c.matchScore > 0 || jobSkills.length === 0)
          .sort((a, b) => b.matchScore - a.matchScore);

        setMatches(scored);
      }

      setLoading(false);
    }

    if (jobId) fetchMatches();
  }, [jobId]);

  const handleAddToPipeline = async (candidate: Candidate) => {
    const { error } = await supabase.from('applications').insert([
      {
        job_id: jobId,
        candidate_name: candidate.full_name,
        candidate_email: candidate.email,
        resume_url: candidate.resume_url,
        ats_score: candidate.matchScore,
        status: 'new',
      },
    ]);

    if (!error) {
      setAddedIds((prev) => ({ ...prev, [candidate.id]: true }));
    } else {
      alert('Could not add candidate: ' + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto py-10 px-4 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/employer/pipeline"
              className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 mb-2"
            >
              <ArrowLeft className="w-4 h-4" /> Go to ATS Pipeline
            </Link>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-indigo-600" />
              Instant Talent Pool Matches
            </h1>
            {job && (
              <p className="text-sm text-slate-600 mt-1">
                Showing candidates from your database matching{' '}
                <strong className="text-slate-900">{job.title}</strong>
              </p>
            )}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500">
            Scanning Talent Pool for matching candidates...
          </div>
        ) : matches.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-slate-700 font-medium">No matching candidates in the database yet.</p>
            <p className="text-sm text-slate-500">
              As candidates apply to any job on Slash Hire, they will automatically appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {matches.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-slate-900">{c.full_name}</h2>
                    <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {c.matchScore}% Match
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="w-4 h-4 text-slate-400" /> {c.email}
                    </span>
                    {c.phone && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-4 h-4 text-slate-400" /> {c.phone}
                      </span>
                    )}
                    {c.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-slate-400" /> {c.location}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(c.skills || []).map((skill) => {
                      const isMatched = c.matchedSkills.includes(skill.toLowerCase().trim());
                      return (
                        <span
                          key={skill}
                          className={`px-2 py-0.5 text-xs rounded-md ${
                            isMatched
                              ? 'bg-indigo-100 text-indigo-700 font-medium'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {skill}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {c.resume_url && (
                    <a
                      href={c.resume_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                    >
                      <FileText className="w-4 h-4" /> Resume
                    </a>
                  )}

                  {addedIds[c.id] ? (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg">
                      <CheckCircle2 className="w-4 h-4" /> Added
                    </span>
                  ) : (
                    <button
                      onClick={() => handleAddToPipeline(c)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition"
                    >
                      <UserPlus className="w-4 h-4" /> Add to Pipeline
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default function JobMatchesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
          Loading Talent Pool matches...
        </div>
      }
    >
      <JobMatchesContent />
    </Suspense>
  );
}