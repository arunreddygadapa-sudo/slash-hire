import Link from 'next/link';
import Navbar from '@/components/Navbar';
import {
  ShieldCheck,
  UserCheck,
  MonitorCheck,
  AlertTriangle,
  Scale,
  Ban,
  ArrowRight,
} from 'lucide-react';

export default function TrustSafetyPage() {
  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-10 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 glass-pill px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest text-teal-800 dark:text-teal-300">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
            Trust, Safety &amp; Integrity
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-black tracking-tight">
            Trust &amp; Safety at Slash Hire
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600">
            How Cognisys Soft Services &amp; IT Solutions LLP protects genuine job seekers from scams and shields employers from proxy interviews.
          </p>
        </div>

        {/* Core Safety Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-black text-white flex items-center justify-center">
              <Ban className="w-5 h-5" />
            </div>
            <h2 className="text-base font-extrabold text-black">1. Zero Fees for Candidates</h2>
            <p className="text-xs text-neutral-700 leading-relaxed">
              Applying for jobs, running AI Skill-Gap X-Ray, recording adaptive video screenings, and earning a Verified Skill Passport are 100% free for candidates. Recruiters are strictly prohibited from demanding registration fees, training charges, or deposits.
            </p>
          </div>

          <div className="glass-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-black text-white flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <h2 className="text-base font-extrabold text-black">2. Employer Verification</h2>
            <p className="text-xs text-neutral-700 leading-relaxed">
              Every recruiter account undergoes onboarding review by Cognisys Soft Services &amp; IT Solutions LLP before gaining access to the Talent Pool or ATS Pipeline. Unverified or misleading listings are removed immediately.
            </p>
          </div>
        </div>

        {/* Integrity Standards Section */}
        <section id="integrity" className="glass-card p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <MonitorCheck className="w-6 h-6 text-teal-700 dark:text-teal-400" />
            <h2 className="text-xl font-black text-black">
              C-Agent Interview Integrity Standards
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
            C-Agent is designed to establish fair, verifiable technical interviews without invasive background surveillance:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-white/75 dark:bg-neutral-900/70 border border-black/10 space-y-2">
              <p className="font-bold text-black">What C-Agent Checks (Active Session Only)</p>
              <ul className="space-y-1.5 text-neutral-700">
                <li>• Active pairing via a unique one-time session code (<code className="font-semibold">CHIRE-XXXX</code>).</li>
                <li>• Full-screen session focus during the live interview.</li>
                <li>• Detection of unauthorized AI copilot tools, live transcription overlays, and multi-display setups.</li>
                <li>• Real-time 0–100% Trust Score telemetry for the hiring panel.</li>
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-white/75 dark:bg-neutral-900/70 border border-black/10 space-y-2">
              <p className="font-bold text-black">What C-Agent Never Does</p>
              <ul className="space-y-1.5 text-neutral-700">
                <li>• Never monitors your computer outside an active paired session.</li>
                <li>• Never reads personal files, passwords, banking details, or keystrokes.</li>
                <li>• Stops all telemetry immediately when you click Stop Session or close the app.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Fair AI & Reporting */}
        <section className="glass-card p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-amber-600" />
            <h2 className="text-lg font-extrabold text-black">Fairness &amp; Human-in-the-Loop Decisions</h2>
          </div>
          <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
            Slash Hire&apos;s AI Skill-Gap X-Ray and adaptive screening scores are decision-support signals—final shortlisting, interview selection, and hiring offers are always made by human recruiters and hiring managers.
          </p>

          <div className="pt-3 flex flex-wrap items-center gap-3">
            <Link
              href="/report-issue"
              className="glass-btn-primary inline-flex items-center gap-2 text-xs font-semibold px-5 py-2.5 rounded-full"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Report a Safety Concern or Fake Job
            </Link>
            <Link
              href="/privacy"
              className="glass-btn-secondary inline-flex items-center gap-2 text-xs font-semibold px-5 py-2.5 rounded-full"
            >
              Read Privacy Policy <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}