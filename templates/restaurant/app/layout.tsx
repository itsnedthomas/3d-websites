import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Olive & Ash, a neighbourhood restaurant',
  description: 'A 38-seat restaurant with an open kitchen. Walk in, look around, and book the exact table you want.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#e6e1d5' };
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
