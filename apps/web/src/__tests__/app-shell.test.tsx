import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRole, type AuthUser } from '@ssm/shared-types';
import { AppShell } from '@/components/layout/app-shell';

const replaceMock = vi.fn();
let mockUser: AuthUser | null = null;
let mockLoading = false;

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ replace: replaceMock }),
}));

vi.mock('@/features/auth/use-auth', () => ({
  useCurrentUser: () => ({ data: mockUser, isLoading: mockLoading }),
  useLogoutMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

describe('AppShell', () => {
  beforeEach(() => {
    replaceMock.mockReset();
    mockLoading = false;
  });

  it('redirects unauthenticated users to /login while preserving child segment', async () => {
    mockUser = null;
    render(
      <AppShell>
        <div>Dashboard Child Content</div>
      </AppShell>,
    );

    expect(screen.getByText('Dashboard Child Content')).toBeInTheDocument();
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/login');
    });
  });

  it('renders role-aware navigation for ADMIN vs REQUESTER', () => {
    mockUser = {
      id: '1',
      uuid: 'admin-1',
      name: 'Admin User',
      email: 'admin@primateknik.demo',
      role: UserRole.ADMIN,
      teamId: null,
      isActive: true,
    };

    const { rerender } = render(
      <AppShell>
        <div>Body</div>
      </AppShell>,
    );
    expect(screen.getByRole('link', { name: 'Users' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Reports' })).toBeInTheDocument();
    expect(
      screen.getByText(/Service & Maintenance Operations Portal/i),
    ).toBeInTheDocument();

    mockUser = {
      ...mockUser,
      uuid: 'req-1',
      role: UserRole.REQUESTER,
    };
    rerender(
      <AppShell>
        <div>Body</div>
      </AppShell>,
    );
    expect(screen.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Requests' })).toBeInTheDocument();
  });
});
