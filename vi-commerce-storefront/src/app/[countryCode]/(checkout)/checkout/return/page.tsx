"use client"

import { placeOrder } from "@lib/data/cart"
import { Heading, Text } from "@medusajs/ui"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"

export default function ReturnPage() {
  const searchParams = useSearchParams()
  const [error, setError] = useState<string | null>(null)
  const [timedOut, setTimedOut] = useState(false)
  const [retryToken, setRetryToken] = useState(0)
  const attemptedRef = useRef<string | null>(null)

  useEffect(() => {
    const paymentIntentStatus = searchParams.get("redirect_status")
    const paymentIntentId = searchParams.get("payment_intent")
    const attemptKey = `${paymentIntentStatus || "none"}-${paymentIntentId || "none"}-${retryToken}`
    let cancelled = false

    const wait = (ms: number) =>
      new Promise((resolve) => setTimeout(resolve, ms))

    const confirmOrderWithRetry = async () => {
      const retryDelaysMs = [200, 500, ...Array(10).fill(1000)]
      const maxAttempts = retryDelaysMs.length + 1

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (cancelled) return

        try {
          // placeOrder redirects on success; if payment is still settling we retry.
          await placeOrder()
        } catch (err: any) {
          const message = err?.message || ""
          const digest = err?.digest || ""

          if (
            message.includes("NEXT_REDIRECT") ||
            digest.includes("NEXT_REDIRECT")
          ) {
            return
          }

          if (attempt === maxAttempts - 1 && !cancelled) {
            setError(message || "Unable to confirm your order.")
            return
          }
        }

        if (attempt < retryDelaysMs.length) {
          await wait(retryDelaysMs[attempt])
        }
      }

      if (!cancelled) {
        setTimedOut(true)
      }
    }

    if (attemptedRef.current === attemptKey) return
    attemptedRef.current = attemptKey
    setError(null)
    setTimedOut(false)

    if (
      paymentIntentStatus === "succeeded" ||
      paymentIntentStatus === "requires_capture" ||
      paymentIntentStatus === "pending" ||
      paymentIntentStatus === "processing" ||
      paymentIntentStatus === null
    ) {
      confirmOrderWithRetry()
    } else if (paymentIntentStatus === "failed") {
      setError("Payment failed. Please try again.")
    } else if (paymentIntentStatus === "requires_action") {
      setError("Payment requires additional action. Please try again.")
    } else {
      setError("Unable to determine payment status. Please try again.")
    }

    return () => {
      cancelled = true
    }
  }, [searchParams, retryToken])

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] gap-4">
        <Heading level="h1" className="text-2xl">
          Payment Error
        </Heading>
        <Text className="text-ui-fg-subtle">{error}</Text>
        <Link
          href="/checkout?step=payment"
          className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
        >
          Back to checkout
        </Link>
      </div>
    )
  }

  if (timedOut) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] gap-4">
        <Heading level="h1" className="text-2xl">
          Confirmation still in progress
        </Heading>
        <Text className="text-ui-fg-subtle text-center max-w-lg">
          Your payment may still be processing. Please do not place another order to avoid duplicate charges.
        </Text>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setRetryToken((v) => v + 1)}
            className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
          >
            Refresh confirmation
          </button>
          <Link
            href="/account/orders"
            className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
          >
            Check my orders
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] gap-4">
      <Heading level="h1" className="text-2xl">
        Processing payment...
      </Heading>
      <Text className="text-ui-fg-subtle">
        Please wait while we confirm your order.
      </Text>
    </div>
  )
}
