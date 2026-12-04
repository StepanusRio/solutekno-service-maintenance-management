import { StatusFallbackView } from '@/components/errors/status-fallback-view';

export default function NotFoundPage() {
  return <StatusFallbackView code={404} />;
}
