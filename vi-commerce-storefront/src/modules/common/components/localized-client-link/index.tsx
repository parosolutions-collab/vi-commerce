"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import React from "react"

const SINGLE_COUNTRY_CODE = (
  process.env.NEXT_PUBLIC_SINGLE_COUNTRY_CODE || "gb"
).toLowerCase()

/**
 * Use this component to create a Next.js `<Link />` that persists the current country code in the url,
 * without having to explicitly pass it as a prop.
 */
const LocalizedClientLink = ({
  children,
  href,
  ...props
}: {
  children?: React.ReactNode
  href: string
  className?: string
  onClick?: () => void
  passHref?: true
  [x: string]: any
}) => {
  const { countryCode } = useParams()
  const normalizedHref = href.startsWith("/") ? href : `/${href}`

  // In single-country mode we keep canonical URLs without a country prefix.
  if (SINGLE_COUNTRY_CODE) {
    if (normalizedHref === `/${SINGLE_COUNTRY_CODE}`) {
      return (
        <Link href="/" {...props}>
          {children}
        </Link>
      )
    }

    if (normalizedHref.startsWith(`/${SINGLE_COUNTRY_CODE}/`)) {
      const stripped = normalizedHref.slice(SINGLE_COUNTRY_CODE.length + 1)
      return (
        <Link href={stripped || "/"} {...props}>
          {children}
        </Link>
      )
    }

    return (
      <Link href={normalizedHref} {...props}>
        {children}
      </Link>
    )
  }

  return (
    <Link href={`/${countryCode}${normalizedHref}`} {...props}>
      {children}
    </Link>
  )
}

export default LocalizedClientLink
