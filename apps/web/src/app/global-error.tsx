'use client';

import { StatusFallbackView } from '@/components/errors/status-fallback-view';

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-[#f8fafc] text-slate-900 antialiased">
        <StatusFallbackView code={500} onRetry={reset} />
      </body>
    </html>
  );
}
