"use client"

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en" data-mode="light">
      <body>
        <div className="flex flex-col gap-4 items-center justify-center min-h-screen">
          <h1 className="text-2xl font-semibold">Something went wrong</h1>
          <p>An unexpected error occurred. Please try again.</p>
          <button
            onClick={reset}
            className="underline"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
