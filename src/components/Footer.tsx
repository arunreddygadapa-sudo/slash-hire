import Link from 'next/link';
import { Mail, Phone, Smartphone, Monitor } from 'lucide-react';

export default function Footer() {
  const year = 2026;

  return (
    <footer className="mt-20 border-t border-black/10 dark:border-white/10 bg-white/85 dark:bg-neutral-950/90 backdrop-blur-2xl text-neutral-800 dark:text-neutral-200">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10 items-start">
        {/* Col 1: Bigger Logo + Original Size Brand + Contact */}
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Slash Hire"
              className="h-14 w-auto object-contain"
            />
            <span className="text-xl font-black tracking-tight whitespace-nowrap text-teal-800 dark:text-teal-400">
              Slash <span className="text-amber-600 dark:text-amber-400">Hire</span>
            </span>
          </div>

          <p className="text-xs font-bold text-neutral-700">
            A Cognisys IT Solutions Product
          </p>

          <div className="space-y-1.5 text-xs text-neutral-700 pt-1">
            <p className="font-bold text-black">Contact us</p>
            <a
              href="mailto:Support@slashhire.in"
              className="flex items-center gap-2 hover:text-black transition"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>Support@slashhire.in</span>
            </a>
            <a
              href="tel:+919885550735"
              className="flex items-center gap-2 hover:text-black transition"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>+91 9885550735</span>
            </a>
          </div>
        </div>

        {/* Col 2 */}
        <ul className="space-y-2.5 text-xs font-semibold text-neutral-700">
          <li>
            <Link href="/about" className="hover:text-black transition">
              About us
            </Link>
          </li>
          <li>
            <Link href="/about#candidates" className="hover:text-black transition">
              Why Slash Hire
            </Link>
          </li>
          <li>
            <Link href="/recruiter" className="hover:text-black transition">
              Employer home
            </Link>
          </li>
          <li>
            <Link href="/recruiter/signup" className="hover:text-black transition">
              Request Callback
            </Link>
          </li>
          <li>
            <Link href="/download-agent" className="hover:text-black transition">
              Download C-Agent
            </Link>
          </li>
        </ul>

        {/* Col 3 */}
        <ul className="space-y-2.5 text-xs font-semibold text-neutral-700">
          <li>
            <Link href="/profile" className="hover:text-black transition">
              Candidate profile
            </Link>
          </li>
          <li>
            <Link href="/employer/billing" className="hover:text-black transition">
              Employer plans
            </Link>
          </li>
          <li>
            <a href="mailto:Support@slashhire.in" className="hover:text-black transition">
              Help center
            </a>
          </li>
          <li>
            <a
              href="mailto:Support@slashhire.in?subject=Report%20Issue"
              className="hover:text-black transition"
            >
              Report issue
            </a>
          </li>
        </ul>

        {/* Col 4 */}
        <ul className="space-y-2.5 text-xs font-semibold text-neutral-700">
          <li>
            <Link href="/privacy" className="hover:text-black transition">
              Privacy policy
            </Link>
          </li>
          <li>
            <Link href="/about#recruiters" className="hover:text-black transition">
              Trust &amp; safety
            </Link>
          </li>
          <li>
            <Link href="/about" className="hover:text-black transition">
              Integrity standards
            </Link>
          </li>
        </ul>

        {/* Col 5: Naukri-Style Glossy "Apply on the go" Card */}
        <div className="glass-card p-5 space-y-3">
          <div>
            <h3 className="text-sm font-extrabold text-black">Apply on the go</h3>
            <p className="text-[11px] text-neutral-600 mt-0.5">
              Get real-time job updates on our App
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Link
              href="/"
              className="glass-btn-primary inline-flex items-center justify-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-xl"
            >
              <Smartphone className="w-3.5 h-3.5" />
              Get it on Google Play
            </Link>
            <Link
              href="/download-agent"
              className="glass-btn-secondary inline-flex items-center justify-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl"
            >
              <Monitor className="w-3.5 h-3.5" />
              Desktop C-Agent
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Strip */}
      <div className="border-t border-black/10 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-medium text-neutral-600">
          <p>© {year} Slash Hire — A Cognisys IT Solutions Product. All rights reserved.</p>
          <p>Support@slashhire.in • +91 9885550735</p>
        </div>
      </div>
    </footer>
  );
}