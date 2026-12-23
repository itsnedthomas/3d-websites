import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Example Hall',
  description: 'Walk around the hall, sit in any seat, and send the venue your layout.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ebe2d3' };
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
