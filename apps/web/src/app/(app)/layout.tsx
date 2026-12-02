import { Suspense, type ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';

export default function ProtectedAppLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8fafc] p-6 text-sm text-slate-500">
          Loading workspace...
        </div>
      }
    >
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
