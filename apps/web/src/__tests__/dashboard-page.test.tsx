import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AssetCondition, UserRole, WorkOrderStatus } from '@ssm/shared-types';
import DashboardPage from '@/app/(app)/dashboard/page';

const getMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/dashboard',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/api-client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api-client')>(
    '@/lib/api-client',
  );
  return {
    ...actual,
    apiClient: {
      get: (...args: unknown[]) => getMock(...args),
    },
  };
});

vi.mock('@/features/auth/use-auth', () => ({
  useCurrentUser: () => ({
    data: {
      id: '1',
      uuid: 'admin-1',
      name: 'Admin',
      email: 'admin@primateknik.demo',
      role: UserRole.ADMIN,
      teamId: null,
      isActive: true,
    },
    isLoading: false,
  }),
}));

vi.mock('@/features/work-orders/api', () => ({
  useTeamsListQuery: () => ({ data: [] }),
  useUsersListQuery: () => ({ data: [] }),
}));

function renderDashboard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <DashboardPage />
    </QueryClientProvider>,
  );
}

describe('DashboardPage', () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it('renders KPI cards including Completion Rate, Cancelled Rate, Response & Resolution Time', async () => {
    getMock.mockImplementation((url: string) => {
      if (url === '/dashboard/summary') {
        return Promise.resolve({
          data: {
            meta: {
              timezone: 'Asia/Jakarta',
              generatedAt: '2026-12-03T00:00:00.000Z',
              startDate: null,
              endDate: null,
              appliedFilters: {
                teamUuid: null,
                technicianUuid: null,
                priority: null,
                status: null,
              },
            },
            kpis: {
              total: 10,
              open: 2,
              activeBacklog: 5,
              inProgress: 1,
              overdue: 1,
              resolved: 3,
              closed: 1,
              cancelled: 1,
              completionRate: {
                rate: 40,
                numerator: 4,
                denominator: 10,
                cohortLabel: 'Cohort',
              },
              cancelledRate: {
                rate: 10,
                numerator: 1,
                denominator: 10,
                cohortLabel: 'Cancelled',
              },
              averageResponseTime: {
                minutes: 25.5,
                sampleCount: 4,
                definition: 'OPEN -> IN_PROGRESS',
              },
              averageResolutionTime: {
                minutes: 90,
                sampleCount: 4,
                definition: 'IN_PROGRESS -> RESOLVED',
              },
            },
            byStatus: [
              { key: WorkOrderStatus.OPEN, label: 'OPEN', count: 2 },
            ],
            byPriority: [],
            byCategory: [],
            assetConditions: [
              {
                key: AssetCondition.OPERATIONAL,
                label: 'OPERATIONAL',
                count: 5,
              },
            ],
            recentWorkOrders: [],
          },
        });
      }
      if (url === '/dashboard/work-order-trends') {
        return Promise.resolve({
          data: {
            meta: { timezone: 'Asia/Jakarta' },
            interval: 'day',
            points: [],
          },
        });
      }
      if (url === '/dashboard/backlog') {
        return Promise.resolve({
          data: {
            asOf: '2026-12-03T00:00:00.000Z',
            timezone: 'Asia/Jakarta',
            summary: {
              totalActiveBacklog: 5,
              overdueCount: 1,
              byAgingBucket: [
                { bucket: '0-1d', label: '0–1 days', count: 5 },
              ],
            },
            items: {
              data: [],
              meta: { page: 1, limit: 8, total: 0, totalPages: 0 },
            },
          },
        });
      }
      return Promise.resolve({
        data: {
          timezone: 'Asia/Jakarta',
          generatedAt: '2026-12-03T00:00:00.000Z',
          totalAssets: 5,
          byCondition: [
            {
              key: AssetCondition.OPERATIONAL,
              label: 'OPERATIONAL',
              count: 5,
              percentage: 100,
            },
          ],
          topAssets: [],
        },
      });
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('40%')).toBeInTheDocument();
      expect(screen.getByText('10%')).toBeInTheDocument();
      expect(screen.getByText('25.5 min')).toBeInTheDocument();
      expect(screen.getByText('90 min')).toBeInTheDocument();
    });
  });

  it('renders error state with retry button when summary fails', async () => {
    getMock.mockRejectedValue(new Error('Network error'));
    renderDashboard();

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });
});
