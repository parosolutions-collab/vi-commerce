import { defineMiddlewares } from "@medusajs/framework/http"
import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import rateLimit from "express-rate-limit"

const isLocalDev = (process.env.STORE_CORS || "").includes("localhost")

const storeReadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isLocalDev ? 5000 : 1200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
  handler: (req, res) => {
    console.warn(`[SECURITY] Store read rate limited: ip=${req.ip} method=${req.method} path=${req.path}`)
    res.status(429).json({ message: "Too many requests, please try again later." })
  },
})

const storeWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isLocalDev ? 1200 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
  handler: (req, res) => {
    console.warn(`[SECURITY] Store write rate limited: ip=${req.ip} method=${req.method} path=${req.path}`)
    res.status(429).json({ message: "Too many requests, please try again later." })
  },
})

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isLocalDev ? 60 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many authentication attempts, please try again later." },
  handler: (req, res) => {
    console.warn(`[SECURITY] Auth rate limited: ip=${req.ip} path=${req.path}`)
    res.status(429).json({ message: "Too many authentication attempts, please try again later." })
  },
})

const authLogger = (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) => {
  const originalJson = res.json.bind(res)
  res.json = (body: any) => {
    if (res.statusCode >= 400) {
      console.warn(
        `[SECURITY] Auth failure: ip=${req.ip} method=${req.method} path=${req.path} status=${res.statusCode}`
      )
    }
    return originalJson(body)
  }
  next()
}

export default defineMiddlewares({
  routes: [
    {
      // Read-heavy storefront traffic (home/category/product browsing)
      matcher: "/store/*",
      method: ["GET"],
      middlewares: [storeReadLimiter],
    },
    {
      // Mutating storefront actions (cart/checkout/order actions)
      matcher: "/store/*",
      method: ["POST", "PUT", "PATCH", "DELETE"],
      middlewares: [storeWriteLimiter],
    },
    {
      matcher: "/auth/*",
      middlewares: [authLimiter, authLogger],
    },
  ],
})
