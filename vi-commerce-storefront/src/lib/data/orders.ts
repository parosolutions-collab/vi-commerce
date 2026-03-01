"use server"

import { sdk } from "@lib/config"
import medusaError from "@lib/util/medusa-error"
import { getAuthHeaders, getCacheOptions } from "./cookies"
import { HttpTypes } from "@medusajs/types"
import { cookies as nextCookies } from "next/headers"

const clearTransferTokenCookie = async (id: string) => {
  const cookies = await nextCookies()
  cookies.set(`_medusa_transfer_${id}`, "", {
    maxAge: -1,
    path: "/",
  })
}

export const retrieveOrder = async (id: string) => {
  const authHeaders = await getAuthHeaders()
  const isAuthenticated = "authorization" in authHeaders
  const headers = {
    ...authHeaders,
  }

  const next = isAuthenticated ? undefined : await getCacheOptions("orders")

  return sdk.client
    .fetch<HttpTypes.StoreOrderResponse>(`/store/orders/${id}`, {
      method: "GET",
      query: {
        fields:
          "*payment_collections.payments,*items,*items.metadata,*items.variant,*items.product",
      },
      headers,
      next,
      cache: isAuthenticated ? "no-store" : "force-cache",
    })
    .then(({ order }) => order)
    .catch((err) => medusaError(err))
}

export const listOrders = async (
  limit: number = 10,
  offset: number = 0,
  filters?: Record<string, any>
) => {
  const authHeaders = await getAuthHeaders()
  const isAuthenticated = "authorization" in authHeaders
  const headers = {
    ...authHeaders,
  }

  const next = isAuthenticated ? undefined : await getCacheOptions("orders")

  return sdk.client
    .fetch<HttpTypes.StoreOrderListResponse>(`/store/orders`, {
      method: "GET",
      query: {
        limit,
        offset,
        order: "-created_at",
        fields: "*items,+items.metadata,*items.variant,*items.product",
        ...filters,
      },
      headers,
      next,
      cache: isAuthenticated ? "no-store" : "force-cache",
    })
    .then(({ orders }) => orders)
    .catch((err) => medusaError(err))
}

export const createTransferRequest = async (
  state: {
    success: boolean
    error: string | null
    order: HttpTypes.StoreOrder | null
  },
  formData: FormData
): Promise<{
  success: boolean
  error: string | null
  order: HttpTypes.StoreOrder | null
}> => {
  const id = formData.get("order_id") as string

  if (!id) {
    return { success: false, error: "Order ID is required", order: null }
  }

  const headers = await getAuthHeaders()

  return await sdk.store.order
    .requestTransfer(
      id,
      {},
      {
        fields: "id, email",
      },
      headers
    )
    .then(({ order }) => ({ success: true, error: null, order }))
    .catch((err) => {
      console.error("[storefront] request transfer error:", err)
      return { success: false, error: "Failed to request transfer. Please try again.", order: null }
    })
}

export const acceptTransferRequest = async (id: string, token: string) => {
  const headers = await getAuthHeaders()

  return await sdk.store.order
    .acceptTransfer(id, { token }, {}, headers)
    .then(async ({ order }) => {
      await clearTransferTokenCookie(id)
      return { success: true, error: null, order }
    })
    .catch((err) => {
      console.error("[storefront] accept transfer error:", err)
      return { success: false, error: "Failed to accept transfer. Please try again.", order: null }
    })
}

export const declineTransferRequest = async (id: string, token: string) => {
  const headers = await getAuthHeaders()

  return await sdk.store.order
    .declineTransfer(id, { token }, {}, headers)
    .then(async ({ order }) => {
      await clearTransferTokenCookie(id)
      return { success: true, error: null, order }
    })
    .catch((err) => {
      console.error("[storefront] decline transfer error:", err)
      return { success: false, error: "Failed to decline transfer. Please try again.", order: null }
    })
}
