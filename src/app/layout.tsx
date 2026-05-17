import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import { Providers } from './providers';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'SIAGA TIARA · PERUMDAM Tirta Ardhia Rinjani',
    template: '%s · SIAGA TIARA',
  },
  description:
    'Sistem Informasi Aduan Gangguan Air PERUMDAM Tirta Ardhia Rinjani Kabupaten Lombok Tengah.',
  applicationName: 'SIAGA TIARA',
};

export const viewport: Viewport = {
  themeColor: '#0A6E92',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
