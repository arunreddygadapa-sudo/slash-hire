import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export interface ExternalJob {
  id: string;
  title: string;
  company: string;
  location: string;
  via: string;
  postedAt: string;
  scheduleType: string;
  description: string;
  applyUrl: string;
  applyOptions: { title: string; link: string }[];
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

const CANONICAL_INDIA_LOCATIONS: Record<string, string> = {
  hyderabad: 'Hyderabad,Telangana,India',
  bengaluru: 'Bengaluru,Karnataka,India',
  bangalore: 'Bengaluru,Karnataka,India',
  mumbai: 'Mumbai,Maharashtra,India',
  pune: 'Pune,Maharashtra,India',
  chennai: 'Chennai,Tamil Nadu,India',
  delhi: 'New Delhi,Delhi,India',
  'new delhi': 'New Delhi,Delhi,India',
  noida: 'Noida,Uttar Pradesh,India',
  gurugram: 'Gurugram,Haryana,India',
  gurgaon: 'Gurugram,Haryana,India',
  kolkata: 'Kolkata,West Bengal,India',
  ahmedabad: 'Ahmedabad,Gujarat,India',
  jaipur: 'Jaipur,Rajasthan,India',
  kochi: 'Kochi,Kerala,India',
  visakhapatnam: 'Visakhapatnam,Andhra Pradesh,India',
  vizag: 'Visakhapatnam,Andhra Pradesh,India',
  vijayawada: 'Vijayawada,Andhra Pradesh,India',
};

function resolveSerpLocation(rawLoc: string): string {
  const cleaned = rawLoc.trim().toLowerCase();
  if (!cleaned || cleaned === 'remote' || cleaned === 'india') return 'India';
  return CANONICAL_INDIA_LOCATIONS[cleaned] || 'India';
}

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim();
  const loc = (searchParams.get('loc') || 'India').trim();

  if (!q) {
    return NextResponse.json({ jobs: [], cached: false });
  }

  const cacheKey = `${q.toLowerCase()}__${loc.toLowerCase()}`;
  const supabase = getSupabaseAdmin();

  // 1. Check 6-hour Supabase cache first
  if (supabase) {
    const { data: cached } = await supabase
      .from('external_jobs_cache')
      .select('results, updated_at')
      .eq('cache_key', cacheKey)
      .maybeSingle();

    if (cached && Date.now() - new Date(cached.updated_at).getTime() < CACHE_TTL_MS) {
      return NextResponse.json({ jobs: cached.results, cached: true });
    }
  }

  // 2. Call SERPHouse Google Jobs API
  const apiKey = process.env.SERPHOUSE_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'SERPHOUSE_API_KEY is not configured.' },
      { status: 500 }
    );
  }

  try {
    const serpRes = await fetch('https://api.serphouse.com/google-jobs-api', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        data: {
          q: `${q} jobs in ${loc}`,
          domain: 'google.co.in',
          lang: 'en',
          device: 'desktop',
          loc: resolveSerpLocation(loc),
        },
      }),
    });

    if (!serpRes.ok) {
      const errText = await serpRes.text();
      console.error('SERPHouse error:', serpRes.status, errText);
      return NextResponse.json(
        { error: 'Unable to fetch external jobs right now.' },
        { status: 502 }
      );
    }

    const raw = await serpRes.json();

    // Extract jobs array from SERPHouse response
    const rawList: any[] =
      raw?.results?.results?.jobs ||
      raw?.results?.results?.jobs_results ||
      raw?.results?.jobs ||
      raw?.results?.jobs_results ||
      raw?.jobs ||
      [];

    const jobs: ExternalJob[] = rawList.map((item: any, idx: number) => {
      const applyOptions: { title: string; link: string }[] = Array.isArray(item.apply_options)
        ? item.apply_options
            .filter((opt: any) => opt?.link)
            .map((opt: any) => ({
              title: opt.title || 'Apply',
              link: opt.link,
            }))
        : [];

      const extensions: string[] = Array.isArray(item.extensions) ? item.extensions : [];
      const postedFromExt = extensions.find((e) =>
        /(ago|today|yesterday|hour|day|week|month)/i.test(e)
      );
      const scheduleFromExt = extensions.find((e) =>
        /(full-time|part-time|contract|intern|freelance)/i.test(e)
      );

      const primaryUrl =
        applyOptions[0]?.link ||
        item.share_link ||
        item.link ||
        `https://www.google.com/search?q=${encodeURIComponent(`${item.title || q} ${item.company_name || ''} apply`)}`;

      const viaClean = (item.via || applyOptions[0]?.title || 'External Portal')
        .replace(/^via\s+/i, '')
        .replace(/^Apply\s+(directly\s+)?on\s+/i, '')
        .trim();

      return {
        id: item.job_id || `ext-${item.position || idx}-${Date.now()}`,
        title: item.title || q,
        company: item.company_name || item.company || 'Hiring Company',
        location: item.location || loc,
        via: viaClean,
        postedAt:
          item.detected_extensions?.posted_at ||
          item.posted_at ||
          postedFromExt ||
          'Recently posted',
        scheduleType:
          item.detected_extensions?.schedule_type ||
          item.schedule_type ||
          scheduleFromExt ||
          'Full-time',
        description: (item.description || '').replace(/\s+/g, ' ').trim().slice(0, 240),
        applyUrl: primaryUrl,
        applyOptions,
      };
    });

    // 3. Save to Supabase cache
    if (supabase && jobs.length > 0) {
      await supabase.from('external_jobs_cache').upsert({
        cache_key: cacheKey,
        query: q,
        location: loc,
        results: jobs,
        updated_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({ jobs, cached: false });
  } catch (err) {
    console.error('External jobs fetch failed:', err);
    return NextResponse.json(
      { error: 'Network error fetching external jobs.' },
      { status: 500 }
    );
  }
}