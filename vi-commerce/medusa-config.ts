import { loadEnv, defineConfig } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

const adminCorsOrigins = (process.env.ADMIN_CORS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)

const isLocalhostOrigin = (origin: string) => {
  try {
    const hostname = new URL(origin).hostname
    return hostname === "localhost" || hostname === "127.0.0.1"
  } catch {
    return false
  }
}

// Disable secure cookies only when every configured admin origin is localhost.
const secureCookies =
  adminCorsOrigins.length === 0 || !adminCorsOrigins.every(isLocalhostOrigin)

// This controls what gets stored in DB for local file URLs.
// If not set, file-local defaults to http://localhost:9000/static
// For production, set MEDUSA_BACKEND_URL to your actual domain
const publicBackendUrl =
  process.env.MEDUSA_BACKEND_URL ||
  process.env.BACKEND_URL ||
  "http://localhost:9000"

const stripeCaptureEnabled = ["1", "true", "yes", "on"].includes(
  (process.env.STRIPE_CAPTURE || "").toLowerCase()
)

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl: process.env.REDIS_URL,
    redisPrefix: process.env.STORE_NAME || "vi-commerce",
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET!,
      cookieSecret: process.env.COOKIE_SECRET!
    },
	cookieOptions: {
	  sameSite: "lax",
	  secure: secureCookies,
	}
  },

  modules: [
    {
      resolve: "@medusajs/medusa/file",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/file-local",
            id: "local",
            options: {
              upload_dir: "static",
              backend_url: `${publicBackendUrl}/static`,
            },
          },
        ],
      },
    },
    {
      resolve: "@medusajs/medusa/payment",
      options: {
        providers: [
          {
            resolve: "@medusajs/payment-stripe",
            id: "stripe",
            options: {
              apiKey: process.env.STRIPE_API_KEY,
              capture: stripeCaptureEnabled,
            },
          },
        ],
      },
    },
    ...(process.env.RESEND_API_KEY
      ? [
          {
            resolve: "@medusajs/medusa/notification",
            options: {
              providers: [
                {
                  resolve: "./src/modules/resend",
                  id: "resend",
                  options: {
                    channels: ["email"],
                    api_key: process.env.RESEND_API_KEY,
                    from: process.env.RESEND_FROM_EMAIL!,
                  },
                },
              ],
            },
          },
        ]
      : []),
  ],
})
