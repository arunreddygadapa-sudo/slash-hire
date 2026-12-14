import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const { target, channel, code } = (await req.json()) as {
      target: string;
      channel: 'email' | 'sms';
      code: string;
    };

    const cleanTarget = (target || '').trim().toLowerCase();
    const cleanCode = (code || '').trim();

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { data: record } = await supabase
      .from('otp_verifications')
      .select('id, code, expires_at')
      .eq('target', cleanTarget)
      .eq('channel', channel)
      .eq('verified', false)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!record || record.code !== cleanCode) {
      return NextResponse.json({ error: 'Invalid OTP code.' }, { status: 400 });
    }

    if (new Date(record.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: 'OTP has expired. Request a new one.' }, { status: 400 });
    }

    await supabase
      .from('otp_verifications')
      .update({ verified: true })
      .eq('id', record.id);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'OTP verification failed.' }, { status: 500 });
  }
}