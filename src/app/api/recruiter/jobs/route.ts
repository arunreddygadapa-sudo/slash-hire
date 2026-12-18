import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();
    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData.user) {
      return NextResponse.json({ error: 'Invalid session. Please sign in again.' }, { status: 401 });
    }

    const userId = userData.user.id;

    // 1. Fetch recruiter profile & plan details
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, role, company_name, plan_tier, plan_status, plan_expires_at, job_limit')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      return NextResponse.json({ error: 'Recruiter profile not found.' }, { status: 404 });
    }

    if (profile.role !== 'recruiter' && profile.role !== 'admin') {
      return NextResponse.json({ error: 'Only recruiters can post jobs.' }, { status: 403 });
    }

    // 2. Enforce plan status & auto-expiry (skip for admin)
    if (profile.role !== 'admin') {
      const now = new Date();
      const expiresAt = profile.plan_expires_at ? new Date(profile.plan_expires_at) : null;

      if (profile.plan_status === 'active' && expiresAt && expiresAt.getTime() <= now.getTime()) {
        // Automatically flip expired plan to inactive
        await supabase
          .from('profiles')
          .update({ plan_status: 'inactive' })
          .eq('id', userId);

        return NextResponse.json(
          { error: 'Your plan has expired and is now inactive. Please renew to post jobs.' },
          { status: 403 }
        );
      }

      if (profile.plan_status !== 'active' || !expiresAt || expiresAt.getTime() <= now.getTime()) {
        return NextResponse.json(
          { error: 'Your recruiter plan is not active yet. Please wait for admin activation or renew your plan.' },
          { status: 403 }
        );
      }

      // 3. Enforce active job posting limit for the tier
      const jobLimit = profile.job_limit ?? 5;
      if (jobLimit < 9999) {
        const { count } = await supabase
          .from('jobs')
          .select('*', { count: 'exact', head: true })
          .eq('recruiter_id', userId);

        if ((count ?? 0) >= jobLimit) {
          return NextResponse.json(
            {
              error: `You have reached your ${profile.plan_tier?.toUpperCase() || 'Starter'} plan limit of ${jobLimit} jobs. Upgrade your plan to post more.`,
            },
            { status: 403 }
          );
        }
      }
    }

    // 4. Validate and insert job payload
    const body = await req.json();
    const {
      title,
      companyName,
      companyLogoUrl,
      location,
      salary,
      salaryDisclosed,
      employmentType,
      workMode,
      experienceRange,
      description,
      requirements,
      niceToHave,
      closesAt,
    } = body;

    if (!title?.trim() || !location?.trim() || !description?.trim() || !closesAt) {
      return NextResponse.json(
        { error: 'Title, Location, Job Description, and Closing Date are required.' },
        { status: 400 }
      );
    }

    const finalSalary = salaryDisclosed ? (salary || '').trim() || 'Competitive' : 'Not Disclosed';

    const { data: createdJob, error: insertError } = await supabase
      .from('jobs')
      .insert({
        recruiter_id: userId,
        title: title.trim(),
        company_name: (companyName || profile.company_name || 'Hiring Company').trim(),
        company_logo_url: companyLogoUrl || null,
        location: location.trim(),
        salary: finalSalary,
        salary_disclosed: Boolean(salaryDisclosed),
        employment_type: employmentType || 'Full-time',
        work_mode: workMode || 'On-site',
        experience_range: (experienceRange || '').trim() || null,
        description: description.trim(),
        requirements: (requirements || '').trim() || null,
        nice_to_have: (niceToHave || '').trim() || null,
        closes_at: new Date(closesAt).toISOString(),
      })
      .select('*')
      .single();

    if (insertError) {
      console.error('Insert job error:', insertError);
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, job: createdJob });
  } catch (err) {
    console.error('POST /api/recruiter/jobs error:', err);
    return NextResponse.json({ error: 'Failed to publish job.' }, { status: 500 });
  }
}