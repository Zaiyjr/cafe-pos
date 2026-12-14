'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  api,
  queryKeys,
  type OrderDetail,
  type OrderFilters,
  type OrdersPage,
} from '@/lib/api';
import { useToastStore } from '@/store/useToastStore';

const PAGE_SIZE = 20;

function buildQuery(filters: OrderFilters): string {
  const params = new URLSearchParams();
  params.set('page', String(filters.page));
  params.set('pageSize', String(filters.pageSize));
  if (filters.status) params.set('status', filters.status);
  if (filters.paymentMethod) params.set('paymentMethod', filters.paymentMethod);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  if (filters.q) params.set('q', filters.q);
  return params.toString();
}

export function useOrders(filters: OrderFilters) {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const ordersQuery = useQuery({
    queryKey: queryKeys.orders(filters),
    queryFn: () => api.get<OrdersPage>(`/api/orders?${buildQuery(filters)}`),
    placeholderData: (previous) => previous,
  });

  const detailQuery = useQuery({
    queryKey: queryKeys.order(selectedOrderId ?? ''),
    queryFn: () => api.get<OrderDetail>(`/api/orders/${selectedOrderId}`),
    enabled: !!selectedOrderId,
  });

  const voidMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api.post<{ success: boolean; order: OrderDetail }>(`/api/orders/${id}/void`, { reason }),
    onSuccess: async (result, variables) => {
      queryClient.setQueryData(queryKeys.order(variables.id), result.order);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['stats'] }),
      ]);
    },
  });

  const voidOrder = async (id: string, reason: string): Promise<boolean> => {
    try {
      await voidMutation.mutateAsync({ id, reason });
      pushToast('ຍົກເລີກບິນສຳເລັດ!', 'success');
      return true;
    } catch (error) {
      pushToast(error instanceof Error ? error.message : 'ຍົກເລີກບິນບໍ່ສຳເລັດ', 'error');
      return false;
    }
  };

  return {
    orders: ordersQuery.data?.data ?? [],
    meta: ordersQuery.data?.meta ?? { page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 0 },
    isLoading: ordersQuery.isLoading,
    isFetching: ordersQuery.isFetching,
    error: ordersQuery.error instanceof Error ? ordersQuery.error.message : null,
    refetch: ordersQuery.refetch,
    selectedOrderId,
    openDetail: setSelectedOrderId,
    closeDetail: () => setSelectedOrderId(null),
    detail: detailQuery.data ?? null,
    isDetailLoading: detailQuery.isLoading,
    voidOrder,
    isVoiding: voidMutation.isPending,
    pageSize: PAGE_SIZE,
  };
}
