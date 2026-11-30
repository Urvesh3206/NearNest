"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/providers/AuthProvider';
import { getRoleProfileRoute } from '@/lib/roleRoutes';

export default function ProfileRedirectPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const targetRoute = getRoleProfileRoute(user?.role);
    router.replace(targetRoute);
  }, [user, loading, router]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-center">
      <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      <p className="text-sm font-medium text-text-secondary">
        Loading your role-specific profile...
      </p>
    </div>
  );
}
