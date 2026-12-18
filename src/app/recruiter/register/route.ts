import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const PLAN_CONFIG: Record<
  string,
  { name: string; monthlyPrice: number; annualPrice: number; jobLimit: number }
> = {
  starter: { name: 'Starter (Startup)', monthlyPrice: 1299, annualPrice: 12990, jobLimit: 5 },
  growth: { name: 'Growth', monthlyPrice: 2499, annualPrice: 24990, jobLimit: 15 },
  agency: { name: 'Agency', monthlyPrice: 4299, annualPrice: 42990, jobLimit: 9999 },
};

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      companyName,
      companyWebsite,
      phone,
      displayName,
      email,
      password,
      planTier,
      billingCycle,
    } = body as {
      companyName: string;
      companyWebsite?: string;
      phone: string;
      displayName: string;
      email: string;
      password: string;
      planTier: 'starter' | 'growth' | 'agency';
      billingCycle: 'monthly' | 'annual';
    };

    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanCompany = (companyName || '').trim();
    const cleanDisplayName = (displayName || '').trim();
    const cleanPhone = (phone || '').trim();

    if (!cleanCompany || !cleanDisplayName || !cleanEmail || !password || !cleanPhone) {
      return NextResponse.json(
        { error: 'Please fill in all required organization and account fields.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    const plan = PLAN_CONFIG[planTier] || PLAN_CONFIG.starter;
    const cycle = billingCycle === 'annual' ? 'annual' : 'monthly';
    const priceLabel =
      cycle === 'annual'
        ? `₹${plan.annualPrice.toLocaleString('en-IN')}/year (365 Days)`
        : `₹${plan.monthlyPrice.toLocaleString('en-IN')}/month (30 Days)`;

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceKey) {
      return NextResponse.json(
        { error: 'Server configuration error: SUPABASE_SERVICE_ROLE_KEY is missing.' },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceKey,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // 1. Create the Recruiter's Auth Account with their chosen Email & Password
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: cleanDisplayName,
        role: 'recruiter',
        company_name: cleanCompany,
      },
    });

    if (authError || !authData.user) {
      console.error('Recruiter auth creation error:', authError);
      return NextResponse.json(
        { error: authError?.message || 'Could not create recruiter account. Email may already exist.' },
        { status: 400 }
      );
    }

    // 2. Save Recruiter Profile in PENDING state (cannot post jobs until Admin activates)
    const { error: profileError } = await supabaseAdmin.from('profiles').upsert(
      {
        id: authData.user.id,
        role: 'recruiter',
        full_name: cleanDisplayName,
        email: cleanEmail,
        company_name: cleanCompany,
        company_website: (companyWebsite || '').trim() || null,
        phone: cleanPhone,
        plan_tier: planTier || 'starter',
        billing_cycle: cycle,
        plan_status: 'pending',
        plan_expires_at: null,
        job_limit: plan.jobLimit,
      },
      { onConflict: 'id' }
    );

    if (profileError) {
      console.error('Recruiter profile upsert error:', profileError);
      return NextResponse.json(
        { error: 'Account created, but failed to save organization details.' },
        { status: 500 }
      );
    }

    // 3. Send Notification Email to info@cognisysitsolutions.in via Resend
    if (process.env.RESEND_API_KEY) {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL || 'Slash Hire <noreply@slashhire.in>',
          to: ['info@cognisysitsolutions.in'],
          subject: `New Recruiter Plan Request: ${cleanCompany} (${plan.name} - ${cycle})`,
          html: `
            <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
              <h2 style="color:#0f766e;margin-top:0;">New Recruiter Onboarding Request</h2>
              <p style="color:#334155;">A new organization has registered on <strong>Slash Hire</strong> and is waiting for payment confirmation &amp; plan activation.</p>
              <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
                <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:bold;">Organization</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;">${cleanCompany}</td></tr>
                <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:bold;">Website</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;">${companyWebsite || 'Not provided'}</td></tr>
                <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:bold;">Display Name</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;">${cleanDisplayName}</td></tr>
                <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:bold;">Login Email (User ID)</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;">${cleanEmail}</td></tr>
                <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:bold;">Phone</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;">${cleanPhone}</td></tr>
                <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:bold;">Selected Plan</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;"><strong>${plan.name}</strong> — ${priceLabel}</td></tr>
                <tr><td style="padding:8px;font-weight:bold;">Current Status</td><td style="padding:8px;color:#d97706;font-weight:bold;">PENDING APPROVAL</td></tr>
              </table>
              <p style="margin-top:20px;">
                <a href="https://slashhire.in/admin" style="display:inline-block;background:#0f172a;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">
                  Open Admin Panel to Activate Plan
                </a>
              </p>
            </div>
          `,
        }),
      });

      if (!resendRes.ok) {
        console.error('Resend admin notification error:', await resendRes.text());
      }
    }

    return NextResponse.json({
      success: true,
      message:
        'Your recruiter account and plan request have been submitted! Our team will confirm payment and activate your access shortly.',
    });
  } catch (err) {
    console.error('Recruiter register error:', err);
    return NextResponse.json(
      { error: 'Failed to submit registration. Please try again.' },
      { status: 500 }
    );
  }
}