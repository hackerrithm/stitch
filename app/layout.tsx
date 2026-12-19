import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

const base = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
const title = 'Stitch: combine screenshots into one image';
const description = 'Paste or drop screenshots, arrange them, pick a backdrop and export. Runs entirely in your browser.';
export const metadata: Metadata = {
  metadataBase: new URL(base),
  title, description,
  openGraph: { title, description, type: 'website', siteName: 'Stitch' },
  twitter: { card: 'summary_large_image', title, description },
};
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f3efe6' }, { media: '(prefers-color-scheme: dark)', color: '#121314' }] };

// Applies the saved theme before first paint so there is no flash.
const init = `try{var t=localStorage.getItem('stitch:theme');if(t==='light-table'||t==='darkroom')document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: init }} /></head>
      <body>{children}</body>
    </html>
  );
}
