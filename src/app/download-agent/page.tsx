import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { Download, ShieldCheck, CheckCircle2, ArrowLeft, Monitor } from 'lucide-react';

const DOWNLOAD_URL =
  'https://github.com/arunreddygadapa-sudo/Slash Hire/releases/download/v1.0.0/C-Agent-1.0.0-win.zip';

export default function DownloadAgentPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-3xl w-full mx-auto py-12 px-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Open Positions
        </Link>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Download C-Agent</h1>
              <p className="text-sm text-slate-500">
                Official Interview Integrity Companion for Windows (v1.0.0)
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            Before joining your scheduled technical interview on Slash Hire, download and launch{' '}
            <strong>C-Agent</strong>. Enter the unique <code>CHIRE-XXXX</code> pairing code
            provided by your recruiter to verify your session.
          </p>

          <div className="pt-2">
            <a
              href={DOWNLOAD_URL}
              className="inline-flex items-center justify-center gap-2.5 w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3.5 rounded-xl transition shadow-sm"
            >
              <Download className="w-5 h-5" />
              Download C-Agent for Windows (.zip)
            </a>
            <p className="text-xs text-slate-400 mt-2 flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5" /> Windows 10 / 11 (64-bit) • ~112 MB
            </p>
          </div>

          <div className="border-t border-slate-100 pt-6 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Quick Setup Steps
            </h2>
            <ol className="space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Download and extract <strong>C-Agent-1.0.0-win.zip</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Open the extracted folder and launch <strong>C-Agent.exe</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Enter your <strong>CHIRE-XXXX</strong> code and click{' '}
                  <strong>Start Monitored Session</strong> before joining the video call.
                </span>
              </li>
            </ol>
          </div>
        </div>
      </main>
    </div>
  );
}