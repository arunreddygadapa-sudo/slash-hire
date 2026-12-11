'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  ArrowLeft,
  ShieldAlert,
  ShieldCheck,
  FileText,
  ExternalLink,
  Video,
  Sparkles,
  Clock,
  Radio,
} from 'lucide-react';

interface AgentAlert {
  id: string;
  interview_id: string;
  agent_session_code: string;
  detected_tool: string;
  detection_method: string;
  window_title: string | null;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  created_at: string;
}

interface InterviewDetails {
  id: string;
  scheduled_at: string;
  meeting_link: string | null;
  agent_session_code: string;
  status: string;
  applications: {
    candidate_name: string | null;
    candidate_email: string | null;
    candidate_phone: string | null;
    resume_url: string;
    ats_match_score: number | null;
    parsed_skills: string[] | null;
    jobs: {
      title: string;
      required_skills: string[];
    } | null;
  } | null;
}

function LiveInterviewContent() {
  const params = useParams();
  const interviewId = params.id as string;

  const [interview, setInterview] = useState<InterviewDetails | null>(null);
  const [alerts, setAlerts] = useState<AgentAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [latestToast, setLatestToast] = useState<AgentAlert | null>(null);

  useEffect(() => {
    if (!interviewId) return;

    async function loadData() {
      const [intRes, alertsRes] = await Promise.all([
        supabase
          .from('interviews')
          .select('*, applications(*, jobs(title, required_skills))')
          .eq('id', interviewId)
          .single(),
        supabase
          .from('agent_alerts')
          .select('*')
          .eq('interview_id', interviewId)
          .order('created_at', { ascending: false }),
      ]);

      if (intRes.data) setInterview(intRes.data as unknown as InterviewDetails);
      if (alertsRes.data) setAlerts(alertsRes.data as AgentAlert[]);
      setLoading(false);
    }

    loadData();

    // Subscribe to real-time C-Agent alerts from Supabase
    const channel = supabase
      .channel(`interview-alerts-${interviewId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'agent_alerts',
          filter: `interview_id=eq.${interviewId}`,
        },
        (payload) => {
          const newAlert = payload.new as AgentAlert;
          setAlerts((prev) => [newAlert, ...prev]);
          setLatestToast(newAlert);

          // Auto-hide toast after 6 seconds
          setTimeout(() => {
            setLatestToast((current) => (current?.id === newAlert.id ? null : current));
          }, 6000);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [interviewId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
        Loading Live Interview Command Center...
      </div>
    );
  }

  if (!interview) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4">
        <p className="text-slate-600">Interview not found.</p>
        <Link href="/employer/pipeline" className="text-blue-600 hover:underline">
          Back to ATS Pipeline
        </Link>
      </div>
    );
  }

  const app = interview.applications;
  const hasAlerts = alerts.length > 0;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Live Pop-up Alert Toast */}
      {latestToast && (
        <div className="fixed top-5 right-5 z-50 max-w-sm bg-red-600 text-white p-4 rounded-xl shadow-2xl border border-red-400 animate-bounce">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm">AI Tool Detected!</p>
              <p className="text-xs text-red-100 mt-0.5">
                Candidate opened <strong>{latestToast.detected_tool}</strong> via{' '}
                {latestToast.detection_method}.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/employer/pipeline"
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" /> ATS Pipeline
          </Link>
          <span className="text-slate-300">|</span>
          <div>
            <h1 className="text-base font-bold text-slate-900">
              {app?.candidate_name || 'Candidate'} — {app?.jobs?.title || 'Interview'}
            </h1>
            <p className="text-xs text-slate-500">
              C-Agent Code:{' '}
              <span className="font-mono font-bold text-indigo-600">
                {interview.agent_session_code}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            Listening to C-Agent
          </span>

          {interview.meeting_link && (
            <a
              href={interview.meeting_link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-lg transition"
            >
              <Video className="w-4 h-4" /> Join Video Call
            </a>
          )}
        </div>
      </nav>

      {/* Split-Screen Command Center */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Candidate Profile & ATS Summary */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Candidate Info
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                <Sparkles className="w-3.5 h-3.5" />
                ATS: {app?.ats_match_score !== null ? `${app?.ats_match_score}%` : 'N/A'}
              </span>
            </div>

            <div className="text-sm space-y-1 text-slate-600">
              <p className="font-semibold text-slate-900 text-base">{app?.candidate_name}</p>
              <p>{app?.candidate_email}</p>
              <p>{app?.candidate_phone}</p>
            </div>

            {app?.parsed_skills && app.parsed_skills.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-2">Matched Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {app.parsed_skills.map((skill, i) => (
                    <span
                      key={i}
                      className="text-xs bg-green-50 text-green-700 px-2.5 py-0.5 rounded-full border border-green-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {app?.resume_url && (
              <a
                href={app.resume_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-2 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition"
              >
                <FileText className="w-4 h-4" /> Open Candidate Resume (PDF)
                <ExternalLink className="w-3.5 h-3.5 ml-auto" />
              </a>
            )}
          </div>
        </div>

        {/* Right Column: Live C-Agent Integrity Feed */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div
            className={`px-6 py-4 border-b flex items-center justify-between ${
              hasAlerts
                ? 'bg-red-50 border-red-200'
                : 'bg-emerald-50 border-emerald-200'
            }`}
          >
            <div className="flex items-center gap-3">
              {hasAlerts ? (
                <ShieldAlert className="w-6 h-6 text-red-600" />
              ) : (
                <ShieldCheck className="w-6 h-6 text-emerald-600" />
              )}
              <div>
                <h2
                  className={`font-bold text-sm ${
                    hasAlerts ? 'text-red-900' : 'text-emerald-900'
                  }`}
                >
                  {hasAlerts
                    ? `Integrity Warning — ${alerts.length} AI Alert${alerts.length > 1 ? 's' : ''} Detected`
                    : 'Integrity Status: Clean'}
                </h2>
                <p
                  className={`text-xs ${
                    hasAlerts ? 'text-red-700' : 'text-emerald-700'
                  }`}
                >
                  {hasAlerts
                    ? 'C-Agent detected unauthorized AI tools running on the candidate’s system.'
                    : 'No AI tools or unauthorized overlays detected during this session.'}
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 flex-1 space-y-3 overflow-y-auto max-h-[65vh]">
            {alerts.length === 0 ? (
              <div className="text-center py-16 text-slate-400 text-sm">
                Waiting for live telemetry from C-Agent ({interview.agent_session_code})...
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="p-4 bg-red-50/70 border border-red-200 rounded-lg flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                        {alert.severity}
                      </span>
                      <span className="font-bold text-sm text-red-950">
                        {alert.detected_tool}
                      </span>
                      <span className="text-xs text-red-700">({alert.detection_method})</span>
                    </div>
                    {alert.window_title && (
                      <p className="text-xs text-slate-600 font-mono">
                        Window: &quot;{alert.window_title}&quot;
                      </p>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(alert.created_at).toLocaleTimeString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LiveInterviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
          Loading Live Interview Command Center...
        </div>
      }
    >
      <LiveInterviewContent />
    </Suspense>
  );
}