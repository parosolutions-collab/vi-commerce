import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"

type ContactBody = {
  name?: string
  email?: string
  message?: string
  recaptcha_response?: string
}

const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

// Simple in-memory rate limiter: max 5 submissions per IP per 15 minutes
// Only used as fallback when reCAPTCHA is not configured
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000
const RATE_LIMIT_MAX = 5
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()
let cleanupStarted = false

function startCleanupIfNeeded() {
  if (cleanupStarted) return
  cleanupStarted = true
  setInterval(() => {
    const now = Date.now()
    for (const [ip, entry] of rateLimitMap) {
      if (now > entry.resetAt) {
        rateLimitMap.delete(ip)
      }
    }
  }, RATE_LIMIT_WINDOW_MS)
}

function isRateLimited(ip: string): boolean {
  startCleanupIfNeeded()
  const now = Date.now()
  const entry = rateLimitMap.get(ip)

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return false
  }

  entry.count++
  return entry.count > RATE_LIMIT_MAX
}

export async function POST(
  req: MedusaRequest<ContactBody>,
  res: MedusaResponse
) {
  const body = req.body || {}
  const name = String(body.name || "").trim()
  const email = String(body.email || "").trim()
  const message = String(body.message || "").trim()
  const recaptchaResponse = String(body.recaptcha_response || "").trim()

  if (!name || !email || !message) {
    return res
      .status(400)
      .json({ message: "name, email and message are required." })
  }

  if (name.length > 255 || email.length > 255 || message.length > 5000) {
    return res.status(400).json({ message: "Input exceeds maximum length." })
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ message: "Invalid email address." })
  }

  const recaptchaSecret = (process.env.RECAPTCHA_SECRET_KEY || "").trim()

  if (recaptchaSecret) {
    if (!recaptchaResponse) {
      return res.status(400).json({ message: "reCAPTCHA is required." })
    }

    const verifyBody = new URLSearchParams({
      secret: recaptchaSecret,
      response: recaptchaResponse,
    })

    const verifyResponse = await fetch(
      "https://www.google.com/recaptcha/api/siteverify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: verifyBody.toString(),
      }
    )

    const verifyJson = (await verifyResponse.json()) as { success?: boolean }

    if (!verifyJson.success) {
      return res.status(400).json({ message: "reCAPTCHA validation failed." })
    }
  } else {
    // Fallback: rate limit when reCAPTCHA is not configured
    // Use req.ip which respects Express trust proxy settings
    const clientIp = req.ip || req.socket?.remoteAddress || "unknown"

    if (isRateLimited(clientIp)) {
      return res
        .status(429)
        .json({ message: "Too many requests. Please try again later." })
    }
  }

  const ownerEmail = (process.env.STORE_OWNER_EMAIL || "").trim()

  if (!ownerEmail) {
    console.warn("[contact] STORE_OWNER_EMAIL is not set — contact form submission rejected")
    return res
      .status(503)
      .json({ message: "Contact form is temporarily unavailable. Please try again later." })
  }

  try {
    const notificationModuleService = req.scope.resolve(Modules.NOTIFICATION)
    const storeModuleService = req.scope.resolve(Modules.STORE)
    const [store] = await storeModuleService.listStores()

    await notificationModuleService.createNotifications([
      {
        to: ownerEmail,
        channel: "email",
        template: "contact-form-owner",
        data: {
          name,
          email,
          message,
          storeName: store?.name || "Store",
        },
      },
    ])

    return res.status(200).json({ ok: true })
  } catch (error) {
    console.error("[contact] Failed to send notification:", error)
    return res
      .status(500)
      .json({ message: "Failed to send your message. Please try again later." })
  }
}
