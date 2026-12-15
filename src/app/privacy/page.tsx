import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { Lock, FileText, Mail, Phone, MapPin } from 'lucide-react';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-10 space-y-6">
        <div className="space-y-2 text-center">
          <div className="inline-flex items-center gap-1.5 glass-pill px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest text-teal-800 dark:text-teal-300">
            <Lock className="w-3.5 h-3.5 text-amber-600" />
            Legal &amp; Data Protection
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-black tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-xs text-neutral-600">
            Last Updated: December 2026 • Operated by Cognisys Soft Services &amp; IT Solutions LLP
          </p>
        </div>

        <article className="glass-card p-6 sm:p-8 space-y-6 text-xs sm:text-sm text-neutral-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-black flex items-center gap-2">
              <FileText className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              1. Information We Collect
            </h2>
            <p>
              When you register on Slash Hire (<strong>slashhire.in</strong>), we collect only the personal data necessary to provide recruitment, skill matching, and ATS services:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Account &amp; Identity Data:</strong> Full name, email address, phone number, current location, date of birth, and gender.</li>
              <li><strong>Career &amp; Application Data:</strong> Resumes (PDF/DOCX), skills, employment history, expected CTC, notice period, and job application records.</li>
              <li><strong>AI Screening Media:</strong> Video/audio responses recorded voluntarily during adaptive screenings.</li>
              <li><strong>C-Agent Session Logs:</strong> Process/window integrity flags and display counts collected solely while an interview session code is active.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-black">2. How We Use Your Data</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>To verify your account via Email OTP and maintain secure authentication.</li>
              <li>To calculate AI Skill-Gap X-Ray job matches and generate your Verified Skill Passport.</li>
              <li>To share your application dossier with the specific employers/recruiters you apply to or opt into.</li>
              <li>To provide customer support and investigate tickets submitted through our Help Center.</li>
            </ul>
            <p className="font-semibold text-black">
              We never sell your personal contact details or resume data to third-party data brokers or spam networks.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-black">3. Data Storage, Security &amp; Retention</h2>
            <p>
              Your profile, resumes, and screening recordings are stored on encrypted cloud infrastructure with role-based access controls. We retain account data while your account remains active or as required by applicable Indian law (including the Digital Personal Data Protection Act).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-black">4. Your Rights &amp; Account Deletion</h2>
            <p>
              You may update your profile details at any time from your <Link href="/profile" className="underline font-semibold text-black">Candidate Profile</Link>. To request a full export or permanent deletion of your account, resumes, and screening videos, raise a request via our <Link href="/help-center" className="underline font-semibold text-black">Help Center</Link> or email our Grievance Officer below. Verified deletion requests are completed within 14 business days.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-black">5. Cookies &amp; Local Storage</h2>
            <p>
              Slash Hire uses essential session cookies and browser local storage solely for authentication state, dark/light theme preferences, and saving your Skill-Gap X-Ray skill list.
            </p>
          </section>

          <section className="pt-4 border-t border-black/10 space-y-2">
            <h2 className="text-base font-extrabold text-black">6. Data Controller &amp; Grievance Officer</h2>
            <p className="font-bold text-black">Cognisys Soft Services &amp; IT Solutions LLP</p>
            <div className="space-y-1.5 text-xs">
              <p className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                6-243/SP Boduppal, Hyderabad, Telangana, India — 500039
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <a href="mailto:Support@slashhire.in" className="underline">Support@slashhire.in</a>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <a href="tel:+919885550735" className="underline">+91 9885550735</a>
              </p>
            </div>
          </section>
        </article>
      </main>
    </div>
  );
}