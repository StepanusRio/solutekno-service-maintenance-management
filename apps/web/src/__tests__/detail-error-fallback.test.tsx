import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { AxiosError, AxiosHeaders } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isValidUuid } from '@/components/errors/error-codes';
import WorkOrderDetailPage from '@/app/(app)/work-orders/[id]/page';

let currentId = 'invalid-id';
const notFoundMock = vi.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});
let detailState: {
  data: unknown;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: ReturnType<typeof vi.fn>;
};

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: currentId }),
  notFound: () => notFoundMock(),
}));

vi.mock('@/features/auth/use-auth', () => ({
  useCurrentUser: () => ({ data: null, isLoading: false }),
}));

vi.mock('@/components/providers', () => ({
  useToast: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }),
}));

vi.mock('@/features/work-orders/api', () => ({
  useWorkOrderDetailQuery: () => detailState,
  useWorkOrderActivitiesQuery: () => ({ data: [], isLoading: false, isError: false }),
  useCategoriesListQuery: () => ({ data: [] }),
  useAssetsListQuery: () => ({ data: [] }),
  useTeamsListQuery: () => ({ data: [] }),
  useUsersListQuery: () => ({ data: [] }),
  useAssignWorkOrderMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useTransitionWorkOrderMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateWorkOrderMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useAddWorkOrderNoteMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

function renderDetail() {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <WorkOrderDetailPage />
    </QueryClientProvider>,
  );
}

describe('WorkOrderDetailPage error fallbacks', () => {
  beforeEach(() => {
    notFoundMock.mockClear();
    currentId = 'invalid-id';
    detailState = {
      data: undefined,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    };
  });

  it('validates UUID format accurately', () => {
    expect(isValidUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isValidUuid('not-a-uuid')).toBe(false);
    expect(isValidUuid(undefined)).toBe(false);
  });

  it('calls notFound() immediately when [id] is not a valid UUID', () => {
    currentId = 'not-a-uuid';
    expect(() => renderDetail()).toThrow('NEXT_NOT_FOUND');
    expect(notFoundMock).toHaveBeenCalled();
  });

  it('calls notFound() when API returns 404 for a valid UUID', () => {
    currentId = '550e8400-e29b-41d4-a716-446655440000';
    detailState = {
      data: undefined,
      isLoading: false,
      isError: true,
      error: new AxiosError('Not Found', 'ERR_BAD_REQUEST', undefined, undefined, {
        status: 404,
        statusText: 'Not Found',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { message: 'Work order not found' },
      }),
      refetch: vi.fn(),
    };

    expect(() => renderDetail()).toThrow('NEXT_NOT_FOUND');
    expect(notFoundMock).toHaveBeenCalled();
  });

  it('renders HTTP 403 StatusFallbackView when API returns 403', () => {
    currentId = '550e8400-e29b-41d4-a716-446655440000';
    detailState = {
      data: undefined,
      isLoading: false,
      isError: true,
      error: new AxiosError('Forbidden', 'ERR_BAD_REQUEST', undefined, undefined, {
        status: 403,
        statusText: 'Forbidden',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { message: 'Forbidden' },
      }),
      refetch: vi.fn(),
    };

    renderDetail();
    expect(screen.getByText('HTTP 403')).toBeInTheDocument();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
  });
});
