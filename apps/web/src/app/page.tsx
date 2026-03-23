'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useEffect } from 'react';

export default function HomePage() {
  const router = useRouter();
  const { loading, user, isDevMode } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (isDevMode || user) {
      router.replace('/projects');
    } else {
      router.replace('/login');
    }
  }, [loading, user, isDevMode, router]);

  return <div className="flex min-h-screen items-center justify-center"><p className="text-sm text-gray-400">Loading...</p></div>;
}
