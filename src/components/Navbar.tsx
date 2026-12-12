'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { PlusCircle, LogIn, LogOut, Download, Shield, Sun, Moon } from 'lucide-react';

export default function Navbar() {
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    // Load saved theme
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
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();
        setRole(profile?.role || null);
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
    await supabase.auth.signOut();
    setLoggedIn(false);
    setRole(null);
    router.refresh();
  };

  return (
    <div className="sticky top-3 z-40 px-4">
      <nav className="glass-nav max-w-7xl mx-auto px-5 py-3 rounded-2xl flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2.5">
          <img
            src="/logo.png"
            alt="Slash Hire Logo"
            className="h-9 w-9 object-contain"
          />
          <span className="text-xl font-bold tracking-tight text-teal-800">
            Slash <span className="text-amber-600">Hire</span>
          </span>
        </Link>

        <div className="flex items-center gap-2.5">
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
            Download C-Agent
          </Link>

          {(role === 'recruiter' || role === 'admin') && (
            <>
              {role === 'admin' && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-900 bg-white/70 hover:bg-white border border-white/80 px-3.5 py-2 rounded-full transition"
                >
                  <Shield className="w-4 h-4" />
                  Admin Portal
                </Link>
              )}
              <Link
                href="/employer/talent-pool"
                className="text-sm font-medium text-slate-700 hover:text-teal-700 px-3 py-2 rounded-full hover:bg-white/60 transition"
              >
                Talent Pool
              </Link>
              <Link
                href="/employer/pipeline"
                className="text-sm font-medium text-slate-700 hover:text-teal-700 px-3 py-2 rounded-full hover:bg-white/60 transition"
              >
                ATS Pipeline
              </Link>
              <Link
                href="/employer/jobs/new"
                className="glass-btn-primary inline-flex items-center gap-2 text-white text-sm font-medium px-4 py-2 rounded-full"
              >
                <PlusCircle className="w-4 h-4" />
                Post a Job
              </Link>
            </>
          )}

          {loggedIn && role !== 'recruiter' && role !== 'admin' && (
            <Link
              href="/dashboard"
              className="text-sm font-medium text-slate-700 hover:text-teal-700 px-3 py-2 rounded-full hover:bg-white/60 transition"
            >
              My Applications
            </Link>
          )}

          {loggedIn ? (
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-red-600 px-3 py-2 rounded-full hover:bg-white/60 transition"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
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
  );
}