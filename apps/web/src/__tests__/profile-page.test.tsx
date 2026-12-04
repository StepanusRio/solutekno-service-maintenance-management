import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRole } from '@ssm/shared-types';
import ProfilePage from '@/app/(app)/profile/page';

const postMock = vi.fn();
const notifySuccessMock = vi.fn();
const notifyErrorMock = vi.fn();

vi.mock('@/lib/api-client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api-client')>(
    '@/lib/api-client',
  );
  return {
    ...actual,
    apiClient: {
      post: (...args: unknown[]) => postMock(...args),
    },
  };
});

vi.mock('@/features/auth/use-auth', async () => {
  const actual = await vi.importActual<typeof import('@/features/auth/use-auth')>(
    '@/features/auth/use-auth',
  );
  return {
    ...actual,
    useCurrentUser: () => ({
      data: {
        id: '5',
        uuid: 'tech-5',
        name: 'Budi Santoso',
        email: 'budi@primateknik.demo',
        role: UserRole.TECHNICIAN,
        teamId: '1',
        isActive: true,
      },
      isLoading: false,
    }),
  };
});

vi.mock('@/components/providers', () => ({
  useToast: () => ({
    notifySuccess: notifySuccessMock,
    notifyError: notifyErrorMock,
  }),
}));

function renderProfile() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ProfilePage />
    </QueryClientProvider>,
  );
}

describe('ProfilePage', () => {
  beforeEach(() => {
    postMock.mockReset();
    notifySuccessMock.mockReset();
    notifyErrorMock.mockReset();
  });

  it('renders user account details and rejects mismatched confirmation password', async () => {
    renderProfile();

    expect(screen.getByText('Budi Santoso')).toBeInTheDocument();
    expect(screen.getByText('budi@primateknik.demo')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Current Password'), {
      target: { value: 'OldPassword123!' },
    });
    fireEvent.change(screen.getByLabelText('New Password'), {
      target: { value: 'NewPassword456!' },
    });
    fireEvent.change(screen.getByLabelText('Confirm New Password'), {
      target: { value: 'DifferentPass789!' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'New password and confirmation do not match.',
      );
    });
    expect(postMock).not.toHaveBeenCalled();
  });

  it('submits change-password request and resets fields on success', async () => {
    postMock.mockResolvedValue({ data: { message: 'Password updated successfully' } });
    renderProfile();

    fireEvent.change(screen.getByLabelText('Current Password'), {
      target: { value: 'OldPassword123!' },
    });
    fireEvent.change(screen.getByLabelText('New Password'), {
      target: { value: 'NewPassword456!' },
    });
    fireEvent.change(screen.getByLabelText('Confirm New Password'), {
      target: { value: 'NewPassword456!' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));

    await waitFor(() => {
      expect(postMock).toHaveBeenCalledWith('/auth/change-password', {
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword456!',
      });
    });
    expect(notifySuccessMock).toHaveBeenCalledWith(
      'Password updated successfully.',
    );
    expect(screen.getByLabelText('Current Password')).toHaveValue('');
  });
});
