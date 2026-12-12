import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

interface TelemetryPayload {
  agentSessionCode: string;
  suspiciousApps?: string[];     // e.g., ["ChatGPT", "OBS Studio", "AnyDesk"]
  multipleDisplays?: boolean;
  virtualCameraDetected?: boolean;
  tabSwitchCount?: number;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as TelemetryPayload;
    const {
      agentSessionCode,
      suspiciousApps = [],
      multipleDisplays = false,
      virtualCameraDetected = false,
      tabSwitchCount = 0,
    } = body;

    if (!agentSessionCode) {
      return NextResponse.json(
        { error: 'Missing agentSessionCode' },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    // 1. Find the interview by C-Agent pairing code
    const { data: interview, error: fetchErr } = await supabase
      .from('interviews')
      .select('id, trust_score, integrity_flags')
      .eq('agent_session_code', agentSessionCode.trim().toUpperCase())
      .single();

    if (fetchErr || !interview) {
      return NextResponse.json(
        { error: 'Invalid or expired C-Agent pairing code' },
        { status: 404 }
      );
    }

    // 2. Build new flags and calculate score deductions
    const now = new Date().toISOString();
    const newFlags: { type: string; detail: string; severity: 'high' | 'medium'; timestamp: string }[] = [];
    let deduction = 0;

    if (suspiciousApps.length > 0) {
      deduction += Math.min(40, suspiciousApps.length * 15);
      newFlags.push({
        type: 'SUSPICIOUS_APP',
        detail: `Detected running processes: ${suspiciousApps.join(', ')}`,
        severity: 'high',
        timestamp: now,
      });
    }

    if (virtualCameraDetected) {
      deduction += 25;
      newFlags.push({
        type: 'VIRTUAL_CAMERA',
        detail: 'Virtual camera driver detected (possible proxy/filter).',
        severity: 'high',
        timestamp: now,
      });
    }

    if (multipleDisplays) {
      deduction += 10;
      newFlags.push({
        type: 'MULTI_MONITOR',
        detail: 'Secondary display connected during interview.',
        severity: 'medium',
        timestamp: now,
      });
    }

    if (tabSwitchCount > 0) {
      deduction += Math.min(20, tabSwitchCount * 5);
      newFlags.push({
        type: 'FOCUS_LOST',
        detail: `Window focus switched ${tabSwitchCount} time(s).`,
        severity: 'medium',
        timestamp: now,
      });
    }

    const existingFlags = Array.isArray(interview.integrity_flags)
      ? interview.integrity_flags
      : [];
    const updatedFlags = [...existingFlags, ...newFlags].slice(-50);
    const currentScore = typeof interview.trust_score === 'number' ? interview.trust_score : 100;
    const updatedScore = Math.max(0, currentScore - deduction);

    // 3. Save updated Trust Score & heartbeat
    const { error: updateErr } = await supabase
      .from('interviews')
      .update({
        trust_score: updatedScore,
        integrity_flags: updatedFlags,
        last_heartbeat: now,
      })
      .eq('id', interview.id);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      trustScore: updatedScore,
      flagsLogged: newFlags.length,
    });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}