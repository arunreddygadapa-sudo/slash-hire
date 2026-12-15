'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  Lock,
  Mail,
  User,
  Phone,
  MapPin,
  Calendar,
  Upload,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);

  // Core Auth
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Extended Candidate Signup Fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  // Email OTP State (Real Email via Resend)
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [otpMessage, setOtpMessage] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSendOtp = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Enter a valid email address first.');
      return;
    }
    setErrorMsg('');
    setOtpMessage('');
    setOtpLoading(true);
    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: cleanEmail, channel: 'email' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not send OTP.');
      } else {
        setOtpSent(true);
        setOtpMessage(data.message || '6-digit OTP sent to your email.');
      }
    } catch {
      setErrorMsg('Network error sending OTP.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg('');
    setOtpLoading(true);
    try {
      const res = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: email.trim(),
          channel: 'email',
          code: otpCode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Invalid OTP.');
      } else {
        setEmailVerified(true);
        setOtpMessage('Email verified successfully!');
      }
    } catch {
      setErrorMsg('Network error verifying OTP.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (isSignUp && !emailVerified) {
      setErrorMsg('Please verify your email address with OTP before creating your account.');
      return;
    }

    setLoading(true);

    try {
      if (isSignUp) {
        const { data: authData, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() } },
        });
        if (signUpError) throw signUpError;

        if (authData.user) {
          let resumeUrl: string | null = null;
          if (resumeFile) {
            const filePath = `${authData.user.id}/${Date.now()}-${resumeFile.name}`;
            const { error: uploadErr } = await supabase.storage
              .from('resumes')
              .upload(filePath, resumeFile, { upsert: true });

            if (!uploadErr) {
              const { data: pub } = supabase.storage.from('resumes').getPublicUrl(filePath);
              resumeUrl = pub.publicUrl;
            }
          }

          await supabase.from('profiles').upsert([
            {
              id: authData.user.id,
              full_name: fullName.trim(),
              email: email.trim(),
              role: 'candidate',
            },
          ]);

          await supabase.from('candidate_profiles').upsert(
            {
              email: email.trim(),
              full_name: fullName.trim(),
              phone: phone.trim(),
              phone_verified: true,
              current_location: currentLocation.trim(),
              dob: dob || null,
              gender: gender || null,
              resume_url: resumeUrl,
              profile_completion: resumeUrl ? 55 : 40,
            },
            { onConflict: 'email' }
          );

          router.push('/profile');
        }
      } else {
        const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;

        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', authData.user.id)
          .single();

        if (profile?.role === 'admin') {
          router.push('/admin');
        } else if (profile?.role === 'recruiter') {
          router.push('/recruiter');
        } else {
          router.push('/');
        }
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex items-center justify-center p-4 py-10">
      <div className="max-w-lg w-full glass-card p-8">
        <div className="text-center mb-6">
          <Link href="/" className="text-2xl font-black text-black tracking-tight">
            Slash <span className="font-light text-neutral-600">Hire</span>
          </Link>
          <p className="text-sm text-neutral-600 mt-1">
            {isSignUp
              ? 'Create your verified Candidate account'
              : 'Sign in to your Candidate account'}
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-neutral-900 text-white text-xs rounded-xl">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          {isSignUp && (
            <>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Arun Kumar"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-black/15 rounded-xl bg-white/80 focus:ring-2 focus:ring-black outline-none text-black"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Mobile Number *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    required
                    placeholder="+91 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-black/15 rounded-xl bg-white/80 focus:ring-2 focus:ring-black outline-none text-black"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Current Location *
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="Hyderabad, India"
                      value={currentLocation}
                      onChange={(e) => setCurrentLocation(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-black/15 rounded-xl bg-white/80 focus:ring-2 focus:ring-black outline-none text-black"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Date of Birth *
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
                    <input
                      type="date"
                      required
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-black/15 rounded-xl bg-white/80 focus:ring-2 focus:ring-black outline-none text-black"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Gender *
                  </label>
                  <select
                    required
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-black/15 rounded-xl bg-white/80 focus:ring-2 focus:ring-black outline-none text-black"
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Non-binary">Non-binary</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Upload Resume (Optional)
                  </label>
                  <label className="flex items-center gap-2 px-3 py-2 text-xs border border-dashed border-black/25 rounded-xl cursor-pointer hover:bg-white text-neutral-700 truncate bg-white/60">
                    <Upload className="w-4 h-4 text-black shrink-0" />
                    <span className="truncate">
                      {resumeFile ? resumeFile.name : 'PDF / DOCX'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              </div>
            </>
          )}

          {/* Email + OTP Verification (on Sign Up) */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-neutral-700">
              Email Address {isSignUp ? '(OTP Verification Required)' : ''} *
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  disabled={isSignUp && emailVerified}
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-black/15 rounded-xl bg-white/80 focus:ring-2 focus:ring-black outline-none text-black disabled:opacity-60"
                />
              </div>

              {isSignUp &&
                (!emailVerified ? (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpLoading}
                    className="glass-btn-primary px-3.5 py-2 text-xs font-semibold rounded-xl shrink-0 disabled:opacity-50"
                  >
                    {otpLoading ? '...' : otpSent ? 'Resend OTP' : 'Send OTP'}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-black bg-white border border-black/20 rounded-xl shrink-0">
                    <CheckCircle2 className="w-4 h-4" /> Verified
                  </span>
                ))}
            </div>

            {isSignUp && otpSent && !emailVerified && (
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Enter 6-digit OTP"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm border border-black/30 rounded-xl bg-white focus:ring-2 focus:ring-black outline-none text-black"
                />
                <button
                  type="button"
                  onClick={handleVerifyOtp}
                  disabled={otpLoading}
                  className="glass-btn-primary px-4 py-2 text-xs font-semibold rounded-xl"
                >
                  Verify OTP
                </button>
              </div>
            )}

            {isSignUp && otpMessage && (
              <div className="p-2.5 rounded-xl bg-white/90 border border-black/15 text-xs font-semibold text-black">
                {otpMessage}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-black/15 rounded-xl bg-white/80 focus:ring-2 focus:ring-black outline-none text-black"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="glass-btn-primary w-full text-sm font-semibold py-2.5 rounded-xl disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Please wait...' : isSignUp ? 'Create Candidate Account' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-neutral-600 space-y-2">
          <div>
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setErrorMsg('');
                setOtpMessage('');
              }}
              className="text-black font-bold hover:underline"
            >
              {isSignUp ? 'Sign In' : 'Sign Up'}
            </button>
          </div>
          <div className="pt-2 border-t border-black/10">
            Hiring for a team?{' '}
            <Link href="/recruiter" className="text-black font-bold hover:underline">
              Recruiter Portal →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}