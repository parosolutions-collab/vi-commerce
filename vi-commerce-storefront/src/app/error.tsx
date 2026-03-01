"use client"

import { Text } from "@medusajs/ui"

export default function Error({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex flex-col gap-4 items-center justify-center min-h-[calc(100vh-64px)]">
      <h1 className="text-2xl-semi text-ui-fg-base">Something went wrong</h1>
      <p className="text-small-regular text-ui-fg-base">
        An unexpected error occurred. Please try again.
      </p>
      <button
        onClick={reset}
        className="flex gap-x-1 items-center group"
      >
        <Text className="text-ui-fg-interactive">Try again</Text>
      </button>
    </div>
  )
}
