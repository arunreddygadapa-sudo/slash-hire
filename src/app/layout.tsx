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
  title: "Slash Hire | AI-Verified Hiring & ATS by Cognisys",
  description:
    "End-to-end ATS platform with real-time C-Agent interview integrity monitoring. A product of Cognisys Soft Services & IT Solutions LLP.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Slash Hire",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <PwaRegistrar />
        <SplashScreen />
        <div className="flex-1 flex flex-col">{children}</div>
        <Footer />
      </body>
    </html>
  );
}