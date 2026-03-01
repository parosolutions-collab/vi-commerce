import { Metadata } from "next"

import { getStoreInfo } from "@lib/data/store"
import LoginTemplate from "@modules/account/templates/login-template"

export async function generateMetadata(): Promise<Metadata> {
  const storeInfo = await getStoreInfo()
  return {
    title: "Sign in",
    description: `Sign in to your ${storeInfo.name} account.`,
  }
}

export default function Login() {
  return <LoginTemplate />
}
