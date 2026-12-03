import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LoginPage from '@/app/(auth)/login/page';

const replaceMock = vi.fn();
const mutateAsyncMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

let mockLoginError: Error | null = null;

vi.mock('@/features/auth/use-auth', () => ({
  useCurrentUser: () => ({ data: null, isLoading: false }),
  useLoginMutation: () => ({
    mutateAsync: mutateAsyncMock,
    isPending: false,
    get isError() {
      return Boolean(mockLoginError);
    },
    get error() {
      return mockLoginError;
    },
  }),
}));

function renderLogin() {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <LoginPage />
    </QueryClientProvider>,
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    replaceMock.mockReset();
    mutateAsyncMock.mockReset();
    mockLoginError = null;
  });

  it('validates empty email and password before submitting', async () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: /sign in to portal/i }));

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/password is required/i)).toBeInTheDocument();
    expect(mutateAsyncMock).not.toHaveBeenCalled();
  });

  it('quick-fills demo credentials and submits to /dashboard', async () => {
    mutateAsyncMock.mockResolvedValueOnce({ accessToken: 'tok' });
    renderLogin();

    fireEvent.click(screen.getByRole('button', { name: /^Admin/i }));
    expect(screen.getByLabelText(/email address/i)).toHaveValue('admin@primateknik.demo');

    fireEvent.click(screen.getByRole('button', { name: /sign in to portal/i }));
    await waitFor(() => {
      expect(mutateAsyncMock).toHaveBeenCalledWith({
        email: 'admin@primateknik.demo',
        password: 'DemoPassword123!',
      });
      expect(replaceMock).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('renders error alert when login fails', () => {
    mockLoginError = new Error('Invalid email or password.');
    renderLogin();
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');
  });
});
