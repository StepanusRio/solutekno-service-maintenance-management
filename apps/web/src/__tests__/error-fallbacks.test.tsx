import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  SUPPORTED_ERROR_CODES,
  StatusFallbackView,
} from '@/components/errors/status-fallback-view';
import { ErrorState } from '@/components/ui/primitives';

describe('StatusFallbackView', () => {
  it.each(SUPPORTED_ERROR_CODES)(
    'renders production fallback page for HTTP %s',
    (code) => {
      render(<StatusFallbackView code={code} />);
      expect(screen.getByText(`HTTP ${code}`)).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: /back to dashboard/i }),
      ).toHaveAttribute('href', '/dashboard');
    },
  );

  it('shows Sign In CTA for HTTP 401', () => {
    render(<StatusFallbackView code={401} />);
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute(
      'href',
      '/login',
    );
  });

  it('invokes onRetry callback for retryable statuses (429, 500, 502)', () => {
    const onRetry = vi.fn();
    render(<StatusFallbackView code={502} onRetry={onRetry} />);

    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('ErrorState statusCode integration', () => {
  it('renders Sign In action on 401 and rate-limit title on 429', () => {
    const { rerender } = render(
      <ErrorState statusCode={401} message="Session expired." />,
    );
    expect(screen.getByText('Session Expired (401)')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute(
      'href',
      '/login',
    );

    rerender(
      <ErrorState
        statusCode={429}
        message="Slow down."
        onRetry={() => undefined}
      />,
    );
    expect(screen.getByText('Too Many Requests (429)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });
});
