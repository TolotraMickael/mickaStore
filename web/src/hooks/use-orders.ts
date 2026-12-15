import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getOrder,
  listAdminOrders,
  listMyOrders,
  refundOrder,
  setOrderProcessing,
  updateOrderStatus,
  validateOrder,
  createOrder,
  attachProof,
  type CreateOrderInput,
} from "@/lib/orders-api";
import { listWalletTransactions } from "@/lib/wallet-api";
import type { Order } from "@/types/orders";

export const orderKeys = {
  all: ["orders"] as const,
  mine: (userId: string) => [...orderKeys.all, "mine", userId] as const,
  detail: (id: string) => [...orderKeys.all, "detail", id] as const,
  admin: () => [...orderKeys.all, "admin"] as const,
  wallet: (userId: string) => ["wallet", userId] as const,
};

export function useMyOrders(userId?: string) {
  return useQuery({
    queryKey: orderKeys.mine(userId ?? "anonymous"),
    queryFn: () => listMyOrders(userId!),
    enabled: Boolean(userId),
  });
}

export function useOrder(orderId?: string, refetchMs?: number) {
  return useQuery({
    queryKey: orderKeys.detail(orderId ?? ""),
    queryFn: () => getOrder(orderId!),
    enabled: Boolean(orderId),
    ...(refetchMs ? { refetchInterval: refetchMs } : {}),
  });
}

export function useAdminOrders(enabled: boolean) {
  return useQuery({
    queryKey: orderKeys.admin(),
    queryFn: listAdminOrders,
    enabled,
  });
}

export function useWalletTransactions(userId?: string) {
  return useQuery({
    queryKey: orderKeys.wallet(userId ?? "anonymous"),
    queryFn: () => listWalletTransactions(userId!),
    enabled: Boolean(userId),
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOrderInput) => createOrder(input),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.mine(order.userId) });
      queryClient.invalidateQueries({ queryKey: orderKeys.admin() });
    },
  });
}

export function useAttachProof() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      order,
      values,
    }: {
      order: Order;
      values: Parameters<typeof attachProof>[1];
    }) => attachProof(order, values),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: orderKeys.detail(variables.order.id),
      });
      queryClient.invalidateQueries({
        queryKey: orderKeys.mine(variables.order.userId),
      });
      queryClient.invalidateQueries({ queryKey: orderKeys.admin() });
    },
  });
}

export function useValidateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      order,
      note,
    }: {
      order: Order;
      note?: string;
    }) => validateOrder(order, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      queryClient.invalidateQueries({ queryKey: ["wallet"] });
    },
  });
}

export function useRejectOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ order, note }: { order: Order; note?: string }) =>
      updateOrderStatus(order, "rejected", note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
  });
}

export function useRefundOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ order, note }: { order: Order; note?: string }) =>
      refundOrder(order, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      queryClient.invalidateQueries({ queryKey: ["wallet"] });
    },
  });
}

export function useProcessingOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (order: Order) => setOrderProcessing(order),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
  });
}
