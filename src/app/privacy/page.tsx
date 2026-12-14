import Navbar from '@/components/Navbar';
import { Shield } from 'lucide-react';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto py-12 px-4">
        <article className="glass-card p-8 sm:p-10 space-y-6 text-sm text-slate-700 leading-relaxed">
          <div className="space-y-2 border-b border-slate-200/80 pb-5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
              <Shield className="w-3.5 h-3.5" /> Privacy Policy
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Slash Hire Privacy Policy
            </h1>
            <p className="text-xs text-slate-500">
              Effective Date: December 2026 • Operated by Cognisys Soft Services &amp; IT Solutions LLP
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">1. Who We Are</h2>
            <p>
              Slash Hire (<strong>slashhire.in</strong>) is a recruitment, AI screening, and interview integrity platform owned and operated by{' '}
              <strong>Cognisys Soft Services &amp; IT Solutions LLP</strong>, Hyderabad, Telangana, India.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">2. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Candidates:</strong> Full name, email address, verified mobile number, current location, date of birth, gender, resume/CV files, skills, CTC/notice period details, and recorded AI video screening responses.
              </li>
              <li>
                <strong>Recruiters &amp; Employers:</strong> Work email, mobile number, company details, job postings, and subscription billing metadata processed securely via Razorpay.
              </li>
              <li>
                <strong>C-Agent Integrity Telemetry:</strong> During active, consented interview sessions only, C-Agent records process/window integrity flags and display configuration to compute a session Trust Score. C-Agent does not run outside active interview sessions.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">3. How We Use Your Data</h2>
            <p>
              We use your information strictly to match candidates with open roles, generate Verified Skill Passports and Client Dossiers for hiring evaluation, verify identities via OTP, send transactional application/interview notifications, and process employer subscriptions. We never sell personal data to third-party data brokers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">4. Data Security &amp; Retention</h2>
            <p>
              All authentication, profile records, and uploaded resumes are stored using encrypted cloud infrastructure (Supabase &amp; TLS). Payment card/UPI details are handled directly by Razorpay and are never stored on Slash Hire servers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">5. Your Rights &amp; Contact</h2>
            <p>
              You may request access, correction, or deletion of your account and profile data at any time by emailing{' '}
              <a href="mailto:support@slashhire.in" className="text-teal-700 font-semibold hover:underline">
                support@slashhire.in
              </a>.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}