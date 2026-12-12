import type { Metadata } from 'next';
import './globals.css';
import { WorkspaceProvider } from '@/frontend/hooks/use-workspace';
import { HelpDeckWidget } from '@/frontend/components/HelpDeckWidget';

export const metadata: Metadata = {
  title: 'LinkStudio — Short Links, QR Codes, Campaigns & Analytics',
  description:
    'Modular URL shortener with QR code studio, campaign UTM tracking, link-in-bio pages, and privacy-safe analytics.',
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F4F6FA] font-sans text-[#0B1736] antialiased">
        <WorkspaceProvider>{children}</WorkspaceProvider>
        <HelpDeckWidget />
      </body>
    </html>
  );
}
