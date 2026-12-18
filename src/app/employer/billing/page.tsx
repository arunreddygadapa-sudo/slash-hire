'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import {
  CheckCircle2,
  Sparkles,
  Building2,
  Mail,
  Phone,
  Lock,
  User,
  Loader2,
  X,
  ShieldCheck,
} from 'lucide-react';

type PlanTier = 'starter' | 'growth' | 'agency';
type BillingCycle = 'monthly' | 'annual';

interface PlanOption {
  id: PlanTier;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  jobLimitLabel: string;
  popular?: boolean;
  features: string[];
}

const PLANS: PlanOption[] = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For growing teams hiring for core roles.',
    monthlyPrice: 1299,
    annualPrice: 12990,
    jobLimitLabel: 'Up to 5 active job postings',
    features: [
      'Up to 5 active job postings',
      'AI Skill-Gap X-Ray & ATS pipeline',
      'Company logo & Non-Disclosure salary toggle',
      'Public Verified Skill Passports',
      '30-day or 365-day validity',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    tagline: 'Built for fast-growing tech teams and HR departments.',
    monthlyPrice: 2499,
    annualPrice: 24990,
    jobLimitLabel: 'Up to 15 active job postings',
    popular: true,
    features: [
      'Up to 15 active job postings',
      'AI Video Screenings + Adaptive Follow-Ups',
      'Zero-Login Client-Ready Dossiers',
      'AI Reverse-Match Talent Pool',
      'C-Agent Live Integrity Telemetry',
    ],
  },
  {
    id: 'agency',
    name: 'Agency',
    tagline: 'High-volume staffing & recruitment agencies.',
    monthlyPrice: 4299,
    annualPrice: 42990,
    jobLimitLabel: 'Unlimited active job postings',
    features: [
      'Unlimited active job postings',
      'Everything in Growth',
      'Unlimited AI screenings & C-Agent sessions',
      'Dedicated recruiter analytics & priority support',
      'Early-renewal day-stacking included',
    ],
  },
];

export default function EmployerBillingPage() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<PlanOption | null>(null);

  // Registration / Activation Request Form
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const openModal = (plan: PlanOption) => {
    setSelectedPlan(plan);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;

    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/recruiter/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          companyName: companyName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
          planTier: selectedPlan.id,
          billingCycle,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not submit your recruiter request.');
      } else {
        setSuccessMsg(
          `Request submitted for ${selectedPlan.name} (${
            billingCycle === 'annual' ? '365 Days' : '30 Days'
          }). Our team will activate your account shortly.`
        );
        setFullName('');
        setCompanyName('');
        setEmail('');
        setPhone('');
        setPassword('');
      }
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-12 space-y-10">
        {/* Header */}
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 glass-pill px-3.5 py-1 rounded-full text-xs font-bold text-teal-800">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
            Employer Plans &amp; Billing
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Scale Your Hiring with Slash Hire
          </h1>
          <p className="text-sm text-slate-600">
            Simple, transparent pricing with 30-day monthly or 365-day annual validity. Fast onboarding and instant activation via our admin team.
          </p>

          {/* Monthly / Annual Toggle */}
          <div className="inline-flex items-center p-1 rounded-full bg-white border border-slate-200 shadow-sm mt-2">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-5 py-2 rounded-full text-xs font-bold transition ${
                billingCycle === 'monthly'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly (30 Days)
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`px-5 py-2 rounded-full text-xs font-bold transition inline-flex items-center gap-1.5 ${
                billingCycle === 'annual'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Annual (365 Days)
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-800 font-extrabold">
                2 Months Free
              </span>
            </button>
          </div>
        </div>

        {/* 3 Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {PLANS.map((plan) => {
            const price =
              billingCycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;

            return (
              <div
                key={plan.id}
                className={`glass-card p-7 flex flex-col justify-between space-y-6 ${
                  plan.popular ? 'border-2 border-slate-900 shadow-lg' : ''
                }`}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-extrabold text-slate-900">
                      {plan.name}
                    </h2>
                    {plan.popular && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        <Sparkles className="w-3 h-3" /> Most Popular
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-black text-slate-900">
                        ₹{price.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        /{billingCycle === 'annual' ? 'year' : 'month'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-2">{plan.tagline}</p>
                  </div>

                  <ul className="space-y-2.5 pt-4 border-t border-slate-100">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-xs text-slate-700"
                      >
                        <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => openModal(plan)}
                  className="glass-btn-primary w-full py-3 rounded-full text-xs font-bold text-white"
                >
                  Select {plan.name}
                </button>
              </div>
            );
          })}
        </div>

        {/* Already have an account strip */}
        <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <p className="text-slate-600">
            Already an active recruiter on Slash Hire? Sign in to post jobs and manage your ATS pipeline.
          </p>
          <Link
            href="/recruiter"
            className="font-bold text-teal-800 hover:underline"
          >
            Go to Recruiter Portal →
          </Link>
        </div>
      </main>

      {/* Registration / Plan Request Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 relative">
            <button
              type="button"
              onClick={() => setSelectedPlan(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                {selectedPlan.name} Plan ·{' '}
                {billingCycle === 'annual' ? '365 Days' : '30 Days'}
              </span>
              <h2 className="text-xl font-black text-slate-900 mt-0.5">
                ₹
                {(billingCycle === 'annual'
                  ? selectedPlan.annualPrice
                  : selectedPlan.monthlyPrice
                ).toLocaleString('en-IN')}{' '}
                <span className="text-xs font-medium text-slate-500">
                  /{billingCycle === 'annual' ? 'year' : 'month'}
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Create your recruiter account. Our admin team will verify and activate your plan.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            {successMsg ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold leading-relaxed">
                  {successMsg}
                </div>
                <div className="flex gap-2">
                  <Link
                    href="/recruiter"
                    className="glass-btn-primary flex-1 text-center py-2.5 rounded-full text-xs font-bold text-white"
                  >
                    Go to Recruiter Login
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(null)}
                    className="px-4 py-2.5 rounded-full text-xs font-bold border border-slate-200 text-slate-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Your Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Arun Reddy"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Company / Agency Name *
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Cognisys IT Solutions"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Work Email *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      required
                      placeholder="hr@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Phone / WhatsApp Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Create Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="Minimum 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 text-slate-900"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="glass-btn-primary w-full py-2.5 rounded-full text-xs font-bold text-white inline-flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
                    </>
                  ) : (
                    `Request ${selectedPlan.name} Activation`
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}