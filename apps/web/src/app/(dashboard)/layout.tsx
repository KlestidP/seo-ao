'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { getSupabaseBrowser } from '@/lib/supabase-browser';

const navItems = [
  { href: '/projects', label: 'Projects' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading, isDevMode } = useAuth();

  useEffect(() => {
    if (!loading && !isDevMode && !user) {
      router.replace('/login');
    }
  }, [loading, isDevMode, user, router]);

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center"><p className="text-sm text-gray-400">Loading...</p></div>;
  }

  if (!isDevMode && !user) {
    return null; // Redirect will happen via useEffect
  }

  async function handleLogout() {
    const supabase = getSupabaseBrowser();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push('/login');
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r border-gray-200 bg-white flex flex-col">
        <div className="p-5">
          <Link href="/" className="text-xl font-bold tracking-tight">
            SEO AO
          </Link>
        </div>
        <nav className="mt-2 flex flex-col gap-0.5 px-3 flex-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-gray-200 p-3">
          {isDevMode ? (
            <p className="px-3 py-1 text-xs text-gray-400">Dev Mode</p>
          ) : user ? (
            <div className="px-3 py-1">
              <p className="text-xs text-gray-500 truncate">{user.email}</p>
              <button onClick={handleLogout} className="mt-1 text-xs text-gray-400 hover:text-gray-700">Sign out</button>
            </div>
          ) : null}
        </div>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
