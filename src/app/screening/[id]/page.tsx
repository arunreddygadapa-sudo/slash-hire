'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  Video,
  Mic,
  MicOff,
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Loader2,
  Volume2,
} from 'lucide-react';

interface ScreeningRecord {
  id: string;
  application_id: string;
  job_id: string;
  status: string;
  ai_score: number;
  ai_feedback: string | null;
  video_url?: string | null;
}

interface JobRecord {
  id: string;
  title: string;
  required_skills: string[];
}

function buildQuestions(job: JobRecord): string[] {
  const skills = job.required_skills || [];
  const primarySkill = skills[0] || job.title;
  const secondarySkill = skills[1] || 'system design and debugging';

  return [
    `Tell me about your hands-on experience with ${primarySkill} and a challenging problem you solved using it.`,
    `How do you handle performance, scalability, or debugging when working with ${secondarySkill}?`,
    `Walk me through a recent project relevant to the ${job.title} role and your exact contribution.`,
    `If you had to deliver a critical feature under a tight deadline with unclear requirements, how would you approach it?`,
  ];
}

function VideoAIScreeningContent() {
  const params = useParams();
  const screeningId = params.id as string;

  const [screening, setScreening] = useState<ScreeningRecord | null>(null);
  const [job, setJob] = useState<JobRecord | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Interview Flow State
  const [started, setStarted] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<string[]>(['', '', '', '']);
  const [isListening, setIsListening] = useState(false);
  const [generatingFollowUp, setGeneratingFollowUp] = useState(false);
  const [followUpIdx, setFollowUpIdx] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const [result, setResult] = useState<{
    score: number;
    status: string;
    feedback: string;
    videoUrl?: string | null;
  } | null>(null);

  // Media & Speech Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    async function loadScreening() {
      const { data: sData } = await supabase
        .from('ai_screenings')
        .select('*')
        .eq('id', screeningId)
        .single();

      if (!sData) {
        setLoading(false);
        return;
      }

      setScreening(sData);

      if (sData.status === 'passed' || sData.status === 'failed') {
        setResult({
          score: sData.ai_score,
          status: sData.status,
          feedback: sData.ai_feedback || '',
          videoUrl: sData.video_url,
        });
      }

      const { data: jData } = await supabase
        .from('jobs')
        .select('id, title, required_skills')
        .eq('id', sData.job_id)
        .single();

      if (jData) {
        setJob(jData);
        try {
          const qRes = await fetch('/api/screening/questions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ screeningId: sData.id }),
          });
          const qData = await qRes.json();
          if (qRes.ok && Array.isArray(qData.questions) && qData.questions.length > 0) {
            setQuestions(qData.questions);
            setAnswers(new Array(qData.questions.length).fill(''));
          } else {
            const fallbackQs = buildQuestions(jData);
            setQuestions(fallbackQs);
            setAnswers(new Array(fallbackQs.length).fill(''));
          }
        } catch {
          const fallbackQs = buildQuestions(jData);
          setQuestions(fallbackQs);
          setAnswers(new Array(fallbackQs.length).fill(''));
        }
      }

      setLoading(false);
    }

    if (screeningId) loadScreening();

    return () => {
      stopMediaAndSpeech();
    };
  }, [screeningId]);

  const speakQuestion = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const startSpeechRecognition = (qIndex: number) => {
    if (typeof window === 'undefined') return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }

    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + ' ';
      }
      setAnswers((prev) => {
        const next = [...prev];
        next[qIndex] = transcript.trim();
        return next;
      });
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
    recognitionRef.current = recognition;
    setIsListening(true);
  };

  const stopSpeechRecognition = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  };

  const stopMediaAndSpeech = () => {
    stopSpeechRecognition();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
  };

  const handleStartInterview = async () => {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      chunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;

      setStarted(true);
      if (questions[0]) {
        speakQuestion(questions[0]);
        startSpeechRecognition(0);
      }
    } catch {
      setCameraError(
        'Camera and Microphone access is required for Video AI Screening. Please allow permissions and try again.'
      );
    }
  };

  const handleNextQuestion = async () => {
    stopSpeechRecognition();

    const currentAnswer = (answers[currentIdx] || '').trim();

    // Adaptive AI Follow-Up after Question 1 if the candidate gave a substantive answer
    if (currentIdx === 0 && followUpIdx === null && currentAnswer.length >= 15) {
      setGeneratingFollowUp(true);
      try {
        const res = await fetch('/api/screening/followup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jobTitle: job?.title,
            question: questions[0],
            answer: currentAnswer,
          }),
        });
        const data = await res.json();
        if (res.ok && data.followUp) {
          const updatedQuestions = [
            questions[0],
            data.followUp,
            ...questions.slice(1),
          ];
          const updatedAnswers = [
            answers[0],
            '',
            ...answers.slice(1),
          ];
          setQuestions(updatedQuestions);
          setAnswers(updatedAnswers);
          setFollowUpIdx(1);
          setCurrentIdx(1);
          setGeneratingFollowUp(false);
          speakQuestion(data.followUp);
          startSpeechRecognition(1);
          return;
        }
      } catch {
        // Fall through to standard next question if API fails
      } finally {
        setGeneratingFollowUp(false);
      }
    }

    const nextIdx = currentIdx + 1;
    setCurrentIdx(nextIdx);
    if (questions[nextIdx]) {
      speakQuestion(questions[nextIdx]);
      startSpeechRecognition(nextIdx);
    }
  };

  const handleFinishInterview = async () => {
    if (!screening || !job) return;
    setSubmitting(true);
    stopSpeechRecognition();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    // 1. Stop recording and get final WebM blob
    const videoBlob = await new Promise<Blob | null>((resolve) => {
      const recorder = mediaRecorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        resolve(null);
        return;
      }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        resolve(blob);
      };
      recorder.stop();
    });

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }

    // 2. Upload recorded video to Supabase Storage
    let uploadedVideoUrl: string | null = null;
    if (videoBlob && videoBlob.size > 0) {
      const filePath = `${screening.id}-${Date.now()}.webm`;
      const { error: uploadErr } = await supabase.storage
        .from('screening-videos')
        .upload(filePath, videoBlob, { contentType: 'video/webm' });

      if (!uploadErr) {
        const { data: urlData } = supabase.storage
          .from('screening-videos')
          .getPublicUrl(filePath);
        uploadedVideoUrl = urlData.publicUrl;

        await supabase
          .from('ai_screenings')
          .update({ video_url: uploadedVideoUrl })
          .eq('id', screening.id);
      }
    }

    // 3. Send spoken transcripts to AI Evaluator
    const qaPairs = questions.map((q, idx) => ({
      question: q,
      answer: answers[idx] || 'No spoken response recorded.',
    }));

    const res = await fetch('/api/screening/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        screeningId: screening.id,
        applicationId: screening.application_id,
        jobTitle: job.title,
        requiredSkills: job.required_skills || [],
        qaPairs,
      }),
    });

    const data = await res.json();
    setSubmitting(false);

    if (res.ok) {
      setResult({ ...data, videoUrl: uploadedVideoUrl });
    } else {
      alert('Evaluation error: ' + (data.error || 'Please try again.'));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-slate-400">
          Analyzing your resume &amp; JD to prepare tailored AI questions...
        </div>
      </div>
    );
  }

  if (!screening || !job) {
    return (
      <div className="min-h-screen bg-transparent flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <p className="text-slate-600">Screening session not found.</p>
          <Link href="/" className="text-teal-600 hover:underline text-sm">
            Back to Open Positions
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto py-8 px-4">
        {result ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-5 max-w-2xl mx-auto">
            {result.status === 'passed' ? (
              <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto" />
            ) : (
              <XCircle className="w-16 h-16 text-rose-400 mx-auto" />
            )}

            <div>
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                  result.status === 'passed'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                }`}
              >
                {result.status === 'passed'
                  ? 'Passed Video AI Round — Shortlisted'
                  : 'Did Not Meet Round 1 Cutoff'}
              </span>
              <h2 className="text-3xl font-bold mt-3">AI Score: {result.score} / 100</h2>
            </div>

            <p className="text-sm text-slate-300 bg-slate-800/70 p-4 rounded-xl border border-slate-700">
              {result.feedback}
            </p>

            {result.videoUrl && (
              <div className="pt-2">
                <p className="text-xs text-slate-400 mb-2">Recorded Interview Playback</p>
                <video
                  src={result.videoUrl}
                  controls
                  className="w-full max-h-64 rounded-xl bg-black mx-auto"
                />
              </div>
            )}

            {result.status === 'passed' && (
              <div className="pt-2">
                <Link
                  href="/download-agent"
                  className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition"
                >
                  Download C-Agent for Round 2 Interview
                </Link>
              </div>
            )}

            <div>
              <Link href="/" className="text-sm text-slate-400 hover:text-white">
                Return to Open Positions
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Left: Live Webcam Feed */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Video className="w-4 h-4 text-amber-400" />
                  Candidate Camera
                </div>
                {started && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400 bg-rose-500/10 px-2.5 py-1 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                    REC
                  </span>
                )}
              </div>

              <div className="relative aspect-video bg-black rounded-xl overflow-hidden flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                {!started && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 p-6 text-center">
                    <Video className="w-10 h-10 text-slate-500 mb-2" />
                    <p className="text-sm text-slate-300">
                      Your webcam and microphone will activate when you start the interview.
                    </p>
                  </div>
                )}
              </div>

              {cameraError && (
                <div className="p-3 rounded-lg bg-rose-500/20 border border-rose-500/40 text-xs text-rose-200">
                  {cameraError}
                </div>
              )}
            </div>

            {/* Right: AI Interviewer Panel */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-lg font-bold">Slash Hire Video AI Interviewer</h1>
                  <p className="text-xs text-slate-400">Role: {job.title}</p>
                </div>
              </div>

              {!started ? (
                <div className="space-y-4">
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Welcome to your automated <strong>Round 1 Video AI Screening</strong>.
                    Our AI has reviewed your resume and the job description to prepare tailored
                    technical questions—including <strong>live adaptive follow-ups</strong> based
                    on your spoken answers.
                  </p>
                  <button
                    onClick={handleStartInterview}
                    className="w-full inline-flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 text-white font-semibold py-3 rounded-xl transition"
                  >
                    <Video className="w-5 h-5" /> Start Video AI Interview
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <div className="flex items-center gap-2">
                      <span>
                        Question {currentIdx + 1} of {questions.length}
                      </span>
                      {followUpIdx === currentIdx && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-300 bg-teal-500/20 border border-teal-500/30 px-2 py-0.5 rounded-full">
                          <Sparkles className="w-3 h-3" />
                          Adaptive Follow-Up
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => speakQuestion(questions[currentIdx])}
                      className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Replay Audio
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 text-base font-medium leading-relaxed">
                    {questions[currentIdx]}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-400">
                        Live Speech Transcript (you can also edit if needed)
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          isListening
                            ? stopSpeechRecognition()
                            : startSpeechRecognition(currentIdx)
                        }
                        className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full ${
                          isListening
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {isListening ? (
                          <>
                            <Mic className="w-3.5 h-3.5 animate-pulse" /> Listening...
                          </>
                        ) : (
                          <>
                            <MicOff className="w-3.5 h-3.5" /> Mic Paused (Resume)
                          </>
                        )}
                      </button>
                    </div>

                    <textarea
                      rows={4}
                      placeholder="Speak your answer out loud..."
                      className="w-full p-3 text-sm bg-slate-950 border border-slate-700 rounded-xl text-white focus:ring-2 focus:ring-amber-500 outline-none"
                      value={answers[currentIdx] || ''}
                      onChange={(e) => {
                        const next = [...answers];
                        next[currentIdx] = e.target.value;
                        setAnswers(next);
                      }}
                    />
                  </div>

                  {currentIdx < questions.length - 1 ? (
                    <button
                      type="button"
                      disabled={generatingFollowUp}
                      onClick={handleNextQuestion}
                      className="w-full inline-flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 text-white font-semibold py-3 rounded-xl transition disabled:opacity-60"
                    >
                      {generatingFollowUp ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> AI is analyzing your answer...
                        </>
                      ) : (
                        <>
                          Next Question <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleFinishInterview}
                      className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 rounded-xl transition disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Uploading Video &amp; Grading...
                        </>
                      ) : (
                        <>Finish &amp; Submit Video Interview</>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function AIScreeningPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
          Loading Video AI Screening...
        </div>
      }
    >
      <VideoAIScreeningContent />
    </Suspense>
  );
}