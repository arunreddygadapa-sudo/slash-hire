'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  PlusCircle,
  LogOut,
  Download,
  Sun,
  Moon,
  X,
  Home,
  User,
  Info,
  Menu,
  CreditCard,
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState<string>('');
  const [userName, setUserName] = useState<string>('Candidate');
  const [darkMode, setDarkMode] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const handleLogout = async () => {
    const wasRecruiter = role === 'recruiter' || role === 'admin';
    await supabase.auth.signOut();
    setLoggedIn(false);
    setRole(null);
    setDrawerOpen(false);
    setMobileMenuOpen(false);
    router.push(wasRecruiter ? '/recruiter' : '/');
    router.refresh();
  };

  const isRecruiterOrAdmin = role === 'recruiter' || role === 'admin';

  const candidateLinks = [
    { href: '/', label: 'Home' },
    { href: '/about', label: 'Why Slash Hire' },
    { href: '/download-agent', label: 'C-Agent' },
    { href: '/profile', label: 'My Profile' },
    { href: '/employer/billing', label: 'Billing' },
  ];

  const recruiterLinks = [
    { href: '/recruiter', label: 'Overview' },
    { href: '/employer/talent-pool', label: 'Talent Pool' },
    { href: '/employer/pipeline', label: 'ATS Pipeline' },
    { href: '/employer/analytics', label: 'Analytics' },
    { href: '/employer/billing', label: 'Billing' },
  ];

  const activeNavLinks = isRecruiterOrAdmin ? recruiterLinks : candidateLinks;

  return (
    <>
      <header className="sticky top-0 z-40 glass-nav">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex justify-between items-center gap-4">
          {/* Top Left: Bigger Logo + Original Size "Slash Hire" */}
          <div className="flex items-center gap-7 h-full">
            <Link
              href={isRecruiterOrAdmin ? '/recruiter' : '/'}
              className="flex items-center gap-2.5 shrink-0"
            >
              <img
                src="/logo.png"
                alt="Slash Hire Logo"
                className="h-14 w-auto object-contain"
              />
              <span className="text-xl font-black tracking-tight whitespace-nowrap text-teal-800 dark:text-teal-400">
                Slash <span className="text-amber-600 dark:text-amber-400">Hire</span>
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-6 h-full">
              {activeNavLinks.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`h-full inline-flex items-center text-sm transition border-b-2 ${
                      isActive
                        ? 'border-black dark:border-white font-bold text-black'
                        : 'border-transparent text-neutral-600 hover:text-black hover:border-neutral-300'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right: Theme Toggle | Sign in / Profile | IN En | Employers / Post Job */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              title={darkMode ? 'Switch to Light Glass' : 'Switch to Dark Glass'}
              className="p-2 rounded-full border border-black/10 dark:border-white/15 bg-white/75 dark:bg-neutral-900/70 hover:bg-white dark:hover:bg-neutral-800 transition text-black"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-white" />
              ) : (
                <Moon className="w-4 h-4 text-black" />
              )}
            </button>

            <div className="hidden md:flex items-center gap-4 text-sm">
              {isRecruiterOrAdmin && (
                <Link
                  href="/recruiter/post-job"
                  className="glass-btn-primary inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-full"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Post a Job
                </Link>
              )}

              {loggedIn ? (
                isRecruiterOrAdmin ? (
                  <button
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-black transition"
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-black/15 dark:border-white/20 bg-white/80 dark:bg-neutral-900/70 hover:bg-white transition text-black"
                    title="Open Profile Menu"
                  >
                    <span className="w-7 h-7 rounded-full bg-black text-white dark:bg-white dark:text-black text-xs font-bold flex items-center justify-center uppercase">
                      {userName.charAt(0)}
                    </span>
                    <span className="text-xs font-semibold max-w-[100px] truncate">
                      {userName}
                    </span>
                  </button>
                )
              ) : (
                <Link
                  href="/login"
                  className="font-bold text-black hover:opacity-70 transition"
                >
                  Sign in
                </Link>
              )}

              {!isRecruiterOrAdmin && (
                <>
                  <span className="h-4 w-px bg-neutral-300 dark:bg-neutral-700" />
                  <span className="text-xs font-medium text-neutral-500">IN En</span>
                  <span className="h-4 w-px bg-neutral-300 dark:bg-neutral-700" />
                  <Link
                    href="/recruiter"
                    className="font-semibold text-neutral-800 hover:text-black transition"
                  >
                    Employers / Post Job
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-black hover:bg-black/5"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </nav>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden px-4 pb-4 pt-2 border-t border-black/10 dark:border-white/10 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-2xl space-y-1 text-sm">
            {activeNavLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2.5 px-2 rounded-lg font-medium text-neutral-800 hover:bg-black/5"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 mt-2 border-t border-black/10 dark:border-white/10 flex flex-col gap-2">
              {loggedIn ? (
                <button
                  onClick={handleLogout}
                  className="text-left py-2 px-2 font-semibold text-black"
                >
                  Logout ({userName})
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 px-2 font-bold text-black"
                >
                  Sign in
                </Link>
              )}
              {!isRecruiterOrAdmin && (
                <Link
                  href="/recruiter"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 px-2 font-medium text-neutral-700"
                >
                  Employers / Post Job
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Candidate Slide-Over Profile Drawer */}
      {drawerOpen && !isRecruiterOrAdmin && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-xs h-full bg-white/95 dark:bg-neutral-950/95 backdrop-blur-2xl border-l border-black/10 dark:border-white/15 p-6 flex flex-col justify-between shadow-2xl">
            <div className="space-y-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full border-2 border-black dark:border-white bg-neutral-100 dark:bg-neutral-900 text-black font-bold text-lg flex items-center justify-center uppercase">
                    {userName.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-black capitalize">{userName}</p>
                    <p className="text-xs text-neutral-600 truncate max-w-[170px]">{userEmail}</p>
                  </div>
                </div>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="p-1.5 rounded-full hover:bg-black/5 text-neutral-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-black/10 dark:border-white/10">
                <Link
                  href="/"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-neutral-800 hover:bg-black/5 transition"
                >
                  <Home className="w-4 h-4 text-black" />
                  Jobs &amp; Home
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-neutral-800 hover:bg-black/5 transition"
                >
                  <User className="w-4 h-4 text-black" />
                  My Profile
                </Link>
                <Link
                  href="/employer/billing"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-neutral-800 hover:bg-black/5 transition"
                >
                  <CreditCard className="w-4 h-4 text-black" />
                  Billing
                </Link>
                <Link
                  href="/about"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-neutral-800 hover:bg-black/5 transition"
                >
                  <Info className="w-4 h-4 text-black" />
                  Why Slash Hire
                </Link>
                <Link
                  href="/download-agent"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-neutral-800 hover:bg-black/5 transition"
                >
                  <Download className="w-4 h-4 text-black" />
                  Download C-Agent
                </Link>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-black/20 dark:border-white/20 text-black hover:bg-black/5 text-sm font-semibold transition"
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