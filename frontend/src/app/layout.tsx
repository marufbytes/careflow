import type { Metadata } from 'next';
import { ThemeSync } from '@/components/theme-sync';
import './globals.css';

export const metadata: Metadata = {
  title: 'CareFlow',
  description: 'Appointments and live care queues',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><ThemeSync />{children}</body></html>;
}
