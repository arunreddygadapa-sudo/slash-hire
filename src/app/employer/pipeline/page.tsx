'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  ArrowLeft,
  FileText,
  Mail,
  Phone,
  Sparkles,
  ExternalLink,
  Users,
  PlusCircle,
  Calendar,
  ShieldCheck,
  Copy,
  Check,
  X,
  Video,
  PlayCircle,
  CheckCircle2,
  XCircle,
  MessageCircle,
  Share2,
} from 'lucide-react';

interface Job {
  id: string;
  title: string;
}

interface Interview {
  id: string;
  application_id: string;
  scheduled_at: string;
  meeting_link: string | null;
  agent_session_code: string;
  status: string;
}

interface AIScreening {
  id: string;
  application_id: string;
  status: 'pending' | 'in_progress' | 'passed' | 'failed';
  ai_score: number;
  ai_feedback: string | null;
  video_url: string | null;
  questions: string[] | null;
  answers: string[] | null;
}

interface Application {
  id: string;
  job_id: string;
  candidate_name: string | null;
  candidate_email: string | null;
  candidate_phone: string | null;
  resume_url: string;
  ats_match_score: number | null;
  stage: 'applied' | 'screened' | 'shortlisted' | 'interview' | 'offered' | 'rejected';
  created_at: string;
  jobs?: { title: string } | null;
  interviews?: Interview[];
  ai_screenings?: AIScreening[];
}

const STAGES: { key: 'applied' | 'screened' | 'interview' | 'offered' | 'rejected'; label: string; badgeColor: string }[] = [
  { key: 'applied', label: 'Applied', badgeColor: 'bg-slate-100 text-slate-700' },
  { key: 'screened', label: 'AI Screened', badgeColor: 'bg-teal-100 text-teal-700' },
  { key: 'interview', label: 'Interview', badgeColor: 'bg-amber-100 text-amber-800' },
  { key: 'offered', label: 'Offered', badgeColor: 'bg-green-100 text-green-700' },
  { key: 'rejected', label: 'Rejected', badgeColor: 'bg-red-100 text-red-700' },
];

function generateAgentCode() {
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `CHIRE-${randomNum}`;
}

function buildInviteMessage(app: Application, interview: Interview) {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://slashhire.in';
  const dateStr = new Date(interview.scheduled_at).toLocaleString([], {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return `Hi ${app.candidate_name || 'Candidate'},

Congratulations on clearing Round 1! Your Round 2 Interview for ${app.jobs?.title || 'the open role'} on Slash Hire is scheduled.

Date & Time: ${dateStr}
${interview.meeting_link ? `Meeting Link: ${interview.meeting_link}\n` : ''}C-Agent Pairing Code: ${interview.agent_session_code}

Before joining, please download and launch C-Agent:
${origin}/download-agent

Best regards,
Slash Hire Recruitment Team`;
}

function getWhatsAppUrl(phone: string | null, message: string) {
  const digits = (phone || '').replace(/\D/g, '');
  const formattedPhone = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
}

function getMailtoUrl(email: string | null, jobTitle: string, message: string) {
  const subject = `Interview Invitation: ${jobTitle} | Slash Hire`;
  return `mailto:${email || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

export default function AtsPipelinePage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Schedule Interview Modal State
  const [schedulingApp, setSchedulingApp] = useState<Application | null>(null);
  const [scheduledAt, setScheduledAt] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [savingInterview, setSavingInterview] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [copiedDossierId, setCopiedDossierId] = useState<string | null>(null);

  // Video AI Report Modal State
  const [viewingReport, setViewingReport] = useState<{
    candidateName: string;
    jobTitle: string;
    screening: AIScreening;
  } | null>(null);

  async function fetchData() {
    setLoading(true);

    const [jobsRes, appsRes] = await Promise.all([
      supabase.from('jobs').select('id, title').order('created_at', { ascending: false }),
      supabase
        .from('applications')
        .select('*, jobs(title), interviews(*), ai_screenings(*)')
        .order('ats_match_score', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false }),
    ]);

    if (jobsRes.data) setJobs(jobsRes.data);
    if (appsRes.data) setApplications(appsRes.data as Application[]);
    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, []);

  const handleStageChange = async (appId: string, newStage: Application['stage']) => {
    setUpdatingId(appId);

    const { error } = await supabase
      .from('applications')
      .update({ stage: newStage })
      .eq('id', appId);

    if (error) {
      alert('Failed to update stage: ' + error.message);
    } else {
      setApplications((prev) =>
        prev.map((app) => (app.id === appId ? { ...app, stage: newStage } : app))
      );

      // Automated Resend Email Notification
      const targetApp = applications.find((a) => a.id === appId);
      if (targetApp?.candidate_email) {
        const emailType =
          newStage === 'screened' || newStage === 'shortlisted'
            ? 'shortlisted'
            : newStage === 'rejected'
            ? 'rejected'
            : null;

        if (emailType) {
          fetch('/api/emails/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: targetApp.candidate_email,
              type: emailType,
              candidateName: targetApp.candidate_name || 'Candidate',
              jobTitle: targetApp.jobs?.title || 'Open Role',
            }),
          }).catch(() => {});
        }
      }
    }

    setUpdatingId(null);
  };

  const handleScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulingApp || !scheduledAt) return;

    setSavingInterview(true);
    const agentCode = generateAgentCode();

    try {
      const { data: newInterview, error: interviewError } = await supabase
        .from('interviews')
        .insert([
          {
            application_id: schedulingApp.id,
            scheduled_at: new Date(scheduledAt).toISOString(),
            meeting_link: meetingLink.trim() || null,
            agent_session_code: agentCode,
            status: 'scheduled',
          },
        ])
        .select('*')
        .single();

      if (interviewError) throw interviewError;

      const { error: stageError } = await supabase
        .from('applications')
        .update({ stage: 'interview' })
        .eq('id', schedulingApp.id);

      if (stageError) throw stageError;

      setApplications((prev) =>
        prev.map((app) =>
          app.id === schedulingApp.id
            ? {
                ...app,
                stage: 'interview',
                interviews: [...(app.interviews || []), newInterview as Interview],
              }
            : app
        )
      );

      // Automated Resend Interview Invite Email
      if (schedulingApp.candidate_email) {
        fetch('/api/emails/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: schedulingApp.candidate_email,
            type: 'interview_invite',
            candidateName: schedulingApp.candidate_name || 'Candidate',
            jobTitle: schedulingApp.jobs?.title || 'Open Role',
            interviewDate: new Date(scheduledAt).toLocaleString([], {
              dateStyle: 'medium',
              timeStyle: 'short',
            }),
            meetingLink: meetingLink.trim() || undefined,
            agentCode,
          }),
        }).catch(() => {});
      }

      setSchedulingApp(null);
      setScheduledAt('');
      setMeetingLink('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to schedule interview';
      alert(msg);
    } finally {
      setSavingInterview(false);
    }
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const copyDossierLink = (appId: string) => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://slashhire.in';
    navigator.clipboard.writeText(`${origin}/dossier/${appId}`);
    setCopiedDossierId(appId);
    setTimeout(() => setCopiedDossierId(null), 2500);
  };

  const filteredApps =
    selectedJobId === 'all'
      ? applications
      : applications.filter((app) => app.job_id === selectedJobId);

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      {/* Top Navbar */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" /> Job Board
          </Link>
          <span className="text-slate-300">|</span>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-600" />
            Slash Hire ATS Pipeline
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-800 focus:ring-2 focus:ring-teal-600 outline-none"
          >
            <option value="all">All Jobs ({applications.length} applicants)</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </select>

          <Link
            href="/employer/jobs/new"
            className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
          >
            <PlusCircle className="w-4 h-4" /> Post Job
          </Link>
        </div>
      </nav>

      {/* Kanban Board */}
      <main className="flex-1 p-6 overflow-x-auto">
        {loading ? (
          <div className="text-center py-20 text-slate-500">Loading ATS pipeline...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 min-w-[1150px]">
            {STAGES.map((stageObj) => {
              const stageApps = filteredApps.filter((a) =>
                stageObj.key === 'screened'
                  ? a.stage === 'screened' || a.stage === 'shortlisted'
                  : a.stage === stageObj.key
              );

              return (
                <div
                  key={stageObj.key}
                  className="bg-slate-100/80 rounded-xl p-3 border border-slate-200 flex flex-col min-h-[70vh]"
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between px-1 pb-3 mb-3 border-b border-slate-200">
                    <span className="font-semibold text-sm text-slate-800">{stageObj.label}</span>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${stageObj.badgeColor}`}
                    >
                      {stageApps.length}
                    </span>
                  </div>

                  {/* Candidate Cards */}
                  <div className="space-y-3 flex-1">
                    {stageApps.length === 0 ? (
                      <div className="text-center py-8 text-xs text-slate-400 border border-dashed border-slate-300 rounded-lg">
                        No candidates
                      </div>
                    ) : (
                      stageApps.map((app) => {
                        const latestInterview =
                          app.interviews && app.interviews.length > 0
                            ? app.interviews[app.interviews.length - 1]
                            : null;

                        const latestScreening =
                          app.ai_screenings && app.ai_screenings.length > 0
                            ? app.ai_screenings[app.ai_screenings.length - 1]
                            : null;

                        const normalizedStage =
                          app.stage === 'shortlisted' ? 'screened' : app.stage;

                        return (
                          <div
                            key={app.id}
                            className="glass-card p-4 space-y-3"
                          >
                            {/* Name + ATS Score */}
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="font-semibold text-sm text-slate-900">
                                  {app.candidate_name || 'Unnamed Candidate'}
                                </h3>
                                <p className="text-xs text-teal-600 font-medium mt-0.5">
                                  {app.jobs?.title || 'Role'}
                                </p>
                              </div>

                              <span
                                title="Resume ATS Match Score"
                                className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-md shrink-0 ${
                                  app.ats_match_score !== null
                                    ? app.ats_match_score >= 70
                                      ? 'bg-green-50 text-green-700 border border-green-200'
                                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                                    : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                <Sparkles className="w-3 h-3" />
                                {app.ats_match_score !== null
                                  ? `${app.ats_match_score}%`
                                  : 'ATS'}
                              </span>
                            </div>

                            {/* Contact Info */}
                            <div className="space-y-1 text-xs text-slate-500">
                              {app.candidate_email && (
                                <div className="flex items-center gap-1.5 truncate">
                                  <Mail className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">{app.candidate_email}</span>
                                </div>
                              )}
                              {app.candidate_phone && (
                                <div className="flex items-center gap-1.5">
                                  <Phone className="w-3.5 h-3.5 shrink-0" />
                                  <span>{app.candidate_phone}</span>
                                </div>
                              )}
                            </div>

                            {/* Round 1 Video AI Screening Result Box */}
                            {latestScreening &&
                              (latestScreening.status === 'passed' ||
                                latestScreening.status === 'failed') && (
                                <div
                                  className={`p-2.5 rounded-lg border space-y-1.5 ${
                                    latestScreening.status === 'passed'
                                      ? 'bg-emerald-50/70 border-emerald-200'
                                      : 'bg-rose-50/70 border-rose-200'
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span
                                      className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                                        latestScreening.status === 'passed'
                                          ? 'text-emerald-800'
                                          : 'text-rose-800'
                                      }`}
                                    >
                                      {latestScreening.status === 'passed' ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                      ) : (
                                        <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                      )}
                                      AI Round 1: {latestScreening.ai_score}/100
                                    </span>
                                  </div>

                                  {latestScreening.ai_feedback && (
                                    <p className="text-[11px] text-slate-600 line-clamp-2">
                                      {latestScreening.ai_feedback}
                                    </p>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setViewingReport({
                                        candidateName:
                                          app.candidate_name || 'Unnamed Candidate',
                                        jobTitle: app.jobs?.title || 'Role',
                                        screening: latestScreening,
                                      })
                                    }
                                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 bg-white hover:bg-slate-50 border border-slate-200 rounded text-[11px] font-semibold text-slate-800 transition"
                                  >
                                    <PlayCircle className="w-3.5 h-3.5 text-amber-600" />
                                    {latestScreening.video_url
                                      ? 'Watch Video & AI Report'
                                      : 'View AI Report'}
                                  </button>
                                </div>
                              )}

                            {/* C-Agent Pairing Box (Shown once an interview is scheduled) */}
                            {latestInterview && (
                              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800">
                                    <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                                    C-Agent Code
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      copyToClipboard(latestInterview.agent_session_code)
                                    }
                                    className="inline-flex items-center gap-1 text-xs font-mono font-bold text-amber-900 bg-white px-2 py-0.5 rounded border border-amber-200 hover:bg-amber-100 transition"
                                    title="Copy C-Agent Code"
                                  >
                                    {latestInterview.agent_session_code}
                                    {copiedCode === latestInterview.agent_session_code ? (
                                      <Check className="w-3 h-3 text-green-600" />
                                    ) : (
                                      <Copy className="w-3 h-3 text-amber-500" />
                                    )}
                                  </button>
                                </div>
                                <p className="text-[11px] text-amber-700">
                                  {new Date(latestInterview.scheduled_at).toLocaleString([], {
                                    dateStyle: 'medium',
                                    timeStyle: 'short',
                                  })}
                                </p>
                                {latestInterview.meeting_link && (
                                  <a
                                    href={latestInterview.meeting_link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:underline"
                                  >
                                    <Video className="w-3 h-3" /> Join Meeting
                                  </a>
                                )}
                                <Link
                                  href={`/employer/interviews/${latestInterview.id}`}
                                  className="mt-1.5 flex items-center justify-center gap-1.5 w-full py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold rounded transition"
                                >
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  Open Live Integrity Monitor
                                </Link>

                                {/* 1-Click WhatsApp & Email Invites */}
                                <div className="grid grid-cols-2 gap-1.5 pt-1">
                                  <a
                                    href={getWhatsAppUrl(
                                      app.candidate_phone,
                                      buildInviteMessage(app, latestInterview)
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center gap-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold rounded transition"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    WhatsApp
                                  </a>
                                  <a
                                    href={getMailtoUrl(
                                      app.candidate_email,
                                      app.jobs?.title || 'Interview',
                                      buildInviteMessage(app, latestInterview)
                                    )}
                                    className="inline-flex items-center justify-center gap-1 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-semibold rounded transition"
                                  >
                                    <Mail className="w-3.5 h-3.5" />
                                    Email
                                  </a>
                                </div>
                              </div>
                            )}

                            {/* Action Buttons */}
                            <div className="space-y-1.5">
                              <a
                                href={app.resume_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-center gap-1.5 w-full py-1.5 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md text-xs font-medium text-slate-700 transition"
                              >
                                <FileText className="w-3.5 h-3.5 text-red-500" />
                                View Resume (PDF)
                                <ExternalLink className="w-3 h-3 ml-auto text-slate-400" />
                              </a>

                              <button
                                type="button"
                                onClick={() => copyDossierLink(app.id)}
                                className="flex items-center justify-center gap-1.5 w-full py-1.5 px-3 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md text-xs font-semibold text-teal-800 transition"
                              >
                                {copiedDossierId === app.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    Client Link Copied!
                                  </>
                                ) : (
                                  <>
                                    <Share2 className="w-3.5 h-3.5 text-teal-700" />
                                    Share Client Dossier
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => setSchedulingApp(app)}
                                className="flex items-center justify-center gap-1.5 w-full py-1.5 px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-md text-xs font-medium transition"
                              >
                                <Calendar className="w-3.5 h-3.5" />
                                {latestInterview ? 'Reschedule Interview' : 'Schedule Interview'}
                              </button>
                            </div>

                            {/* Move Stage Selector */}
                            <div className="pt-2 border-t border-slate-100">
                              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                                Move Stage
                              </label>
                              <select
                                disabled={updatingId === app.id}
                                value={normalizedStage}
                                onChange={(e) =>
                                  handleStageChange(
                                    app.id,
                                    e.target.value as Application['stage']
                                  )
                                }
                                className="w-full text-xs border border-slate-300 rounded-md px-2 py-1.5 bg-white text-slate-800 focus:ring-2 focus:ring-teal-600 outline-none disabled:opacity-50"
                              >
                                {STAGES.map((s) => (
                                  <option key={s.key} value={s.key}>
                                    {s.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Video AI Screening Report Modal */}
      {viewingReport && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl border border-slate-200 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Round 1 Video AI Report — {viewingReport.candidateName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Role: {viewingReport.jobTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingReport(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Score & Feedback */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                    viewingReport.screening.status === 'passed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {viewingReport.screening.status === 'passed' ? 'Passed' : 'Failed'}
                </span>
                <p className="text-sm text-slate-700 mt-2">
                  {viewingReport.screening.ai_feedback || 'No feedback available.'}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-slate-500 uppercase font-semibold">AI Score</p>
                <p className="text-3xl font-bold text-slate-900">
                  {viewingReport.screening.ai_score}/100
                </p>
              </div>
            </div>

            {/* Recorded Video Player */}
            {viewingReport.screening.video_url && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Recorded Video Interview
                </h3>
                <video
                  src={viewingReport.screening.video_url}
                  controls
                  className="w-full max-h-72 rounded-xl bg-black"
                />
              </div>
            )}

            {/* Q&A Transcript */}
            {Array.isArray(viewingReport.screening.questions) &&
              viewingReport.screening.questions.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Questions & Spoken Transcript
                  </h3>
                  {viewingReport.screening.questions.map((q, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                    >
                      <p className="text-xs font-semibold text-slate-900">
                        Q{idx + 1}: {q}
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {viewingReport.screening.answers?.[idx] || 'No answer recorded.'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {schedulingApp && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Schedule Interview</h2>
                <p className="text-xs text-slate-500">
                  Candidate:{' '}
                  <span className="font-medium text-slate-700">
                    {schedulingApp.candidate_name}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSchedulingApp(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleScheduleInterview} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Interview Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-600 outline-none text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Meeting Link (Google Meet / Zoom / Teams)
                </label>
                <input
                  type="url"
                  placeholder="https://meet.google.com/abc-defg-hij"
                  value={meetingLink}
                  onChange={(e) => setMeetingLink(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-600 outline-none text-slate-900"
                />
              </div>

              <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg text-xs text-amber-800 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  A unique <strong>C-Agent Pairing Code</strong> (e.g.,{' '}
                  <code>CHIRE-8492</code>) will be generated automatically for live AI-usage
                  detection.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSchedulingApp(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingInterview}
                  className="px-4 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition disabled:opacity-50"
                >
                  {savingInterview ? 'Scheduling...' : 'Confirm & Generate Code'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}