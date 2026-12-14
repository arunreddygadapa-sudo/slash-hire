'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  Building2,
  Mail,
  Phone,
  User,
  Globe,
  Briefcase,
  CheckCircle2,
  Loader2,
  Lock,
  PhoneCall,
} from 'lucide-react';

export default function RecruiterSignupPage() {
  const [fullName, setFullName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [companySize, setCompanySize] = useState('11-50');
  const [designation, setDesignation] = useState('');
  const [hiringNeeds, setHiringNeeds] = useState('');

  // Email OTP
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [emailMsg, setEmailMsg] = useState('');

  // Mobile OTP
  const [smsOtpSent, setSmsOtpSent] = useState(false);
  const [smsOtp, setSmsOtp] = useState('');
  const [smsVerified, setSmsVerified] = useState(false);
  const [smsMsg, setSmsMsg] = useState('');

  const [otpLoading, setOtpLoading] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const sendOtp = async (channel: 'email' | 'sms') => {
    const target = channel === 'email' ? workEmail.trim() : mobile.trim();
    if (!target) {
      setErrorMsg(`Enter your ${channel === 'email' ? 'work email' : 'mobile number'} first.`);
      return;
    }

    setErrorMsg('');
    setOtpLoading(channel);
    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, channel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not send OTP.');
      } else if (channel === 'email') {
        setEmailOtpSent(true);
        setEmailMsg(data.message || 'OTP sent to your work email.');
      } else {
        setSmsOtpSent(true);
        setSmsMsg(data.message || 'OTP sent to your mobile.');
      }
    } catch {
      setErrorMsg('Network error sending OTP.');
    } finally {
      setOtpLoading(null);
    }
  };

  const verifyOtp = async (channel: 'email' | 'sms') => {
    const target = channel === 'email' ? workEmail.trim() : mobile.trim();
    const code = channel === 'email' ? emailOtp.trim() : smsOtp.trim();

    setErrorMsg('');
    setOtpLoading(`verify-${channel}`);
    try {
      const res = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, channel, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Invalid OTP.');
      } else if (channel === 'email') {
        setEmailVerified(true);
        setEmailMsg('Work email verified!');
      } else {
        setSmsVerified(true);
        setSmsMsg('Mobile number verified!');
      }
    } catch {
      setErrorMsg('Network error verifying OTP.');
    } finally {
      setOtpLoading(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!emailVerified || !smsVerified) {
      setErrorMsg('Please verify both your work email and mobile number with OTP first.');
      return;
    }

    setSubmitting(true);
    try {
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: workEmail.trim(),
        password,
        options: { data: { full_name: fullName.trim() } },
      });

      if (signUpError) throw signUpError;

      const userId = authData.user?.id || null;

      if (userId) {
        await supabase.from('profiles').upsert([
          {
            id: userId,
            full_name: fullName.trim(),
            email: workEmail.trim(),
            role: 'recruiter_pending',
          },
        ]);
      }

      const { error: reqErr } = await supabase.from('recruiter_requests').upsert(
        {
          user_id: userId,
          full_name: fullName.trim(),
          work_email: workEmail.trim(),
          email_verified: true,
          mobile: mobile.trim(),
          mobile_verified: true,
          company_name: companyName.trim(),
          company_website: companyWebsite.trim() || null,
          company_size: companySize,
          designation: designation.trim(),
          hiring_needs: hiringNeeds.trim(),
          status: 'pending',
        },
        { onConflict: 'work_email' }
      );

      if (reqErr) throw reqErr;

      setSubmitted(true);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-2xl w-full mx-auto py-10 px-4">
        {submitted ? (
          <div className="glass-card p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
              <PhoneCall className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Callback Request Received!
            </h1>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Your work email and mobile number are verified. Our Slash Hire onboarding team will call you shortly to activate your Recruiter Portal for <strong>{companyName}</strong>.
            </p>
            <Link
              href="/recruiter"
              className="glass-btn-primary inline-flex items-center justify-center text-white text-sm font-semibold px-6 py-2.5 rounded-full"
            >
              Back to Recruiter Portal
            </Link>
          </div>
        ) : (
          <div className="glass-card p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Recruiter Onboarding &amp; Callback Request
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Verify your work email and mobile number, share your company details, and request an onboarding callback.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="Your Name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Designation *
                  </label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="TA Lead / HR Manager"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* Work Email + OTP */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Professional Work Email (OTP Required) *
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      required
                      disabled={emailVerified}
                      placeholder="you@company.com"
                      value={workEmail}
                      onChange={(e) => setWorkEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900 disabled:bg-slate-100"
                    />
                  </div>
                  {!emailVerified ? (
                    <button
                      type="button"
                      onClick={() => sendOtp('email')}
                      disabled={otpLoading === 'email'}
                      className="px-3.5 py-2 text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white rounded-xl shrink-0"
                    >
                      {otpLoading === 'email' ? '...' : emailOtpSent ? 'Resend' : 'Send OTP'}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl shrink-0">
                      <CheckCircle2 className="w-4 h-4" /> Verified
                    </span>
                  )}
                </div>
                {emailOtpSent && !emailVerified && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="Enter 6-digit email OTP"
                      value={emailOtp}
                      onChange={(e) => setEmailOtp(e.target.value)}
                      className="flex-1 px-3 py-2 text-sm border border-teal-300 rounded-xl bg-white text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => verifyOtp('email')}
                      className="px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl"
                    >
                      Verify
                    </button>
                  </div>
                )}
                {emailMsg && <p className="text-[11px] font-medium text-teal-800">{emailMsg}</p>}
              </div>

              {/* Mobile Number + OTP */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Mobile Number (OTP Required) *
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      required
                      disabled={smsVerified}
                      placeholder="+91 9876543210"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900 disabled:bg-slate-100"
                    />
                  </div>
                  {!smsVerified ? (
                    <button
                      type="button"
                      onClick={() => sendOtp('sms')}
                      disabled={otpLoading === 'sms'}
                      className="px-3.5 py-2 text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white rounded-xl shrink-0"
                    >
                      {otpLoading === 'sms' ? '...' : smsOtpSent ? 'Resend' : 'Send OTP'}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl shrink-0">
                      <CheckCircle2 className="w-4 h-4" /> Verified
                    </span>
                  )}
                </div>
                {smsOtpSent && !smsVerified && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="Enter 6-digit mobile OTP"
                      value={smsOtp}
                      onChange={(e) => setSmsOtp(e.target.value)}
                      className="flex-1 px-3 py-2 text-sm border border-teal-300 rounded-xl bg-white text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => verifyOtp('sms')}
                      className="px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl"
                    >
                      Verify
                    </button>
                  </div>
                )}
                {smsMsg && <p className="text-[11px] font-medium text-teal-800">{smsMsg}</p>}
              </div>

              {/* Company Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200/70">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company Name *
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="Acme Tech Pvt Ltd"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company Website
                  </label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="https://company.com"
                      value={companyWebsite}
                      onChange={(e) => setCompanyWebsite(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company Size
                  </label>
                  <select
                    value={companySize}
                    onChange={(e) => setCompanySize(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                  >
                    <option value="1-10">1–10 employees</option>
                    <option value="11-50">11–50 employees</option>
                    <option value="51-200">51–200 employees</option>
                    <option value="201-1000">201–1,000 employees</option>
                    <option value="1000+">1,000+ employees</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Create Account Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hiring Needs / Monthly Volume
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Hiring 5 React/Node developers this month..."
                  value={hiringNeeds}
                  onChange={(e) => setHiringNeeds(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="glass-btn-primary w-full inline-flex items-center justify-center gap-2 text-white text-sm font-semibold py-2.5 rounded-full disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Submitting Request...' : 'Request Onboarding Callback'}
              </button>
            </form>

            <p className="text-center text-xs text-slate-500">
              Already approved?{' '}
              <Link href="/recruiter" className="text-teal-700 font-semibold hover:underline">
                Sign In to Recruiter Portal
              </Link>
            </p>
          </div>
        )}
      </main>
    </div>
  );
}