import { Metadata } from "next"
import Script from "next/script"
import { redirect } from "next/navigation"

import { submitContactForm } from "@lib/data/contact"

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with us",
}

export default async function ContactPage({
  searchParams,
  params,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>
  params: Promise<{ countryCode: string }>
}) {
  const resolvedSearchParams = await searchParams
  const { countryCode } = await params
  const sent = resolvedSearchParams?.sent === "1"
  const error = resolvedSearchParams?.error === "1"
  const recaptchaSiteKey = process.env.RECAPTCHA_SITE_KEY || ""

  async function contactAction(formData: FormData) {
    "use server"
    const result = await submitContactForm(formData)

    if (result.ok) {
      redirect(`/${countryCode}/contact?sent=1`)
    }

    redirect(`/${countryCode}/contact?error=1`)
  }

  return (
    <div className="content-container py-12 small:py-16">
      {recaptchaSiteKey ? (
        <Script
          src="https://www.google.com/recaptcha/api.js"
          strategy="afterInteractive"
        />
      ) : null}

      <article className="mx-auto max-w-3xl">
        <h1 className="text-[2.3rem] font-black leading-tight text-[#105690]">
          Contact Us
        </h1>
        <p className="mt-2 text-[1.05rem] text-[#333]">
          We are here to help with product specifications, delivery questions,
          and order support.
        </p>

        <div className="mt-6 rounded-xl border border-ui-border-base bg-white p-5">
          <p className="text-[1.05rem] text-[#333]">
            Email:{" "}
            <a
              href="mailto:support@yourstore.com"
              className="text-[#105690] underline hover:text-[#0d4a78]"
            >
              support@yourstore.com
            </a>
          </p>
        </div>

        <form
          action={contactAction}
          className="mt-6 grid gap-3 rounded-xl border border-ui-border-base bg-white p-5"
        >
          <label className="flex flex-col gap-1 text-small-regular">
            Name
            <input
              type="text"
              name="name"
              required
              className="h-10 rounded-md border border-ui-border-base px-3"
            />
          </label>

          <label className="flex flex-col gap-1 text-small-regular">
            Email
            <input
              type="email"
              name="email"
              required
              className="h-10 rounded-md border border-ui-border-base px-3"
            />
          </label>

          <label className="flex flex-col gap-1 text-small-regular">
            Message
            <textarea
              name="message"
              required
              rows={6}
              className="rounded-md border border-ui-border-base p-3"
            />
          </label>

          {recaptchaSiteKey && (
            <div className="g-recaptcha" data-sitekey={recaptchaSiteKey} />
          )}

          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center rounded-md bg-[#105690] px-5 text-sm font-semibold text-white hover:bg-[#0d4a78]"
          >
            Send Message
          </button>

          {sent && (
            <p className="text-small-regular text-green-700">
              Message sent successfully.
            </p>
          )}
          {error && (
            <p className="text-small-regular text-red-700">
              Failed to send message. Please try again.
            </p>
          )}
        </form>
      </article>
    </div>
  )
}
