'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  PlusCircle,
  LogIn,
  LogOut,
  Download,
  Shield,
  Sun,
  Moon,
  Search,
  X,
  Briefcase,
  Home,
} from 'lucide-react';

export default function Navbar() {
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState<string>('');
  const [userName, setUserName] = useState<string>('Candidate');
  const [darkMode, setDarkMode] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const savedTheme = localStorage.getItem('slash-hire-theme');
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
      setDarkMode(true);
    }

    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        setLoggedIn(true);
        setUserEmail(user.email || '');
        const fallbackName = (user.email || 'Candidate').split('@')[0];
        setUserName(user.user_metadata?.full_name || fallbackName);

        const { data: profile } = await supabase
          .from('profiles')
          .select('role, full_name')
          .eq('id', user.id)
          .single();

        if (profile?.role) setRole(profile.role);
        if (profile?.full_name) setUserName(profile.full_name);
      }
    }

    loadUser();
  }, []);

  const toggleTheme = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('slash-hire-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('slash-hire-theme', 'light');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      router.push(`/dashboard?q=${encodeURIComponent(q)}`);
    } else {
      router.push('/dashboard');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setLoggedIn(false);
    setRole(null);
    setDrawerOpen(false);
    router.push('/');
    router.refresh();
  };

  const isRecruiterOrAdmin = role === 'recruiter' || role === 'admin';

  return (
    <>
      <div className="sticky top-3 z-40 px-4">
        <nav className="glass-nav max-w-7xl mx-auto px-5 py-3 rounded-2xl flex justify-between items-center gap-4">
          {/* Brand */}
          <Link href={loggedIn && !isRecruiterOrAdmin ? '/dashboard' : '/'} className="flex items-center gap-2.5 shrink-0">
            <img
              src="/logo.png"
              alt="Slash Hire Logo"
              className="h-9 w-9 object-contain"
            />
            <span className="text-xl font-bold tracking-tight text-teal-800">
              Slash <span className="text-amber-600">Hire</span>
            </span>
          </Link>

          {/* Candidate Search Bar (Hidden for Recruiters/Admins) */}
          {!isRecruiterOrAdmin && (
            <form
              onSubmit={handleSearch}
              className="hidden md:flex items-center flex-1 max-w-md bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/15 rounded-full px-3.5 py-1.5 shadow-sm"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search jobs, skills, or locations..."
                className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none !border-0 !bg-transparent"
              />
              <button
                type="submit"
                className="p-1.5 rounded-full bg-teal-700 hover:bg-teal-800 text-white transition"
                title="Search jobs"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </form>
          )}

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              title={darkMode ? 'Switch to Light Glass' : 'Switch to Dark Glass'}
              className="p-2 rounded-full border border-slate-200/70 bg-white/60 dark:bg-slate-800/70 hover:bg-white transition text-slate-700"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-teal-800" />
              )}
            </button>

            <Link
              href="/download-agent"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-800 bg-amber-50/70 hover:bg-amber-100/80 border border-amber-200/80 backdrop-blur-md px-3.5 py-2 rounded-full transition"
            >
              <Download className="w-4 h-4" />
              <span className="hidden xl:inline">Download C-Agent</span>
            </Link>

            {isRecruiterOrAdmin && (
              <>
                {role === 'admin' && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-900 bg-white/70 hover:bg-white border border-white/80 px-3 py-2 rounded-full transition"
                  >
                    <Shield className="w-4 h-4" />
                    Admin
                  </Link>
                )}
                <Link
                  href="/employer/talent-pool"
                  className="text-sm font-medium text-slate-700 hover:text-teal-700 px-2.5 py-2 rounded-full hover:bg-white/60 transition"
                >
                  Talent Pool
                </Link>
                <Link
                  href="/employer/pipeline"
                  className="text-sm font-medium text-slate-700 hover:text-teal-700 px-2.5 py-2 rounded-full hover:bg-white/60 transition"
                >
                  ATS Pipeline
                </Link>
                <Link
                  href="/employer/analytics"
                  className="text-sm font-medium text-slate-700 hover:text-teal-700 px-2.5 py-2 rounded-full hover:bg-white/60 transition"
                >
                  Analytics
                </Link>
                <Link
                  href="/employer/billing"
                  className="text-sm font-medium text-slate-700 hover:text-teal-700 px-2.5 py-2 rounded-full hover:bg-white/60 transition"
                >
                  Billing
                </Link>
                <Link
                  href="/employer/jobs/new"
                  className="glass-btn-primary inline-flex items-center gap-1.5 text-white text-sm font-medium px-4 py-2 rounded-full"
                >
                  <PlusCircle className="w-4 h-4" />
                  Post a Job
                </Link>
              </>
            )}

            {loggedIn ? (
              isRecruiterOrAdmin ? (
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-red-600 px-2.5 py-2 rounded-full hover:bg-white/60 transition"
                >
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border border-teal-200/80 bg-white/70 hover:bg-white transition text-slate-800"
                  title="Open Profile Menu"
                >
                  <span className="w-7 h-7 rounded-full bg-teal-700 text-white text-xs font-bold flex items-center justify-center uppercase">
                    {userName.charAt(0)}
                  </span>
                  <span className="hidden sm:inline text-xs font-semibold max-w-[90px] truncate">
                    {userName}
                  </span>
                </button>
              )
            ) : (
              <Link
                href="/login"
                className="glass-btn-primary inline-flex items-center gap-1.5 text-white text-sm font-medium px-4 py-2 rounded-full"
              >
                <LogIn className="w-4 h-4" /> Sign In
              </Link>
            )}
          </div>
        </nav>
      </div>

      {/* Candidate Slide-Over Profile Drawer */}
      {drawerOpen && !isRecruiterOrAdmin && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-sm">
          <div className="w-full max-w-xs h-full bg-white/90 dark:bg-slate-900/95 backdrop-blur-2xl border-l border-white/60 dark:border-white/10 p-6 flex flex-col justify-between shadow-2xl">
            <div className="space-y-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full border-2 border-teal-600 bg-teal-50 text-teal-800 font-bold text-lg flex items-center justify-center uppercase">
                    {userName.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 capitalize">{userName}</p>
                    <p className="text-xs text-slate-600 truncate max-w-[170px]">{userEmail}</p>
                  </div>
                </div>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-200/70">
                <Link
                  href="/dashboard"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-800 hover:bg-teal-50/70 transition"
                >
                  <Home className="w-4 h-4 text-teal-700" />
                  My Home
                </Link>
                <Link
                  href="/"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-800 hover:bg-teal-50/70 transition"
                >
                  <Briefcase className="w-4 h-4 text-teal-700" />
                  Browse All Jobs
                </Link>
                <Link
                  href="/download-agent"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-800 hover:bg-amber-50/70 transition"
                >
                  <Download className="w-4 h-4 text-amber-600" />
                  Download C-Agent
                </Link>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-sm font-semibold transition"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      )}
    </>
  );
}