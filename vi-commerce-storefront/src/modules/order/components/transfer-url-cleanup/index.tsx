"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

const TransferUrlCleanup = ({ to }: { to: string }) => {
  const router = useRouter()

  useEffect(() => {
    router.replace(to)
  }, [router, to])

  return null
}

export default TransferUrlCleanup
