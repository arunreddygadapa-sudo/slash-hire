import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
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
  applicationName: "Slash Hire",
  title: "Slash Hire | AI-Verified Hiring, Adaptive Video Screening & ATS",
  description:
    "Slash Hire is an AI-verified hiring platform and end-to-end ATS by Cognisys IT Solutions. Discover verified jobs, run AI Skill-Gap X-Ray, complete adaptive video screenings, earn a Verified Skill Passport, and eliminate proxy interviews with full-screen C-Agent integrity.",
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

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="icon" href="/icon-512.png" type="image/png" sizes="512x512" />
        <link rel="apple-touch-icon" href="/icon-512.png" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Slash Hire" />
        <meta
          property="og:title"
          content="Slash Hire | AI-Verified Hiring, Adaptive Video Screening & ATS"
        />
        <meta
          property="og:description"
          content="Slash Hire is an AI-verified hiring platform and end-to-end ATS by Cognisys IT Solutions featuring AI Skill-Gap X-Ray, adaptive video screening, Verified Skill Passports, and full-screen C-Agent interview integrity."
        />
        <meta property="og:image" content="https://slashhire.in/icon-512.png" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:image" content="https://slashhire.in/icon-512.png" />
      </head>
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