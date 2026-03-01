import { cookies as nextCookies } from "next/headers"
import TransferUrlCleanup from "@modules/order/components/transfer-url-cleanup"

export const metadata = {
  referrer: "no-referrer",
}

export default async function TransferPage({
  params,
}: {
  params: { countryCode: string; id: string; token: string }
}) {
  const { countryCode, id, token } = params
  const cookies = await nextCookies()

  cookies.set(`_medusa_transfer_${id}`, token, {
    maxAge: 60 * 30,
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NEXT_PUBLIC_BASE_URL?.startsWith("https://") ?? false,
    path: "/",
  })

  return <TransferUrlCleanup to={`/${countryCode}/order/${id}/transfer`} />
}
