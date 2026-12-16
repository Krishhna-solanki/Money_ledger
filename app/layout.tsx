import type { Metadata, Viewport } from 'next';
import './globals.css';
import { InstallProvider } from './install-app';

export const metadata: Metadata = {
  title: 'Money Khata',
  description: 'A simple ledger for lending, borrowing and payments.',
  icons: { icon: '/icon-192.png', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Money Khata' },
};
export const viewport: Viewport = { themeColor: '#1b1730', width: 'device-width', initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><InstallProvider>{children}</InstallProvider></body></html>;
}
