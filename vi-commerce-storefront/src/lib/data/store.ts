"use server"

import { sdk } from "@lib/config"
import { unstable_cache } from "next/cache"

const getCachedStoreInfo = unstable_cache(
  async () =>
    sdk.client
      .fetch<{ store: { name: string } }>(`/store/store-info`, {
        method: "GET",
        cache: "force-cache",
      })
      .then(({ store }) => store)
      .catch(() => ({ name: "Store" })),
  ["store-info"],
  {
    revalidate: 60 * 60,
    tags: ["store-info"],
  }
)

export const getStoreInfo = async () => getCachedStoreInfo()
