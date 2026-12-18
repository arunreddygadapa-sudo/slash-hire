'use client';

import { useState } from 'react';
import Navbar from '@/components/Navbar';
import {
  Check,
  Building2,
  Mail,
  Phone,
  Globe,
  User,
  Lock,
  Sparkles,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

type PlanTier = 'starter' | 'growth' | 'agency';
type BillingCycle = 'monthly' | 'annual';

const PLANS: {
  id: PlanTier;
  name: string;
  tagline: string;
  monthly: number;
  annual: number;
  badge?: string;
  features: string[];
}[] = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'Built for startups & small teams',
    monthly: 1299,
    annual: 12990,
    features: [
      'Up to 5 Active Job Postings',
      'Unlimited Candidate Applications',
      'Automated ATS Resume Scoring',
      'AI Round 1 Video Screening',
      'C-Agent Anti-Proxy Trust Scores',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    tagline: 'Best for fast-growing companies',
    monthly: 2499,
    annual: 24990,
    badge: 'Most Popular',
    features: [
      'Up to 15 Active Job Postings',
      'Unlimited Talent Pool Access',
      'AI Video Screening & Skill Passports',
      'Zero-Login Client Dossiers',
      'Full ATS Pipeline & Analytics',
    ],
  },
  {
    id: 'agency',
    name: 'Agency',
    tagline: 'Built for staffing & enterprise hiring',
    monthly: 4299,
    annual: 42990,
    features: [
      'Unlimited Active Job Postings',
      'Unlimited Candidate & AI Screenings',
      'Priority Featured Job Placement',
      'Custom Company Logo & Branding',
      'Dedicated Onboarding Support',
    ],
  },
];

export default function EmployerBillingPage() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<PlanTier>('growth');

  const [formData, setFormData] = useState({
    companyName: '',
    companyWebsite: '',
    phone: '',
    displayName: '',
    email: '',
    password: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const activePlan = PLANS.find((p) => p.id === selectedPlan) || PLANS[1];
  const displayPrice =
    billingCycle === 'annual' ? activePlan.annual : activePlan.monthly;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/recruiter/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          planTier: selectedPlan,
          billingCycle,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not submit your request.');
      } else {
        setSuccessMsg(data.message);
        setFormData({
          companyName: '',
          companyWebsite: '',
          phone: '',
          displayName: '',
          email: '',
          password: '',
        });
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-10 space-y-12">
        {/* Header */}
        <section className="text-center max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-1.5 glass-pill px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest text-teal-800 dark:text-teal-300">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
            Recruiter &amp; Employer Plans
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-black tracking-tight">
            Simple Pricing to Hire Verified Talent Faster
          </h1>
          <p className="text-sm text-neutral-600">
            Choose your plan, set up your organization account below, and start posting AI-screened jobs once activated.
          </p>

          {/* Monthly / Annual Toggle */}
          <div className="inline-flex items-center gap-1 glass-pill p-1.5 rounded-full">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-5 py-2 rounded-full text-xs font-bold transition ${
                billingCycle === 'monthly'
                  ? 'bg-black text-white'
                  : 'text-neutral-700 hover:text-black'
              }`}
            >
              Monthly (30 Days)
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`px-5 py-2 rounded-full text-xs font-bold transition ${
                billingCycle === 'annual'
                  ? 'bg-black text-white'
                  : 'text-neutral-700 hover:text-black'
              }`}
            >
              Annual (365 Days · 2 Months Free)
            </button>
          </div>
        </section>

        {/* Pricing Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => {
            const isSelected = selectedPlan === plan.id;
            const price = billingCycle === 'annual' ? plan.annual : plan.monthly;

            return (
              <div
                key={plan.id}
                onClick={() => setSelectedPlan(plan.id)}
                className={`glass-card p-6 flex flex-col justify-between cursor-pointer transition border-2 ${
                  isSelected
                    ? 'border-black dark:border-white shadow-lg scale-[1.01]'
                    : 'border-transparent hover:border-black/30'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-black">{plan.name}</h2>
                    {plan.badge && (
                      <span className="bg-black text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-neutral-600">{plan.tagline}</p>

                  <div className="pt-2">
                    <span className="text-3xl font-black text-black">
                      ₹{price.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-neutral-600 ml-1">
                      /{billingCycle === 'annual' ? 'year' : 'month'} + GST
                    </span>
                  </div>

                  <ul className="space-y-2.5 pt-3 border-t border-black/10 text-xs text-neutral-700">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href="#recruiter-setup-form"
                  onClick={() => setSelectedPlan(plan.id)}
                  className={`mt-6 w-full inline-flex items-center justify-center py-2.5 rounded-full text-xs font-bold transition ${
                    isSelected ? 'glass-btn-primary' : 'glass-btn-secondary'
                  }`}
                >
                  {isSelected ? `Selected: ${plan.name}` : `Choose ${plan.name}`}
                </a>
              </div>
            );
          })}
        </section>

        {/* Organization & Recruiter Account Submission Form */}
        <section id="recruiter-setup-form" className="glass-card p-6 sm:p-8 max-w-3xl mx-auto space-y-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 dark:text-teal-400">
              <Sparkles className="w-4 h-4 text-amber-600" />
              Selected Plan: {activePlan.name} — ₹{displayPrice.toLocaleString('en-IN')}/
              {billingCycle === 'annual' ? 'year (365 Days)' : 'month (30 Days)'}
            </div>
            <h2 className="text-2xl font-black text-black">
              Register Your Organization &amp; Choose Your Login
            </h2>
            <p className="text-xs text-neutral-600">
              Submit your organization details and set your preferred login credentials. Once our team confirms payment, your account will be activated automatically.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {successMsg ? (
            <div className="p-6 rounded-2xl bg-teal-50 border border-teal-200 text-teal-900 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-teal-700" />
                Request Submitted Successfully!
              </div>
              <p className="text-xs leading-relaxed">{successMsg}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-black mb-1">
                    Organization / Company Name *
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Acme Tech Pvt Ltd"
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-black mb-1">
                    Company Website (Optional)
                  </label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="https://yourcompany.com"
                      value={formData.companyWebsite}
                      onChange={(e) => setFormData({ ...formData, companyWebsite: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-black mb-1">
                    Display Name / Showing Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Priya Sharma (HR Lead)"
                      value={formData.displayName}
                      onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-black mb-1">
                    Contact Phone Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-black/10">
                <div>
                  <label className="block text-xs font-bold text-black mb-1">
                    Choose Your Login Email (User ID) *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      required
                      placeholder="hr@yourcompany.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-black mb-1">
                    Choose Your Account Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="Minimum 6 characters"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-black/15 bg-white text-black focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="glass-btn-primary w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-bold disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Submitting Registration...
                  </>
                ) : (
                  `Submit ${activePlan.name} Plan Request (₹${displayPrice.toLocaleString('en-IN')})`
                )}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}