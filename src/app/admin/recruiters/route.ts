import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const PLAN_LIMITS: Record<string, number> = {
  starter: 5,
  growth: 15,
  agency: 9999,
};

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

function isAuthorized(req: Request) {
  const secret = process.env.ADMIN_PASSWORD;
  const provided = req.headers.get('x-admin-password');
  return Boolean(secret && provided && provided === secret);
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized admin access.' }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const nowIso = new Date().toISOString();

    // Auto-expire any active recruiters whose plan_expires_at has passed
    await supabase
      .from('profiles')
      .update({ plan_status: 'inactive' })
      .eq('role', 'recruiter')
      .eq('plan_status', 'active')
      .lt('plan_expires_at', nowIso);

    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, full_name, email, company_name, company_website, phone, plan_tier, billing_cycle, plan_status, plan_expires_at, job_limit'
      )
      .eq('role', 'recruiter')
      .order('plan_status', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ recruiters: data || [] });
  } catch (err) {
    console.error('Admin GET recruiters error:', err);
    return NextResponse.json({ error: 'Failed to load recruiters.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized admin access.' }, { status: 401 });
  }

  try {
    const { recruiterId, action, days, planTier } = (await req.json()) as {
      recruiterId: string;
      action: 'activate' | 'deactivate';
      days?: number;
      planTier?: 'starter' | 'growth' | 'agency';
    };

    if (!recruiterId || !action) {
      return NextResponse.json({ error: 'Missing recruiterId or action.' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    const { data: profile, error: fetchError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', recruiterId)
      .single();

    if (fetchError || !profile) {
      return NextResponse.json({ error: 'Recruiter not found.' }, { status: 404 });
    }

    if (action === 'deactivate') {
      const { error: updateErr } = await supabase
        .from('profiles')
        .update({ plan_status: 'inactive' })
        .eq('id', recruiterId);

      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, status: 'inactive' });
    }

    // Activate or Extend Plan (30 Days or 365 Days)
    const daysToAdd = Number(days) > 0 ? Number(days) : 30;
    const now = new Date();
    const existingExpiry = profile.plan_expires_at ? new Date(profile.plan_expires_at) : null;

    // If paid early while still active, stack days on top of existing expiry date!
    const baseDate =
      existingExpiry && existingExpiry.getTime() > now.getTime() ? existingExpiry : now;
    const newExpiry = new Date(baseDate.getTime() + daysToAdd * 24 * 60 * 60 * 1000);

    const finalTier = planTier || profile.plan_tier || 'starter';
    const finalJobLimit = PLAN_LIMITS[finalTier] ?? 5;
    const finalCycle = daysToAdd >= 365 ? 'annual' : 'monthly';

    const { data: updated, error: updateError } = await supabase
      .from('profiles')
      .update({
        plan_status: 'active',
        plan_tier: finalTier,
        billing_cycle: finalCycle,
        job_limit: finalJobLimit,
        plan_expires_at: newExpiry.toISOString(),
      })
      .eq('id', recruiterId)
      .select('*')
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Notify recruiter via email that their plan is now active/extended
    if (process.env.RESEND_API_KEY && profile.email) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL || 'Slash Hire <noreply@slashhire.in>',
          to: [profile.email],
          subject: `Your Slash Hire ${finalTier.toUpperCase()} Plan is Active!`,
          html: `
            <div style="font-family:sans-serif;padding:20px;">
              <h2 style="color:#0f766e;">Welcome to Slash Hire, ${profile.full_name || 'Recruiter'}!</h2>
              <p>Your <strong>${finalTier.toUpperCase()}</strong> plan for <strong>${profile.company_name || 'your organization'}</strong> has been activated (+${daysToAdd} days).</p>
              <p><strong>Valid Until:</strong> ${newExpiry.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p>Sign in with your chosen email and password at <a href="https://slashhire.in/login">https://slashhire.in/login</a> to start posting verified jobs.</p>
            </div>
          `,
        }),
      });
    }

    return NextResponse.json({ success: true, recruiter: updated });
  } catch (err) {
    console.error('Admin POST recruiter error:', err);
    return NextResponse.json({ error: 'Failed to update recruiter plan.' }, { status: 500 });
  }
}