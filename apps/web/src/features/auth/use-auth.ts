'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AuthLoginResponse, AuthUser } from '@ssm/shared-types';
import { apiClient, getApiErrorStatus } from '@/lib/api-client';

export const AUTH_ME_QUERY_KEY = ['auth', 'me'] as const;

export interface LoginPayload {
  email: string;
  password: string;
}

export function useCurrentUser() {
  return useQuery<AuthUser | null>({
    queryKey: AUTH_ME_QUERY_KEY,
    queryFn: async () => {
      try {
        const { data } = await apiClient.get<AuthUser>('/auth/me');
        return data;
      } catch (error) {
        if (getApiErrorStatus(error) === 401) {
          return null;
        }
        throw error;
      }
    },
    retry: false,
    staleTime: 60 * 1000,
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const { data } = await apiClient.post<AuthLoginResponse>(
        '/auth/login',
        payload,
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, data.user);
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['work-orders'] });
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await apiClient.post('/auth/logout');
    },
    onSettled: () => {
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, null);
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== 'auth',
      });
    },
  });
}
