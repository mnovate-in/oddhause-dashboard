import type { Metadata } from 'next';
import './globals.css';
import { AgencyProvider } from '@/context/AgencyContext';

export const metadata: Metadata = {
  title: 'ODDHAUSE OS — Autonomous Creative Agency Operating System',
  description: 'Enterprise operations dashboard for ODDHAUSE creative agency powered by MNovate',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased selection:bg-[#171717] selection:text-white bg-[#F4F4F5] text-[#171717]">
        <AgencyProvider>
          {children}
        </AgencyProvider>
      </body>
    </html>
  );
}

