import { NextResponse } from 'next/server';
import { Resend } from 'resend';

type EmailType = 'application_received' | 'interview_invite' | 'shortlisted' | 'rejected';

interface EmailPayload {
  to: string;
  type: EmailType;
  candidateName?: string;
  jobTitle?: string;
  screeningUrl?: string;
  interviewDate?: string;
  meetingLink?: string;
  agentCode?: string;
}

function buildEmailContent(payload: EmailPayload) {
  const name = payload.candidateName || 'Candidate';
  const role = payload.jobTitle || 'the open position';

  switch (payload.type) {
    case 'application_received':
      return {
        subject: `Application Received: ${role} | Slash Hire`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
            <h2 style="color: #115e59;">Slash <span style="color: #d97706;">Hire</span></h2>
            <p>Hi <strong>${name}</strong>,</p>
            <p>We received your application for <strong>${role}</strong>.</p>
            ${
              payload.screeningUrl
                ? `<p>To fast-track your profile, complete your short AI Video Screening now:</p>
                   <p><a href="${payload.screeningUrl}" style="display:inline-block;background:#0f766e;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold;">Start AI Video Screening</a></p>`
                : ''
            }
            <p style="font-size:12px;color:#64748b;margin-top:24px;">Track your live application status anytime at <a href="https://slashhire.in/dashboard">slashhire.in/dashboard</a>.</p>
          </div>
        `,
      };

    case 'interview_invite':
      return {
        subject: `Interview Scheduled: ${role} | Slash Hire`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
            <h2 style="color: #115e59;">Slash <span style="color: #d97706;">Hire</span></h2>
            <p>Hi <strong>${name}</strong>,</p>
            <p>Congratulations! Your interview for <strong>${role}</strong> has been scheduled.</p>
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin:16px 0;">
              ${payload.interviewDate ? `<p style="margin:4px 0;"><strong>Date & Time:</strong> ${payload.interviewDate}</p>` : ''}
              ${payload.meetingLink ? `<p style="margin:4px 0;"><strong>Meeting Link:</strong> <a href="${payload.meetingLink}">${payload.meetingLink}</a></p>` : ''}
              ${payload.agentCode ? `<p style="margin:4px 0;"><strong>C-Agent Pairing Code:</strong> <code style="background:#fef3c7;padding:2px 6px;border-radius:4px;font-weight:bold;">${payload.agentCode}</code></p>` : ''}
            </div>
            <p>Before joining, please download and launch C-Agent: <a href="https://slashhire.in/download-agent">slashhire.in/download-agent</a></p>
            <p style="font-size:12px;color:#64748b;margin-top:24px;">Best regards,<br/>Slash Hire Recruitment Team</p>
          </div>
        `,
      };

    case 'shortlisted':
      return {
        subject: `You've Been Shortlisted: ${role} | Slash Hire`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
            <h2 style="color: #115e59;">Slash <span style="color: #d97706;">Hire</span></h2>
            <p>Hi <strong>${name}</strong>,</p>
            <p>Great news! Your profile for <strong>${role}</strong> has been <strong>shortlisted</strong> by the hiring team.</p>
            <p>We will share your interview slot details shortly. You can also check live updates at <a href="https://slashhire.in/dashboard">slashhire.in/dashboard</a>.</p>
          </div>
        `,
      };

    case 'rejected':
      return {
        subject: `Update on Your Application: ${role} | Slash Hire`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
            <h2 style="color: #115e59;">Slash <span style="color: #d97706;">Hire</span></h2>
            <p>Hi <strong>${name}</strong>,</p>
            <p>Thank you for taking the time to apply for <strong>${role}</strong> on Slash Hire.</p>
            <p>After careful review, we won't be moving forward for this specific role, but your profile remains active in our Talent Pool for future matches.</p>
            <p><a href="https://slashhire.in">Browse other open roles →</a></p>
          </div>
        `,
      };
  }
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'RESEND_API_KEY is not configured.' },
        { status: 500 }
      );
    }

    const payload = (await req.json()) as EmailPayload;
    if (!payload.to || !payload.type) {
      return NextResponse.json(
        { error: 'Missing recipient email or notification type.' },
        { status: 400 }
      );
    }

    const resend = new Resend(apiKey);
    const { subject, html } = buildEmailContent(payload);
    const fromAddress =
      process.env.RESEND_FROM_EMAIL || 'Slash Hire <noreply@slashhire.in>';

    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to: [payload.to],
      subject,
      html,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, id: data?.id });
  } catch {
    return NextResponse.json({ error: 'Failed to send email.' }, { status: 500 });
  }
}