import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { AuthProvider } from '@/contexts/AuthContext';
import { PermissionsProvider } from '@/contexts/PermissionsContext';
import { DataCacheProvider } from '@/contexts/DataCacheContext';
import { SWRProvider } from '@/lib/swr';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Educational ERP',
  description: 'Educational Institute Management System',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <SWRProvider>
          <AuthProvider>
            <PermissionsProvider>
              <DataCacheProvider>
                {children}
              </DataCacheProvider>
            </PermissionsProvider>
          </AuthProvider>
        </SWRProvider>
      </body>
    </html>
  );
}
