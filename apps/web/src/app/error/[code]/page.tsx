import { notFound } from 'next/navigation';
import {
  SUPPORTED_ERROR_CODES,
  isSupportedErrorCode,
} from '@/components/errors/error-codes';
import { StatusFallbackView } from '@/components/errors/status-fallback-view';

export function generateStaticParams() {
  return SUPPORTED_ERROR_CODES.map((code) => ({
    code: String(code),
  }));
}

export default async function StatusErrorPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const parsedCode = Number(code);

  if (!Number.isInteger(parsedCode) || !isSupportedErrorCode(parsedCode)) {
    notFound();
  }

  return <StatusFallbackView code={parsedCode} />;
}
