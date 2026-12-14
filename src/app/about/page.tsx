import Link from 'next/link';
import Navbar from '@/components/Navbar';
import {
  ShieldCheck,
  Sparkles,
  Video,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Building2,
} from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto py-12 px-4 space-y-12">
        {/* Hero */}
        <section className="glass-card p-8 sm:p-10 text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-3.5 py-1 rounded-full">
            <Building2 className="w-3.5 h-3.5" />
            A Product of Cognisys Soft Services &amp; IT Solutions LLP
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
            Hiring Built on Proof, Not Just PDF Resumes
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Slash Hire is an AI-verified recruitment and ATS platform engineered by{' '}
            <strong>Cognisys Soft Services &amp; IT Solutions LLP</strong>. We combine AI skill matching, adaptive video screening, and our proprietary C-Agent desktop integrity monitor so genuine talent gets hired faster and employers never waste time on fake profiles.
          </p>
        </section>

        {/* Product Pillars */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="glass-card p-6 space-y-2.5">
            <Sparkles className="w-6 h-6 text-amber-600" />
            <h2 className="font-bold text-slate-900">AI Skill-Gap X-Ray</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Candidates instantly see their exact % match against open jobs, matched skills, missing gaps, and tailored preparation tips before applying.
            </p>
          </div>
          <div className="glass-card p-6 space-y-2.5">
            <Video className="w-6 h-6 text-teal-700" />
            <h2 className="font-bold text-slate-900">Adaptive AI Screening</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Short structured video screenings replace repetitive L1 phone calls—generating Zero-Login Client Dossiers hiring managers can review in 60 seconds.
            </p>
          </div>
          <div className="glass-card p-6 space-y-2.5">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
            <h2 className="font-bold text-slate-900">C-Agent Integrity Shield</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Our lightweight desktop companion monitors live interviews for unauthorized AI overlays, proxy tools, and secondary screens—producing a real-time 0–100% Trust Score.
            </p>
          </div>
        </section>

        {/* Comparison Table: Why Slash Hire is Different */}
        <section id="recruiters" className="glass-card p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Why Slash Hire Is Different from Traditional Job Portals
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Built from real staffing and enterprise hiring experience in India and the US.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase">
                  <th className="py-3 pr-4">Capability</th>
                  <th className="py-3 px-4 text-teal-800">Slash Hire</th>
                  <th className="py-3 pl-4">Traditional Job Boards</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-slate-700">
                <tr>
                  <td className="py-3 pr-4 font-semibold">Candidate Verification</td>
                  <td className="py-3 px-4 text-emerald-700 font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> OTP + AI Video + Verified Skill Passport
                    </span>
                  </td>
                  <td className="py-3 pl-4 text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <XCircle className="w-4 h-4 text-rose-400" /> Unverified PDF resumes
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold">Interview Anti-Cheat</td>
                  <td className="py-3 px-4 text-emerald-700 font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Live C-Agent Telemetry &amp; Trust Score
                    </span>
                  </td>
                  <td className="py-3 pl-4 text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <XCircle className="w-4 h-4 text-rose-400" /> None
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold">Client Submissions</td>
                  <td className="py-3 px-4 text-emerald-700 font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> 1-Click Zero-Login Client Dossiers
                    </span>
                  </td>
                  <td className="py-3 pl-4 text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <XCircle className="w-4 h-4 text-rose-400" /> Email attachments &amp; spreadsheets
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold">Candidate Experience</td>
                  <td className="py-3 px-4 text-emerald-700 font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Live ATS stage tracking &amp; AI Match %
                    </span>
                  </td>
                  <td className="py-3 pl-4 text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <XCircle className="w-4 h-4 text-rose-400" /> Black-hole applications
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* CTA */}
        <section id="candidates" className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/"
            className="glass-btn-primary inline-flex items-center gap-2 text-white text-sm font-semibold px-6 py-3 rounded-full"
          >
            Explore Open Jobs <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/recruiter/signup"
            className="inline-flex items-center gap-2 bg-white border border-slate-300 hover:border-teal-500 text-slate-800 text-sm font-semibold px-6 py-3 rounded-full transition"
          >
            Request Recruiter Callback
          </Link>
        </section>
      </main>
    </div>
  );
}