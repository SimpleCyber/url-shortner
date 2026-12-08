import type { Metadata } from 'next';
import './globals.css';
import { WorkspaceProvider } from '@/frontend/hooks/use-workspace';

export const metadata: Metadata = {
  title: 'Bitly Studio — Short Links, QR Codes, Campaigns & Analytics',
  description:
    'Modular URL shortener with unique workspaces, QR code studio, campaign UTM tracking, link-in-bio pages, and privacy-safe analytics.',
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
      </body>
    </html>
  );
}
