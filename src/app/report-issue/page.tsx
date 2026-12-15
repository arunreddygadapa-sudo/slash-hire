'use client';

import { useState } from 'react';
import Navbar from '@/components/Navbar';
import {
  AlertTriangle,
  Mail,
  Phone,
  MapPin,
  Building2,
  Send,
  CheckCircle2,
  Loader2,
  ShieldAlert,
} from 'lucide-react';

export default function ReportIssuePage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('Technical Bug / App Error');
  const [severity, setSeverity] = useState('Medium');
  const [pageUrl, setPageUrl] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ticketId, setTicketId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/support/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'report',
          name,
          email,
          phone,
          category,
          severity,
          pageUrl,
          subject: `${category} (${severity})`,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit issue report.');
      } else {
        setTicketId(data.ticketId);
        setPageUrl('');
        setMessage('');
      }
    } catch {
      setError('Network error. Please email Support@slashhire.in directly.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-10 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 glass-pill px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">
            <AlertTriangle className="w-3.5 h-3.5" />
            Issue &amp; Incident Reporting
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-black tracking-tight">
            Report an Issue
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600">
            Report a technical bug, suspicious job listing, fraudulent recruiter, or C-Agent problem directly to Cognisys IT Solutions.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Escalation & Cognisys Contact Details */}
          <aside className="lg:col-span-5 space-y-4">
            <div className="glass-card p-6 space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-black text-white flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-black">
                    Cognisys Soft Services &amp; IT Solutions LLP
                  </h2>
                  <p className="text-xs text-neutral-600">Incident &amp; Safety Escalation Desk</p>
                </div>
              </div>

              <div className="space-y-3.5 text-xs text-neutral-700 pt-2 border-t border-black/10">
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-black">Direct Report Email</p>
                    <a href="mailto:Support@slashhire.in" className="hover:underline">
                      Support@slashhire.in
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-black">Urgent Helpline</p>
                    <a href="tel:+919885550735" className="hover:underline">
                      +91 9885550735
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-black shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-black">Headquarters</p>
                    <p>6-243/SP Boduppal, Hyderabad, Telangana, India — 500039</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-card p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-black">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                Zero-Tolerance Fraud Policy
              </div>
              <p className="text-xs text-neutral-700 leading-relaxed">
                Slash Hire never charges candidates for job applications or interviews. If any recruiter asks you for money, security deposits, or personal banking OTPs, report it immediately here—we suspend verified violators within 24 hours.
              </p>
            </div>
          </aside>

          {/* Right: Issue Report Form */}
          <section className="lg:col-span-7 glass-card p-6 sm:p-8">
            <h2 className="text-lg font-extrabold text-black mb-1">Submit an Issue Report</h2>
            <p className="text-xs text-neutral-600 mb-6">
              Include the job title, page link, or error message so our engineering &amp; safety team can act quickly.
            </p>

            {ticketId ? (
              <div className="p-6 rounded-2xl bg-white/90 dark:bg-neutral-900 border border-amber-500/40 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-teal-700 dark:text-teal-400 mx-auto" />
                <h3 className="text-base font-extrabold text-black">Issue Logged Successfully</h3>
                <p className="text-xs text-neutral-700">
                  Reference ID: <span className="font-black text-amber-600 dark:text-amber-400">{ticketId}</span>.
                  Our team at Cognisys IT Solutions has received your report and will follow up at <strong>{email}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setTicketId(null)}
                  className="glass-btn-primary text-xs font-semibold px-5 py-2.5 rounded-full"
                >
                  Report Another Issue
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 rounded-xl bg-neutral-900 text-white text-xs">{error}</div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl bg-white/85 text-black outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Your Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl bg-white/85 text-black outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Issue Type *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl bg-white/85 text-black outline-none focus:ring-2 focus:ring-black"
                    >
                      <option>Technical Bug / App Error</option>
                      <option>Fake Job / Fraudulent Recruiter</option>
                      <option>C-Agent Camera / Mic / Full-Screen Bug</option>
                      <option>AI Screening / Upload Failure</option>
                      <option>Proxy Interview / Integrity Abuse</option>
                      <option>Other Issue</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Urgency Level *
                    </label>
                    <select
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl bg-white/85 text-black outline-none focus:ring-2 focus:ring-black"
                    >
                      <option>Low</option>
                      <option>Medium</option>
                      <option>High (Blocking Interview / Application)</option>
                      <option>Critical (Fraud / Security)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Phone Number (Optional)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 9876543210"
                      className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl bg-white/85 text-black outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Affected Page / Job Link (Optional)
                    </label>
                    <input
                      type="text"
                      value={pageUrl}
                      onChange={(e) => setPageUrl(e.target.value)}
                      placeholder="e.g. slashhire.in/jobs/..."
                      className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl bg-white/85 text-black outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Issue Description *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="What happened, what device/browser were you using, and any error text shown..."
                    className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl bg-white/85 text-black outline-none focus:ring-2 focus:ring-black"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="glass-btn-primary w-full inline-flex items-center justify-center gap-2 text-sm font-semibold py-3 rounded-xl disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Submitting Report...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> Submit Issue Report
                    </>
                  )}
                </button>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}