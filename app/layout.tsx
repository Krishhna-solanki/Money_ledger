import type { Metadata, Viewport } from 'next';
import './globals.css';
import { InstallProvider } from './install-app';
import { ThemeProvider } from './theme';

const initializeTheme = `(() => {
  let saved;
  try { saved = localStorage.getItem('khata-theme'); } catch {}
  const dark = saved === 'dark' || (saved !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
})();`;

export const metadata: Metadata = {
  title: 'Money Khata',
  description: 'A simple ledger for lending, borrowing and payments.',
  icons: { icon: '/icon-192.png', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Money Khata' },
};
export const viewport: Viewport = { themeColor: '#1b1730', width: 'device-width', initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: initializeTheme }} /></head>
    <body><ThemeProvider><InstallProvider>{children}</InstallProvider></ThemeProvider></body>
  </html>;
}
