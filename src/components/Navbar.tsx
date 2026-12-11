'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { PlusCircle, LogIn, LogOut, Download, Shield } from 'lucide-react';

export default function Navbar() {
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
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

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setLoggedIn(false);
    setRole(null);
    router.refresh();
  };

  return (
    <nav className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center">
      <Link href="/" className="text-xl font-bold text-blue-600 tracking-tight">
        Slash Hire
      </Link>

      <div className="flex items-center gap-3">
        <Link
          href="/download-agent"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3.5 py-2 rounded-lg transition"
        >
          <Download className="w-4 h-4" />
          Download C-Agent
        </Link>

        {(role === 'recruiter' || role === 'admin') && (
          <>
            {role === 'admin' && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-lg transition"
              >
                <Shield className="w-4 h-4" />
                Admin Portal
              </Link>
            )}
            <Link
              href="/employer/talent-pool"
              className="text-sm font-medium text-slate-700 hover:text-blue-600 px-3 py-2 rounded-lg transition"
            >
              Talent Pool
            </Link>
            <Link
              href="/employer/pipeline"
              className="text-sm font-medium text-slate-700 hover:text-blue-600 px-3 py-2 rounded-lg transition"
            >
              ATS Pipeline
            </Link>
            <Link
              href="/employer/jobs/new"
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
            >
              <PlusCircle className="w-4 h-4" />
              Post a Job
            </Link>
          </>
        )}

        {loggedIn ? (
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-red-600 px-3 py-2 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        ) : (
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
          >
            <LogIn className="w-4 h-4" /> Sign In
          </Link>
        )}
      </div>
    </nav>
  );
}