import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkOrderPriority, WorkOrderStatus } from '@ssm/shared-types';
import WorkOrdersPage from '@/app/(app)/work-orders/page';

let currentSearch = 'status=OPEN';
const replaceMock = vi.fn();
const useWorkOrdersQueryMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(currentSearch),
}));

vi.mock('@/features/work-orders/api', () => ({
  useCategoriesListQuery: () => ({ data: [], isLoading: false }),
  useWorkOrdersQuery: (params: unknown) => {
    useWorkOrdersQueryMock(params);
    return {
      data: {
        data: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };
  },
}));

vi.mock('@/features/work-orders/create-work-order-modal', () => ({
  CreateWorkOrderModal: () => null,
}));

describe('WorkOrdersPage searchParams sync', () => {
  beforeEach(() => {
    replaceMock.mockReset();
    useWorkOrdersQueryMock.mockReset();
    currentSearch = 'status=OPEN';
  });

  it('re-syncs active filters when searchParams change across navigations', async () => {
    const queryClient = new QueryClient();
    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <WorkOrdersPage />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(useWorkOrdersQueryMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          status: WorkOrderStatus.OPEN,
          priority: '',
        }),
      );
    });

    currentSearch = 'priority=HIGH';
    rerender(
      <QueryClientProvider client={queryClient}>
        <WorkOrdersPage />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(useWorkOrdersQueryMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          status: '',
          priority: WorkOrderPriority.HIGH,
        }),
      );
    });
  });
});
