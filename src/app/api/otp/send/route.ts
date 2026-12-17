import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const { target, channel } = (await req.json()) as {
      target: string;
      channel: 'email' | 'sms';
    };

    const cleanTarget = (target || '').trim().toLowerCase();
    if (!cleanTarget || !['email', 'sms'].includes(channel)) {
      return NextResponse.json({ error: 'Invalid target or channel.' }, { status: 400 });
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 mins

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { error: dbError } = await supabase.from('otp_verifications').insert([
      {
        target: cleanTarget,
        channel,
        code,
        expires_at: expiresAt,
        verified: false,
      },
    ]);

    if (dbError) {
      console.error('OTP DB insert error:', dbError);
      return NextResponse.json(
        { error: 'Failed to generate OTP.', details: dbError.message },
        { status: 500 }
      );
    }

    // 1. Send Real Email OTP via Resend
    if (channel === 'email' && process.env.RESEND_API_KEY) {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL || 'Slash Hire <noreply@slashhire.in>',
          to: [cleanTarget],
          subject: `${code} is your Slash Hire verification code`,
          html: `<div style="font-family:sans-serif;padding:20px;">
            <h2 style="color:#0f766e;">Slash Hire Verification</h2>
            <p>Your 6-digit verification code is:</p>
            <p style="font-size:28px;font-weight:bold;letter-spacing:4px;color:#0f172a;">${code}</p>
            <p style="color:#64748b;font-size:12px;">This code expires in 10 minutes.</p>
          </div>`,
        }),
      });

      if (!resendRes.ok) {
        const errText = await resendRes.text();
        console.error('Resend OTP email error:', resendRes.status, errText);
        return NextResponse.json(
          { error: 'Failed to send OTP email.' },
          { status: 502 }
        );
      }

      return NextResponse.json({ success: true, message: 'OTP sent to your email.' });
    }

    // 2. Send Real SMS OTP via Fast2SMS (if FAST2SMS_API_KEY is configured in Vercel)
    if (channel === 'sms' && process.env.FAST2SMS_API_KEY) {
      const digits = cleanTarget.replace(/\D/g, '').slice(-10);
      const smsRes = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: process.env.FAST2SMS_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: code,
          numbers: digits,
        }),
      });

      if (!smsRes.ok) {
        const errText = await smsRes.text();
        console.error('Fast2SMS OTP error:', smsRes.status, errText);
        return NextResponse.json(
          { error: 'Failed to send OTP SMS.' },
          { status: 502 }
        );
      }

      return NextResponse.json({ success: true, message: 'OTP sent via SMS.' });
    }

    // Fallback Test Mode (until email/SMS gateway key is added)
    return NextResponse.json({
      success: true,
      testMode: true,
      devOtp: code,
      message: `Test Mode OTP: ${code}`,
    });
  } catch (err) {
    console.error('OTP send unexpected error:', err);
    return NextResponse.json({ error: 'Could not send OTP.' }, { status: 500 });
  }
}