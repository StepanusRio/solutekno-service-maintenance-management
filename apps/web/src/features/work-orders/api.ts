'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AssetSummary,
  CategorySummary,
  PaginatedResponse,
  TeamSummary,
  UserSummary,
  WorkOrderActivityItem,
  WorkOrderPriority,
  WorkOrderStatus,
  WorkOrderSummary,
} from '@ssm/shared-types';
import { apiClient } from '@/lib/api-client';

export interface WorkOrderListParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  status?: WorkOrderStatus | '';
  priority?: WorkOrderPriority | '';
  categoryUuid?: string;
  assigneeUuid?: string;
  teamUuid?: string;
  assetUuid?: string;
  overdue?: boolean;
}

export interface CreateWorkOrderPayload {
  subject: string;
  description: string;
  categoryUuid: string;
  priority?: WorkOrderPriority;
  assetUuid?: string;
  dueDate?: string;
}

export interface UpdateWorkOrderPayload {
  subject?: string;
  description?: string;
  categoryUuid?: string;
  priority?: WorkOrderPriority;
  assetUuid?: string | null;
  dueDate?: string | null;
}

export interface AssignWorkOrderPayload {
  assigneeUuid?: string | null;
  teamUuid?: string | null;
  note?: string;
}

export interface TransitionWorkOrderPayload {
  status: WorkOrderStatus;
  resolutionSummary?: string;
  reason?: string;
}

export function useWorkOrdersQuery(params: WorkOrderListParams) {
  return useQuery<PaginatedResponse<WorkOrderSummary>>({
    queryKey: ['work-orders', params],
    queryFn: async () => {
      const query: Record<string, string | number | boolean> = {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
      };
      if (params.search) query.search = params.search;
      if (params.sortBy) query.sortBy = params.sortBy;
      if (params.sortOrder) query.sortOrder = params.sortOrder;
      if (params.status) query.status = params.status;
      if (params.priority) query.priority = params.priority;
      if (params.categoryUuid) query.categoryUuid = params.categoryUuid;
      if (params.assigneeUuid) query.assigneeUuid = params.assigneeUuid;
      if (params.teamUuid) query.teamUuid = params.teamUuid;
      if (params.assetUuid) query.assetUuid = params.assetUuid;
      if (params.overdue) query.overdue = true;

      const { data } = await apiClient.get<PaginatedResponse<WorkOrderSummary>>(
        '/work-orders',
        { params: query },
      );
      return data;
    },
  });
}

export function useWorkOrderDetailQuery(uuid: string) {
  return useQuery<WorkOrderSummary>({
    queryKey: ['work-order', uuid],
    queryFn: async () => {
      const { data } = await apiClient.get<WorkOrderSummary>(
        `/work-orders/${uuid}`,
      );
      return data;
    },
    enabled: Boolean(uuid),
  });
}

export function useWorkOrderActivitiesQuery(uuid: string) {
  return useQuery<WorkOrderActivityItem[]>({
    queryKey: ['work-order-activities', uuid],
    queryFn: async () => {
      const { data } = await apiClient.get<WorkOrderActivityItem[]>(
        `/work-orders/${uuid}/activities`,
      );
      return data;
    },
    enabled: Boolean(uuid),
  });
}

export function useCategoriesListQuery() {
  return useQuery<CategorySummary[]>({
    queryKey: ['categories', 'all'],
    queryFn: async () => {
      const { data } = await apiClient.get<PaginatedResponse<CategorySummary>>(
        '/categories',
        { params: { limit: 100 } },
      );
      return data.data;
    },
  });
}

export function useAssetsListQuery() {
  return useQuery<AssetSummary[]>({
    queryKey: ['assets', 'all'],
    queryFn: async () => {
      const { data } = await apiClient.get<PaginatedResponse<AssetSummary>>(
        '/assets',
        { params: { limit: 100 } },
      );
      return data.data;
    },
  });
}

export function useTeamsListQuery(enabled = true) {
  return useQuery<TeamSummary[]>({
    queryKey: ['teams', 'all'],
    queryFn: async () => {
      const { data } = await apiClient.get<PaginatedResponse<TeamSummary>>(
        '/teams',
        { params: { limit: 100 } },
      );
      return data.data;
    },
    enabled,
  });
}

export function useUsersListQuery(enabled = true) {
  return useQuery<UserSummary[]>({
    queryKey: ['users', 'all'],
    queryFn: async () => {
      const { data } = await apiClient.get<PaginatedResponse<UserSummary>>(
        '/users',
        { params: { limit: 100 } },
      );
      return data.data;
    },
    enabled,
  });
}

function useInvalidateWorkOrderCache() {
  const queryClient = useQueryClient();
  return (uuid?: string) => {
    void queryClient.invalidateQueries({ queryKey: ['work-orders'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    if (uuid) {
      void queryClient.invalidateQueries({ queryKey: ['work-order', uuid] });
      void queryClient.invalidateQueries({
        queryKey: ['work-order-activities', uuid],
      });
    }
  };
}

export function useCreateWorkOrderMutation() {
  const invalidate = useInvalidateWorkOrderCache();
  return useMutation({
    mutationFn: async (payload: CreateWorkOrderPayload) => {
      const { data } = await apiClient.post<WorkOrderSummary>(
        '/work-orders',
        payload,
      );
      return data;
    },
    onSuccess: (created) => invalidate(created.uuid),
  });
}

export function useUpdateWorkOrderMutation(uuid: string) {
  const invalidate = useInvalidateWorkOrderCache();
  return useMutation({
    mutationFn: async (payload: UpdateWorkOrderPayload) => {
      const { data } = await apiClient.patch<WorkOrderSummary>(
        `/work-orders/${uuid}`,
        payload,
      );
      return data;
    },
    onSuccess: () => invalidate(uuid),
  });
}

export function useAssignWorkOrderMutation(uuid: string) {
  const invalidate = useInvalidateWorkOrderCache();
  return useMutation({
    mutationFn: async (payload: AssignWorkOrderPayload) => {
      const { data } = await apiClient.post<WorkOrderSummary>(
        `/work-orders/${uuid}/assign`,
        payload,
      );
      return data;
    },
    onSuccess: () => invalidate(uuid),
  });
}

export function useTransitionWorkOrderMutation(uuid: string) {
  const invalidate = useInvalidateWorkOrderCache();
  return useMutation({
    mutationFn: async (payload: TransitionWorkOrderPayload) => {
      const { data } = await apiClient.post<WorkOrderSummary>(
        `/work-orders/${uuid}/transitions`,
        payload,
      );
      return data;
    },
    onSuccess: () => invalidate(uuid),
  });
}

export function useAddWorkOrderNoteMutation(uuid: string) {
  const invalidate = useInvalidateWorkOrderCache();
  return useMutation({
    mutationFn: async (description: string) => {
      const { data } = await apiClient.post<WorkOrderActivityItem>(
        `/work-orders/${uuid}/activities`,
        { description },
      );
      return data;
    },
    onSuccess: () => invalidate(uuid),
  });
}
