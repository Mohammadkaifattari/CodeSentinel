import type { Metadata } from "next";
import { Space_Grotesk, IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/layout/Sidebar";
import { ThemeInit } from "@/components/layout/ThemeInit";
import { ClientShell } from "@/components/layout/ClientShell";
import { listRuns } from "@/lib/persistence/repos";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
  weight: ["500", "700"],
});

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "CodeSentinel — Pre-merge security review",
  description:
    "Pre-merge security review tool for teams with no security engineer. Fewer findings, each one defensible.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let runs: { id: string; target: string; mode: string; status: string }[] = [];
  try {
    runs = listRuns().map((r) => ({
      id: r.id,
      target: r.target,
      mode: r.mode,
      status: r.status,
    }));
  } catch {
    // Database not yet initialized — shell still renders without palette data
  }

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${plexSans.variable} ${jetbrainsMono.variable} h-full`}
    >
      <head>
        <ThemeInit />
      </head>
      <body className="min-h-full">
        <div className="flex h-screen overflow-hidden">
          <Sidebar />
          <main className="flex-1 min-w-0 overflow-auto border-l border-border">
            {children}
          </main>
        </div>
        <ClientShell runs={runs} />
      </body>
    </html>
  );
}
