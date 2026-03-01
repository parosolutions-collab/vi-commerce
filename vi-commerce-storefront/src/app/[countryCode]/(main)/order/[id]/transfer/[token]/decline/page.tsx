import { redirect } from "next/navigation"

export default async function TransferPage({
  params,
}: {
  params: { countryCode: string; id: string; token: string }
}) {
  const { countryCode, id } = params
  redirect(`/${countryCode}/order/${id}/transfer`)
}
