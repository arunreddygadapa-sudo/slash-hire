'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import { Check, CreditCard, ShieldCheck, Sparkles, Loader2 } from 'lucide-react';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: '₹0',
    period: '/month',
    description: 'For trying out Slash Hire on your first open role.',
    features: [
      'Up to 2 active job postings',
      'Basic ATS pipeline & resume storage',
      'Public Verified Skill Passports',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: '₹4,999',
    period: '/month',
    popular: true,
    description: 'Built for staffing agencies and fast-growing tech teams.',
    features: [
      'Unlimited active jobs & pipelines',
      'AI Video Screenings + Adaptive Follow-Ups',
      'Zero-Login Client-Ready Dossiers',
      'AI Reverse-Match Talent Pool',
      'C-Agent Live Integrity Telemetry',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: '₹14,999',
    period: '/month',
    description: 'High-volume hiring with priority support & custom branding.',
    features: [
      'Everything in Growth',
      'Unlimited AI screenings & C-Agent sessions',
      'Dedicated recruiter analytics & SLA',
      'Priority onboarding & custom email domain',
    ],
  },
];

export default function EmployerBillingPage() {
  const [email, setEmail] = useState('');
  const [activePlan, setActivePlan] = useState('starter');
  const [loading, setLoading] = useState(true);
  const [processingPlan, setProcessingPlan] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    async function loadSubscription() {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user?.email) {
        setEmail(user.email);
        const { data } = await supabase
          .from('employer_subscriptions')
          .select('plan_id')
          .eq('employer_email', user.email)
          .maybeSingle();

        if (data?.plan_id) setActivePlan(data.plan_id);
      }
      setLoading(false);
    }

    loadSubscription();
  }, []);

  const handleUpgrade = async (planId: string) => {
    if (!email) {
      setStatusMsg('Please sign in with your employer account first.');
      return;
    }

    setStatusMsg('');
    setProcessingPlan(planId);

    try {
      const res = await fetch('/api/billing/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, email }),
      });

      const order = await res.json();
      if (!res.ok) {
        setStatusMsg(order.error || 'Could not initiate checkout.');
        setProcessingPlan(null);
        return;
      }

      if (!window.Razorpay) {
        setStatusMsg('Razorpay Checkout is still loading. Please try again.');
        setProcessingPlan(null);
        return;
      }

      const rzp = new window.Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: 'Slash Hire',
        description: `${order.planName} Plan Subscription`,
        order_id: order.orderId,
        prefill: { email },
        theme: { color: '#0f766e' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch('/api/billing/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...response,
              planId,
              planName: order.planName,
              amountInr: order.amountInr,
              email,
            }),
          });

          if (verifyRes.ok) {
            setActivePlan(planId);
            setStatusMsg(`Upgraded to Slash Hire ${order.planName} successfully!`);
          } else {
            setStatusMsg('Payment received, but verification failed. Contact support.');
          }
          setProcessingPlan(null);
        },
        modal: {
          ondismiss: () => setProcessingPlan(null),
        },
      });

      rzp.open();
    } catch {
      setStatusMsg('Network error starting checkout.');
      setProcessingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto py-10 px-4 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
            <CreditCard className="w-3.5 h-3.5" />
            Employer Plans &amp; Billing
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Scale Your Hiring with Slash Hire
          </h1>
          <p className="text-sm text-slate-600">
            Instant UPI, Card, and NetBanking checkout powered by Razorpay.
          </p>
        </div>

        {statusMsg && (
          <div className="max-w-xl mx-auto text-center text-sm font-semibold text-teal-900 bg-teal-50 border border-teal-200 rounded-xl px-4 py-3">
            {statusMsg}
          </div>
        )}

        {loading ? (
          <div className="glass-card p-12 text-center text-sm text-slate-500">
            Loading your plan...
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {PLANS.map((plan) => {
              const isCurrent = activePlan === plan.id;

              return (
                <div
                  key={plan.id}
                  className={`glass-card p-6 flex flex-col justify-between space-y-6 ${
                    plan.popular ? 'border-2 border-teal-600 shadow-md' : ''
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-slate-900">{plan.name}</h2>
                      {plan.popular && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                          <Sparkles className="w-3 h-3" /> Most Popular
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-slate-900">
                        {plan.price}
                      </span>
                      <span className="text-xs text-slate-500">{plan.period}</span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {plan.description}
                    </p>

                    <ul className="space-y-2.5 pt-2 border-t border-slate-200/70">
                      {plan.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2 text-xs text-slate-700"
                        >
                          <Check className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {isCurrent ? (
                    <div className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 py-2.5 rounded-full">
                      <ShieldCheck className="w-4 h-4" /> Current Plan
                    </div>
                  ) : plan.id === 'starter' ? (
                    <div className="w-full text-center text-xs font-semibold text-slate-400 py-2.5">
                      Included Free
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={processingPlan !== null}
                      onClick={() => handleUpgrade(plan.id)}
                      className="glass-btn-primary w-full inline-flex items-center justify-center gap-2 text-white text-xs font-semibold py-2.5 rounded-full disabled:opacity-50"
                    >
                      {processingPlan === plan.id ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Opening Razorpay...
                        </>
                      ) : (
                        <>Upgrade to {plan.name}</>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}