import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

function escapeXml(unsafe: string): string {
  return (unsafe || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET(request: Request) {
  const { origin } = new URL(request.url);

  const { data: jobs, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('status', 'open')
    .eq('publish_to_xml_feed', true)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const jobItems = (jobs || [])
    .map((job) => {
      const skillsText = job.required_skills?.length
        ? `\n\nRequired Skills: ${job.required_skills.join(', ')}`
        : '';

      return `
  <job>
    <title><![CDATA[${job.title}]]></title>
    <date><![CDATA[${new Date(job.created_at).toUTCString()}]]></date>
    <referencenumber><![CDATA[${job.id}]]></referencenumber>
    <url><![CDATA[${origin}/jobs/${job.id}]]></url>
    <company><![CDATA[Slash Hire Employer]]></company>
    <city><![CDATA[${job.location || 'Remote'}]]></city>
    <salary><![CDATA[${job.salary_range || 'Competitive'}]]></salary>
    <description><![CDATA[${job.description}${skillsText}]]></description>
  </job>`;
    })
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<source>
  <publisher>Slash Hire</publisher>
  <publisherurl>${escapeXml(origin)}</publisherurl>
  <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>${jobItems}
</source>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}