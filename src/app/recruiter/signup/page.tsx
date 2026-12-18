'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import {
  Building2,
  User,
  Mail,
  Phone,
  Globe,
  Lock,
  Upload,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  FileText,
} from 'lucide-react';

const BLOCKED_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'yahoo.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'aol.com',
  'protonmail.com',
  'proton.me',
  'rediffmail.com',
  'ymail.com',
  'mail.com',
]);

function isCompanyEmail(email: string) {
  const parts = email.trim().toLowerCase().split('@');
  if (parts.length !== 2 || !parts[1].includes('.')) return false;
  return !BLOCKED_EMAIL_DOMAINS.has(parts[1]);
}

export default function RecruiterSignupPage() {
  const [displayName, setDisplayName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [planTier, setPlanTier] = useState<'starter' | 'growth' | 'agency'>('starter');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [companyDetails, setCompanyDetails] = useState('');

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!isCompanyEmail(cleanEmail)) {
      setErrorMsg(
        'Please use your official company domain email (e.g. hr@yourcompany.com). Personal emails like Gmail or Yahoo are not allowed.'
      );
      return;
    }

    if (!logoFile) {
      setErrorMsg('Please upload your company logo.');
      return;
    }

    setSubmitting(true);

    try {
      // 1. Create Supabase Auth account (triggers email verification)
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/recruiter`,
          data: {
            full_name: displayName.trim(),
            role: 'recruiter',
          },
        },
      });

      if (authError || !authData.user) {
        setErrorMsg(authError?.message || 'Could not create recruiter account.');
        setSubmitting(false);
        return;
      }

      const userId = authData.user.id;

      // 2. Upload company logo to Supabase Storage
      let companyLogoUrl: string | null = null;
      const ext = logoFile.name.split('.').pop() || 'png';
      const filePath = `recruiters/${userId}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('company-logos')
        .upload(filePath, logoFile, { upsert: true });

      if (!uploadError) {
        const { data: urlData } = supabase.storage
          .from('company-logos')
          .getPublicUrl(filePath);
        companyLogoUrl = urlData.publicUrl;
      }

      // 3. Save full recruiter & company details to profiles as pending admin approval
      const jobLimit = planTier === 'agency' ? 9999 : planTier === 'growth' ? 15 : 5;

      const { error: profileError } = await supabase.from('profiles').upsert(
        {
          id: userId,
          email: cleanEmail,
          full_name: displayName.trim(),
          role: 'recruiter',
          phone: phone.trim(),
          company_name: companyName.trim(),
          company_logo_url: companyLogoUrl,
          company_website: companyWebsite.trim() || null,
          company_details: companyDetails.trim(),
          plan_tier: planTier,
          billing_cycle: billingCycle,
          plan_status: 'pending',
          job_limit: jobLimit,
        },
        { onConflict: 'id' }
      );

      if (profileError) {
        setErrorMsg(`Account created, but saving company details failed: ${profileError.message}`);
        setSubmitting(false);
        return;
      }

      setSubmitted(true);
    } catch {
      setErrorMsg('Network error while submitting registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-10">
        {submitted ? (
          <div className="glass-card p-8 text-center space-y-4 max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-black text-slate-900">
              Registration Submitted for Admin Review
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              1. Please check <strong>{email}</strong> and click the verification link to confirm your company email.
              <br />
              2. Your company profile and <strong>{planTier.toUpperCase()}</strong> plan request have been sent to the Slash Hire Admin team. You will be able to access your recruiter dashboard once approved.
            </p>
            <div className="pt-2">
              <Link
                href="/recruiter"
                className="glass-btn-primary inline-flex items-center justify-center px-6 py-2.5 rounded-full text-xs font-bold text-white"
              >
                Go to Recruiter Login
              </Link>
            </div>
          </div>
        ) : (
          <div className="glass-card p-6 sm:p-8 space-y-6">
            <div className="border-b border-black/10 pb-4">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-800">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                Verified Employer Onboarding
              </div>
              <h1 className="text-2xl font-black text-slate-900 mt-1">
                Recruiter &amp; Company Registration
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                Register with your official company domain email. All applications are reviewed by our admin team before activation.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSignup} className="space-y-5">
              {/* Display Name + Company Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Display Name (Full Name) *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Arun Reddy"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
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
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* Company Domain Email + Callback Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Official Company Email (@domain.com) *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      required
                      placeholder="hr@yourcompany.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Contact Number (For Callback) *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* Company Website + Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Company Website
                  </label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="url"
                      placeholder="https://yourcompany.com"
                      value={companyWebsite}
                      onChange={(e) => setCompanyWebsite(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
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
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* Plan Level + Billing Cycle + Logo Upload */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Company Plan Level *
                  </label>
                  <select
                    value={planTier}
                    onChange={(e) =>
                      setPlanTier(e.target.value as 'starter' | 'growth' | 'agency')
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-900"
                  >
                    <option value="starter">Starter (₹1,299/mo)</option>
                    <option value="growth">Growth (₹2,499/mo)</option>
                    <option value="agency">Agency (₹4,299/mo)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Billing Validity *
                  </label>
                  <select
                    value={billingCycle}
                    onChange={(e) =>
                      setBillingCycle(e.target.value as 'monthly' | 'annual')
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-900"
                  >
                    <option value="monthly">Monthly (30 Days)</option>
                    <option value="annual">Annual (365 Days)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Company Logo *
                  </label>
                  <div className="flex items-center gap-2.5">
                    {logoPreview && (
                      <img
                        src={logoPreview}
                        alt="Logo preview"
                        className="w-9 h-9 rounded-lg object-contain border border-slate-200 bg-white p-1"
                      />
                    )}
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:bg-slate-50">
                      <Upload className="w-3.5 h-3.5" />
                      {logoFile ? 'Change' : 'Upload Logo'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Company Details */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  About Company &amp; Hiring Details *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Describe your company, industry, team size, and the roles you plan to hire for..."
                  value={companyDetails}
                  onChange={(e) => setCompanyDetails(e.target.value)}
                  className="w-full p-3 text-sm rounded-xl border border-slate-300 bg-white text-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="glass-btn-primary w-full py-3 rounded-full text-sm font-bold text-white inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Submitting for Admin Approval...
                  </>
                ) : (
                  'Submit Registration for Approval'
                )}
              </button>

              <p className="text-center text-xs text-slate-500">
                Already approved?{' '}
                <Link href="/recruiter" className="font-bold text-teal-800 hover:underline">
                  Sign in to Recruiter Portal
                </Link>
              </p>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}