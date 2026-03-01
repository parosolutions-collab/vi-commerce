# Production-Readiness Fixes

Issues found during audit. Each includes the file, line numbers, the problem, and the fix.

---

## CRITICAL

### 1. Payment button null dereference (checkout crash)

**File:** `vi-commerce-storefront/src/modules/checkout/components/payment-button/index.tsx:130-133`

**Problem:** `paymentIntent.status` is accessed without a null guard on the second condition. If `paymentIntent` is undefined, this crashes checkout.

```ts
// BEFORE (line 130-133)
if (
  (paymentIntent && paymentIntent.status === "requires_capture") ||
  paymentIntent.status === "succeeded"  // crashes if paymentIntent is undefined
)
```

**Fix:** Add `paymentIntent &&` to the second condition:

```ts
if (
  paymentIntent &&
  (paymentIntent.status === "requires_capture" ||
    paymentIntent.status === "succeeded")
)
```

---

### 2. Docker compose defaults to `supersecret` for JWT and cookie secrets

**File:** `vi-commerce/docker-compose.yml:27-28`

**Problem:** If `JWT_SECRET` / `COOKIE_SECRET` env vars are unset, production runs with `supersecret`.

```yaml
# BEFORE
JWT_SECRET: ${JWT_SECRET:-supersecret}
COOKIE_SECRET: ${COOKIE_SECRET:-supersecret}
```

**Fix:** Remove the defaults so compose fails loudly if secrets are missing:

```yaml
JWT_SECRET: ${JWT_SECRET:?JWT_SECRET is required}
COOKIE_SECRET: ${COOKIE_SECRET:?COOKIE_SECRET is required}
```

---

## HIGH

### 3. Cookie removal missing security flags

**File:** `vi-commerce-storefront/src/lib/data/cookies.ts:62-67, 84-88`

**Problem:** `removeAuthToken()` and `removeCartId()` only set `maxAge: -1` without matching the `httpOnly`, `sameSite`, `secure` flags used when setting the cookies. Browsers may not clear cookies if flags don't match.

**Fix:**

```ts
// removeAuthToken (line 62-67)
export const removeAuthToken = async () => {
  const cookies = await nextCookies()
  cookies.set("_medusa_jwt", "", {
    maxAge: -1,
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NEXT_PUBLIC_BASE_URL?.startsWith("https://") ?? false,
  })
}

// removeCartId (line 84-88)
export const removeCartId = async () => {
  const cookies = await nextCookies()
  cookies.set("_medusa_cart_id", "", {
    maxAge: -1,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NEXT_PUBLIC_BASE_URL?.startsWith("https://") ?? false,
  })
}
```

---

### 4. Stock Hero component still in codebase

**File:** `vi-commerce-storefront/src/modules/home/components/hero/index.tsx`

**Problem:** Shows "Ecommerce Starter Template / Powered by Medusa and Next.js" with a GitHub link. Unused (home page renders `SingleProductLanding`) but still present.

**Fix:** Delete the file. Verify no imports reference it:

```bash
grep -r "hero" vi-commerce-storefront/src --include="*.ts" --include="*.tsx" -l
```

---

### 5. `medusa-error.ts` leaks internal URLs and headers

**File:** `vi-commerce-storefront/src/lib/util/medusa-error.ts:2-9`

**Problem:** Logs full backend URLs, response data, status codes, and headers to `console.error` unconditionally. Exposes backend internals in server logs.

**Fix:** Gate verbose output behind development mode:

```ts
export default function medusaError(error: any): never {
  if (error.response) {
    if (process.env.NODE_ENV === "development") {
      const u = new URL(error.config.url, error.config.baseURL)
      console.error("Resource:", u.toString())
      console.error("Response data:", error.response.data)
      console.error("Status code:", error.response.status)
      console.error("Headers:", error.response.headers)
    }

    const message = error.response.data.message || error.response.data
    throw new Error(message.charAt(0).toUpperCase() + message.slice(1) + ".")
  } else if (error.request) {
    throw new Error("No response received: " + error.request)
  } else {
    throw new Error("Error setting up the request: " + error.message)
  }
}
```

---

## MEDIUM

### 6. Missing storefront Dockerfile healthcheck

**File:** `vi-commerce-storefront/Dockerfile`

**Problem:** No `HEALTHCHECK` instruction in the production stage. The compose file adds one, but the standalone Dockerfile should have it for non-compose deployments.

**Fix:** Add before the final `CMD`:

```dockerfile
HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=30s \
  CMD curl -fsS http://127.0.0.1:8000/ || exit 1
```

---

### 7. `RESEND_FROM_EMAIL` defaults to test sender

**File:** `vi-commerce/docker-compose.yml:36`

**Problem:** Default `onboarding@resend.dev` only delivers to the Resend account owner. Production emails silently fail.

```yaml
# BEFORE
RESEND_FROM_EMAIL: ${RESEND_FROM_EMAIL:-onboarding@resend.dev}
```

**Fix:** Require it explicitly like secrets:

```yaml
RESEND_FROM_EMAIL: ${RESEND_FROM_EMAIL:?RESEND_FROM_EMAIL is required}
```

---

## LOW

### 8. TODO comments (3 remaining)

| File | Line | Comment |
|------|------|---------|
| `vi-commerce-storefront/src/modules/products/components/thumbnail/index.tsx` | 9 | `// TODO: Fix image typings` |
| `vi-commerce-storefront/check-env-variables.js` | 6 | `// TODO: we need a good doc to point this to` |
| `vi-commerce-storefront/src/lib/data/cart.ts` | 345 | `// TODO: Pass a POJO instead of a form entity here` |

**Fix:** Remove the TODO comments (or resolve them if straightforward).

---

### 9. Unnecessary non-null assertion

**File:** `vi-commerce-storefront/src/app/[countryCode]/(main)/products/[handle]/page.tsx:66`

**Problem:** `product.variants!.find(...)` uses `!` but `product.variants` is already null-checked on line 62.

```ts
// BEFORE
const variant = product.variants!.find((v) => v.id === selectedVariantId)
```

**Fix:** Remove the `!`:

```ts
const variant = product.variants.find((v) => v.id === selectedVariantId)
```
