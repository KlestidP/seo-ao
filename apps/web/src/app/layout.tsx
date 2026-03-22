import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SEO AO — AI-Powered SEO Platform',
  description: 'Manage SEO projects, analyze pages, cluster keywords, and generate content briefs.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        {children}
      </body>
    </html>
  );
}
