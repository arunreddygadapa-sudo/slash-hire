import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      type = 'help',
      name,
      email,
      phone,
      category,
      severity,
      subject,
      pageUrl,
      message,
    } = body;

    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return NextResponse.json(
        { error: 'Please fill in your name, email, and details.' },
        { status: 400 }
      );
    }

    const prefix = type === 'report' ? 'SH-RPT' : 'SH-HLP';
    const ticketId = `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`;
    const label = type === 'report' ? 'Issue Report' : 'Support Ticket';

    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Slash Hire Support <noreply@slashhire.in>',
          to: ['Support@slashhire.in'],
          reply_to: email.trim(),
          subject: `[${ticketId}] ${label}: ${subject || category || 'New Request'}`,
          html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111;">
              <h2>New ${label} (${ticketId})</h2>
              <p><strong>Name:</strong> ${name}</p>
              <p><strong>Email:</strong> ${email}</p>
              <p><strong>Phone:</strong> ${phone || 'Not provided'}</p>
              <p><strong>Category:</strong> ${category || 'General'}</p>
              ${severity ? `<p><strong>Priority:</strong> ${severity}</p>` : ''}
              ${pageUrl ? `<p><strong>Affected URL / Job:</strong> ${pageUrl}</p>` : ''}
              <hr />
              <p><strong>Description:</strong></p>
              <p style="white-space: pre-wrap;">${message}</p>
            </div>
          `,
        }),
      }).catch((err) => console.error('Resend ticket email error:', err));
    }

    return NextResponse.json({
      success: true,
      ticketId,
      message: `${label} ${ticketId} has been raised with Cognisys IT Solutions support.`,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to submit ticket. Please email Support@slashhire.in directly.' },
      { status: 500 }
    );
  }
}