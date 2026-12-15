import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import PwaRegistrar from "@/components/PwaRegistrar";
import SplashScreen from "@/components/SplashScreen";
import Footer from "@/components/Footer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://slashhire.in"),
  applicationName: "Slash Hire",
  title: {
    default: "Slash Hire | AI-Verified Hiring, Adaptive Video Screening & ATS",
    template: "%s | Slash Hire",
  },
  description:
    "Slash Hire is an AI-verified hiring platform and end-to-end ATS by Cognisys IT Solutions. Discover verified jobs, run AI Skill-Gap X-Ray, complete adaptive video screenings, earn a Verified Skill Passport, and eliminate proxy interviews with full-screen C-Agent integrity.",
  alternates: {
    canonical: "https://slashhire.in/",
  },
  icons: {
    icon: [
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/icon-512.png",
    apple: "/icon-512.png",
  },
  openGraph: {
    type: "website",
    url: "https://slashhire.in/",
    siteName: "Slash Hire",
    title: "Slash Hire | AI-Verified Hiring, Adaptive Video Screening & ATS",
    description:
      "Slash Hire is an AI-verified hiring platform and end-to-end ATS by Cognisys IT Solutions. Discover verified jobs, run AI Skill-Gap X-Ray, complete adaptive video screenings, and prevent proxy interviews with C-Agent integrity.",
    images: [
      {
        url: "/icon-512.png",
        width: 512,
        height: 512,
        alt: "Slash Hire Logo",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Slash Hire | AI-Verified Hiring, Adaptive Video Screening & ATS",
    description:
      "AI-verified jobs, Skill-Gap X-Ray, adaptive video screening, Verified Skill Passports, and C-Agent interview integrity by Cognisys IT Solutions.",
    images: ["/icon-512.png"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Slash Hire",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://slashhire.in/#website",
      url: "https://slashhire.in/",
      name: "Slash Hire",
      alternateName: ["SlashHire", "Slash Hire ATS"],
      description:
        "Slash Hire is an AI-verified hiring platform and end-to-end ATS by Cognisys IT Solutions featuring AI Skill-Gap X-Ray, adaptive video screening, Verified Skill Passports, and real-time C-Agent interview integrity.",
      publisher: {
        "@id": "https://slashhire.in/#organization",
      },
    },
    {
      "@type": "Organization",
      "@id": "https://slashhire.in/#organization",
      name: "Slash Hire",
      url: "https://slashhire.in/",
      logo: {
        "@type": "ImageObject",
        url: "https://slashhire.in/icon-512.png",
        width: 512,
        height: 512,
      },
      parentOrganization: {
        "@type": "Organization",
        name: "Cognisys Soft Services & IT Solutions LLP",
      },
      contactPoint: {
        "@type": "ContactPoint",
        telephone: "+91-9885550735",
        email: "Support@slashhire.in",
        contactType: "customer support",
      },
    },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <PwaRegistrar />
        <SplashScreen />
        <div className="flex-1 flex flex-col">{children}</div>
        <Footer />
      </body>
    </html>
  );
}