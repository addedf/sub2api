import { apiClient } from './client'
import type {
  CheckoutInfoResponse,
  CreateOrderRequest,
  CreateOrderResult,
  PaginatedResponse,
  PaymentOrder,
} from '@/types/api'

export async function getCheckoutInfo(): Promise<CheckoutInfoResponse> {
  const { data } = await apiClient.get<CheckoutInfoResponse>('/payment/checkout-info')
  return data
}

export async function createOrder(payload: CreateOrderRequest): Promise<CreateOrderResult> {
  const { data } = await apiClient.post<CreateOrderResult>('/payment/orders', {
    ...payload,
    is_mobile: true,
  })
  return data
}

export async function getMyOrders(params?: {
  page?: number
  page_size?: number
  status?: string
}): Promise<PaginatedResponse<PaymentOrder>> {
  const { data } = await apiClient.get<PaginatedResponse<PaymentOrder>>('/payment/orders/my', {
    params: { page: 1, page_size: 20, ...params },
  })
  return data
}

export async function verifyOrder(outTradeNo: string): Promise<PaymentOrder> {
  const { data } = await apiClient.post<PaymentOrder>('/payment/orders/verify', {
    out_trade_no: outTradeNo,
  })
  return data
}

export const paymentAPI = {
  getCheckoutInfo,
  createOrder,
  getMyOrders,
  verifyOrder,
}
