"use client"

import { RadioGroup } from "@headlessui/react"
import { isStripeLike, paymentInfoMap } from "@lib/constants"
import { initiatePaymentSession } from "@lib/data/cart"
import { CheckCircleSolid } from "@medusajs/icons"
import { Button, Heading, Text, clx } from "@medusajs/ui"
import ErrorMessage from "@modules/checkout/components/error-message"
import PaymentContainer, {
  StripePaymentElementContainer,
} from "@modules/checkout/components/payment-container"
import Divider from "@modules/common/components/divider"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

const formatPaymentMethodType = (type: string): string => {
  const typeMap: Record<string, string> = {
    card: "Card",
    paypal: "PayPal",
    klarna: "Klarna",
    amazon_pay: "Amazon Pay",
    apple_pay: "Apple Pay",
    google_pay: "Google Pay",
    link: "Link",
    revolut_pay: "Revolut Pay",
    ideal: "iDeal",
    bancontact: "Bancontact",
    sofort: "Sofort",
    giropay: "Giropay",
    eps: "EPS",
    sepa_debit: "SEPA Direct Debit",
    afterpay_clearpay: "Afterpay",
    affirm: "Affirm",
  }
  return typeMap[type] || type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, " ")
}

const inlinePaymentMethods = new Set(["card", "link", "apple_pay", "google_pay"])

const getPaymentDetailsMessage = (
  type: string | null,
  error: string | null
): string => {
  if (error) {
    return "Please check and update your payment method"
  }
  if (!type) {
    return "Select a payment method above"
  }
  if (inlinePaymentMethods.has(type)) {
    return "Ready to pay"
  }
  return `You will be redirected to ${formatPaymentMethodType(type)} to complete payment`
}

const Payment = ({
  cart,
  availablePaymentMethods,
}: {
  cart: any
  availablePaymentMethods: any[]
}) => {
  const activeSession = cart.payment_collection?.payment_sessions?.find(
    (paymentSession: any) => paymentSession.status === "pending"
  )

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [paymentElementReady, setPaymentElementReady] = useState(false)
  const [paymentMethodType, setPaymentMethodType] = useState<string | null>(null)
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(
    activeSession?.provider_id ?? ""
  )

  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const terminalRecoveryAttemptedRef = useRef(false)

  const isOpen = searchParams.get("step") === "payment"

  const onlyStripe =
    availablePaymentMethods?.length === 1 &&
    isStripeLike(availablePaymentMethods[0].id)

  // Auto-select Stripe when it's the only provider
  useEffect(() => {
    if (onlyStripe && !selectedPaymentMethod) {
      setPaymentMethod(availablePaymentMethods[0].id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onlyStripe])

  const setPaymentMethod = async (method: string) => {
    setError(null)
    setPaymentElementReady(false)
    setPaymentMethodType(null)
    terminalRecoveryAttemptedRef.current = false
    setSelectedPaymentMethod(method)
    if (isStripeLike(method)) {
      await initiatePaymentSession(cart, {
        provider_id: method,
      })
      router.refresh()
    }
  }

  const paymentReady =
    activeSession && cart?.shipping_methods.length !== 0

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams)
      params.set(name, value)

      return params.toString()
    },
    [searchParams]
  )

  const handleEdit = () => {
    router.push(pathname + "?" + createQueryString("step", "payment"), {
      scroll: false,
    })
  }

  const handleSubmit = async () => {
    setIsLoading(true)
    try {
      const shouldInputPayment =
        isStripeLike(selectedPaymentMethod) && !activeSession

      const checkActiveSession =
        activeSession?.provider_id === selectedPaymentMethod

      if (!checkActiveSession) {
        await initiatePaymentSession(cart, {
          provider_id: selectedPaymentMethod,
        })
        router.refresh()
      }

      if (!shouldInputPayment) {
        return router.push(
          pathname + "?" + createQueryString("step", "review"),
          {
            scroll: false,
          }
        )
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    setError(null)
  }, [isOpen])

  const recoverFromTerminalPaymentIntent = async (message: string) => {
    if (!selectedPaymentMethod || !isStripeLike(selectedPaymentMethod)) {
      setError(message)
      return
    }

    if (terminalRecoveryAttemptedRef.current) {
      setError(message)
      return
    }

    terminalRecoveryAttemptedRef.current = true
    setError("Refreshing payment session...")
    setPaymentElementReady(false)

    try {
      await initiatePaymentSession(cart, {
        provider_id: selectedPaymentMethod,
      })
      router.refresh()
    } catch (err: any) {
      setError(err?.message || message)
    }
  }

  return (
    <div className="bg-white">
      <div className="flex flex-row items-center justify-between mb-6">
        <Heading
          level="h2"
          className={clx(
            "flex flex-row text-3xl-regular gap-x-2 items-baseline",
            {
              "opacity-50 pointer-events-none select-none":
                !isOpen && !paymentReady,
            }
          )}
        >
          Payment
          {!isOpen && paymentReady && <CheckCircleSolid />}
        </Heading>
        {!isOpen && paymentReady && (
          <Text>
            <button
              onClick={handleEdit}
              className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
              data-testid="edit-payment-button"
            >
              Edit
            </button>
          </Text>
        )}
      </div>
      <div>
        <div className={isOpen ? "block" : "hidden"}>
          {availablePaymentMethods?.length && (
            onlyStripe ? (
              <StripePaymentElementContainer
                paymentProviderId={availablePaymentMethods[0].id}
                selectedPaymentOptionId={selectedPaymentMethod}
                paymentInfoMap={paymentInfoMap}
                setError={setError}
                setPaymentReady={setPaymentElementReady}
                setPaymentMethodType={setPaymentMethodType}
                onTerminalStateError={recoverFromTerminalPaymentIntent}
                email={cart.email}
                standalone
              />
            ) : (
              <RadioGroup
                value={selectedPaymentMethod}
                onChange={(value: string) => setPaymentMethod(value)}
              >
                {availablePaymentMethods.map((paymentMethod) => (
                  <div key={paymentMethod.id}>
                    {isStripeLike(paymentMethod.id) ? (
                      <StripePaymentElementContainer
                        paymentProviderId={paymentMethod.id}
                        selectedPaymentOptionId={selectedPaymentMethod}
                        paymentInfoMap={paymentInfoMap}
                        setError={setError}
                        setPaymentReady={setPaymentElementReady}
                        setPaymentMethodType={setPaymentMethodType}
                        onTerminalStateError={recoverFromTerminalPaymentIntent}
                        email={cart.email}
                      />
                    ) : (
                      <PaymentContainer
                        paymentInfoMap={paymentInfoMap}
                        paymentProviderId={paymentMethod.id}
                        selectedPaymentOptionId={selectedPaymentMethod}
                      />
                    )}
                  </div>
                ))}
              </RadioGroup>
            )
          )}

          <ErrorMessage
            error={error}
            data-testid="payment-method-error-message"
          />

          <Button
            size="large"
            className="mt-6"
            onClick={handleSubmit}
            isLoading={isLoading}
            disabled={
              (isStripeLike(selectedPaymentMethod) && !paymentElementReady) ||
              !selectedPaymentMethod
            }
            data-testid="submit-payment-button"
          >
            {!activeSession && isStripeLike(selectedPaymentMethod)
              ? "Enter payment details"
              : "Continue to review"}
          </Button>
        </div>

        <div className={isOpen ? "hidden" : "block"}>
          {cart && paymentReady && activeSession ? (
            <div className="flex items-start gap-x-1 w-full">
              <div className="flex flex-col w-1/3">
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  Payment method
                </Text>
                <Text
                  className="txt-medium text-ui-fg-subtle"
                  data-testid="payment-method-summary"
                >
                  {isStripeLike(activeSession?.provider_id) && paymentMethodType
                    ? formatPaymentMethodType(paymentMethodType)
                    : paymentInfoMap[activeSession?.provider_id]?.title ||
                      activeSession?.provider_id}
                </Text>
              </div>
              <div className="flex flex-col w-1/3">
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  Payment details
                </Text>
                <Text
                  className="txt-medium text-ui-fg-subtle"
                  data-testid="payment-details-summary"
                >
                  {getPaymentDetailsMessage(paymentMethodType, error)}
                </Text>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      <Divider className="mt-8" />
    </div>
  )
}

export default Payment
