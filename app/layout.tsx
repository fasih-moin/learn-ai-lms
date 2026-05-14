import type { Metadata } from "next";
import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "LearnAI — AI-native learning platform",
    template: "%s · LearnAI",
  },
  description:
    "LearnAI helps teams and individuals learn faster with structured courses, progress tracking, and built-in AI study tools.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${dmSans.variable} h-full scroll-smooth`}
    >
      <body className="flex min-h-full flex-col font-dm antialiased">
        {children}
      </body>
    </html>
  );
}
