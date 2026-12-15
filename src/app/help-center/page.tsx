'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import {
  LifeBuoy,
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  Loader2,
  Building2,
  AlertTriangle,
} from 'lucide-react';

export default function HelpCenterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('Account & Login / OTP');
  const [subject, setSubject] = useState('');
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
          type: 'help',
          name,
          email,
          phone,
          category,
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not raise ticket.');
      } else {
        setTicketId(data.ticketId);
        setSubject('');
        setMessage('');
      }
    } catch {
      setError('Network error. Please try again or contact Support@slashhire.in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-10 space-y-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 glass-pill px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest text-teal-800 dark:text-teal-300">
            <LifeBuoy className="w-3.5 h-3.5 text-amber-600" />
            Slash Hire Help Center
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-black tracking-tight">
            How can we help you?
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600">
            Raise a support ticket or reach the Cognisys Soft Services &amp; IT Solutions LLP support desk directly.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Cognisys IT Solutions Contact Card */}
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
                  <p className="text-xs text-neutral-600">Official Slash Hire Support Desk</p>
                </div>
              </div>

              <div className="space-y-3.5 text-xs text-neutral-700 pt-2 border-t border-black/10">
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-black">Support Email</p>
                    <a href="mailto:Support@slashhire.in" className="hover:underline">
                      Support@slashhire.in
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-black">Phone / WhatsApp Support</p>
                    <a href="tel:+919885550735" className="hover:underline">
                      +91 9885550735
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-black shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-black">Registered Office</p>
                    <p>6-243/SP Boduppal, Hyderabad, Telangana, India — 500039</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-black shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-black">Support Hours</p>
                    <p>Monday – Saturday, 9:30 AM – 7:00 PM IST</p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-black/10">
                <Link
                  href="/report-issue"
                  className="glass-btn-secondary w-full inline-flex items-center justify-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-xl"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  Need to Report a Bug or Suspicious Job?
                </Link>
              </div>
            </div>

            {/* Quick Help Topics */}
            <div className="glass-card p-6 space-y-3">
              <h3 className="text-sm font-extrabold text-black">Common Help Topics</h3>
              <ul className="space-y-2 text-xs text-neutral-700 leading-relaxed">
                <li><strong>• Email OTP Issues:</strong> Check your Spam/Promotions folder or use Resend OTP after 30 seconds.</li>
                <li><strong>• C-Agent Pairing:</strong> Launch C-Agent on Windows, enter your interviewer&apos;s <code className="font-semibold">CHIRE-XXXX</code> code, and keep it running in full-screen.</li>
                <li><strong>• Employer Onboarding:</strong> Visit <Link href="/recruiter/signup" className="underline font-semibold text-black">Request Callback</Link> for instant recruiter activation.</li>
              </ul>
            </div>
          </aside>

          {/* Right: Raise a Ticket Form */}
          <section className="lg:col-span-7 glass-card p-6 sm:p-8">
            <h2 className="text-lg font-extrabold text-black mb-1">Raise a Support Ticket</h2>
            <p className="text-xs text-neutral-600 mb-6">
              Submit your request below. Our support team typically responds within 4 business hours.
            </p>

            {ticketId ? (
              <div className="p-6 rounded-2xl bg-white/90 dark:bg-neutral-900 border border-teal-500/40 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-teal-700 dark:text-teal-400 mx-auto" />
                <h3 className="text-base font-extrabold text-black">Support Ticket Created</h3>
                <p className="text-xs text-neutral-700">
                  Your Ticket ID is <span className="font-black text-teal-800 dark:text-teal-400">{ticketId}</span>.
                  Cognisys IT Solutions support will reach out to <strong>{email}</strong> shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setTicketId(null)}
                  className="glass-btn-primary text-xs font-semibold px-5 py-2.5 rounded-full"
                >
                  Raise Another Ticket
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
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl bg-white/85 text-black outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Email Address *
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
                      Mobile Number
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
                      Help Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl bg-white/85 text-black outline-none focus:ring-2 focus:ring-black"
                    >
                      <option>Account &amp; Login / OTP</option>
                      <option>Job Application &amp; Profile</option>
                      <option>AI Video Screening</option>
                      <option>C-Agent Desktop App</option>
                      <option>Recruiter / Employer Billing</option>
                      <option>General Inquiry</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Subject *
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief summary of your question"
                    className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl bg-white/85 text-black outline-none focus:ring-2 focus:ring-black"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    How can we help? *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe your question or issue in detail..."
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
                      <Loader2 className="w-4 h-4 animate-spin" /> Submitting Ticket...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> Raise Support Ticket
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