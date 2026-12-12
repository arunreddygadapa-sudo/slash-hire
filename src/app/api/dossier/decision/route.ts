import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const { applicationId, decision } = await req.json();

    if (!applicationId || !['interview', 'rejected'].includes(decision)) {
      return NextResponse.json(
        { error: 'Invalid applicationId or decision' },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { error } = await supabase
      .from('applications')
      .update({ status: decision })
      .eq('id', applicationId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, status: decision });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}