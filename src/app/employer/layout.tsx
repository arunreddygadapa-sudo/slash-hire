'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function EmployerLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    async function checkRecruiter() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace('/login');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profile?.role !== 'recruiter' && profile?.role !== 'admin') {
        router.replace('/');
        return;
      }

      setAuthorized(true);
    }

    checkRecruiter();
  }, [router]);

  if (!authorized) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center text-sm text-slate-500">
        Verifying recruiter access...
      </div>
    );
  }

  return <>{children}</>;
}