import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SITE } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
  title: SITE.title,
  description: SITE.description,
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#e6e1d5' };
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
