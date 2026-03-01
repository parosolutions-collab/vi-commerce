"use server"

import { sdk } from "@lib/config"

export async function submitContactForm(formData: FormData) {
  const name = String(formData.get("name") || "").trim()
  const email = String(formData.get("email") || "").trim()
  const message = String(formData.get("message") || "").trim()
  const recaptchaResponse = String(
    formData.get("g-recaptcha-response") || ""
  ).trim()

  if (!name || !email || !message) {
    return { ok: false, error: "Please complete all fields." }
  }

  if (name.length > 255) {
    return { ok: false, error: "Name is too long." }
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { ok: false, error: "Please enter a valid email address." }
  }

  if (message.length > 5000) {
    return { ok: false, error: "Message is too long (max 5000 characters)." }
  }

  try {
    await sdk.client.fetch("/store/contact", {
      method: "POST",
      body: { name, email, message, recaptcha_response: recaptchaResponse },
      cache: "no-store",
    })

    return { ok: true, error: null }
  } catch (error: any) {
    const backendMessage = error?.message || error?.body?.message
    return {
      ok: false,
      error: backendMessage || "Unable to send message. Please try again.",
    }
  }
}
