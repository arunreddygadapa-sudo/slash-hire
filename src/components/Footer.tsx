import Link from 'next/link';
import { ShieldCheck, Mail, MapPin, ArrowUpRight } from 'lucide-react';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand & Parent Company */}
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Slash Hire Logo"
              className="h-9 w-9 object-contain rounded-lg bg-white/10 p-1"
            />
            <span className="text-xl font-bold tracking-tight text-white">
              Slash <span className="text-amber-500">Hire</span>
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            AI-verified hiring, adaptive video screening, and real-time C-Agent interview integrity—built to eliminate resume spam and proxy interviews.
          </p>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-teal-300 bg-teal-950/80 border border-teal-800/80 px-3 py-1.5 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            A Product of Cognisys Soft Services &amp; IT Solutions LLP
          </div>
        </div>

        {/* For Candidates */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            For Candidates
          </h3>
          <ul className="space-y-2 text-xs text-slate-400">
            <li>
              <Link href="/" className="hover:text-teal-400 transition">
                Browse Verified Jobs
              </Link>
            </li>
            <li>
              <Link href="/profile" className="hover:text-teal-400 transition">
                Complete Candidate Profile
              </Link>
            </li>
            <li>
              <Link href="/download-agent" className="hover:text-teal-400 transition">
                Download C-Agent
              </Link>
            </li>
            <li>
              <Link href="/about#candidates" className="hover:text-teal-400 transition">
                Why Candidates Choose Slash Hire
              </Link>
            </li>
          </ul>
        </div>

        {/* For Recruiters */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            For Recruiters
          </h3>
          <ul className="space-y-2 text-xs text-slate-400">
            <li>
              <Link href="/recruiter" className="hover:text-teal-400 transition">
                Recruiter Portal
              </Link>
            </li>
            <li>
              <Link href="/recruiter/signup" className="hover:text-teal-400 transition">
                Request Onboarding Callback
              </Link>
            </li>
            <li>
              <Link href="/employer/billing" className="hover:text-teal-400 transition">
                Plans &amp; Pricing
              </Link>
            </li>
            <li>
              <Link href="/about#recruiters" className="hover:text-teal-400 transition">
                Why Slash Hire vs. Others
              </Link>
            </li>
          </ul>
        </div>

        {/* Company & Contact */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            Company &amp; Legal
          </h3>
          <ul className="space-y-2 text-xs text-slate-400">
            <li>
              <Link href="/about" className="hover:text-teal-400 transition">
                About Us &amp; Our Product
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-teal-400 transition">
                Privacy Policy
              </Link>
            </li>
            <li className="flex items-start gap-2 pt-1 text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span>Hyderabad, Telangana, India</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <a
                href="mailto:support@slashhire.in"
                className="hover:text-teal-400 transition inline-flex items-center gap-1"
              >
                support@slashhire.in <ArrowUpRight className="w-3 h-3" />
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-slate-800/80 bg-slate-950/90">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <p>
            © {year} <strong className="text-slate-300">Cognisys Soft Services &amp; IT Solutions LLP</strong>. All rights reserved.
          </p>
          <p>Slash Hire™ is a proprietary product of Cognisys Soft Services &amp; IT Solutions LLP.</p>
        </div>
      </div>
    </footer>
  );
}