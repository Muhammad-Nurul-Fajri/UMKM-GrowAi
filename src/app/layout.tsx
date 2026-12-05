import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppProvider } from '@/components/providers/app-provider';

export const metadata: Metadata = {
  title: 'UMKM Grow AI — Dari data transaksi menjadi keputusan bisnis',
  description:
    'Penasihat bisnis AI untuk UMKM kuliner Indonesia. Ubah data penjualan harian menjadi aksi mingguan siap jalan.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/images/brand/umkm-grow-ai-logo.jpg',
    apple: '/images/brand/umkm-grow-ai-logo.jpg',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'UMKM Grow AI',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0B6B4F',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="font-sans">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
