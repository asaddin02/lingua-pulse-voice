import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/components/AppContext';
import AppShell from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'LinguaPulse · Ruang belajar bahasa Inggris',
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
    <html lang="id" suppressHydrationWarning>
      <head><link rel="stylesheet" href="/fonts/studio.css" /></head>
      <body className="min-h-screen">
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
