import type { Metadata } from 'next';
import React from 'react';
import { Providers } from '../components/providers/Providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'MED-RESCUE Portal | لوحة إدارة منظومة الإسعاف',
  description: 'Healthcare navigation and emergency administration portal for Jordan',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased font-sans">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
