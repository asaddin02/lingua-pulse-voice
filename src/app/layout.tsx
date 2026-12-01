import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/components/AppContext';
import AppShell from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'LinguaPulse Hybrid — 500-Stage Offline-First English Learning',
  description:
    'Hybrid offline-first English learning app with 500 static CEFR+ stages, deterministic grading, SM-2 spaced repetition, Phoneme Lab, 36 exam-style practice banks, and optional Gemini AI coaching.',
  manifest: '/manifest.json',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen">
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
