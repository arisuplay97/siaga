import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'SIAGA TIARA · PERUMDAM Tirta Ardhia Rinjani',
  description: 'Sistem Informasi Aduan Gangguan Air PERUMDAM Tirta Ardhia Rinjani Kabupaten Lombok Tengah.',
  applicationName: 'SIAGA TIARA',
};

export const viewport: Viewport = {
  themeColor: '#0E6BA8',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
