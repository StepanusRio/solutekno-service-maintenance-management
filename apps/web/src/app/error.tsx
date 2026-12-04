'use client';

import { useEffect } from 'react';
import { StatusFallbackView } from '@/components/errors/status-fallback-view';

export default function AppErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      console.error('Unhandled application error:', error);
    }
  }, [error]);

  return <StatusFallbackView code={500} onRetry={reset} />;
}
