import { Radio as RadioGroupOption } from "@headlessui/react"
import { Text, clx } from "@medusajs/ui"
import React, { useContext, type JSX } from "react"

import Radio from "@modules/common/components/radio"

import { isManual } from "@lib/constants"
import SkeletonCardDetails from "@modules/skeletons/components/skeleton-card-details"
import { PaymentElement } from "@stripe/react-stripe-js"
import PaymentTest from "../payment-test"
import { StripeContext } from "../payment-wrapper/stripe-wrapper"

type PaymentContainerProps = {
  paymentProviderId: string
  selectedPaymentOptionId: string | null
  disabled?: boolean
  paymentInfoMap: Record<string, { title: string; icon: JSX.Element }>
  children?: React.ReactNode
}

const PaymentContainer: React.FC<PaymentContainerProps> = ({
  paymentProviderId,
  selectedPaymentOptionId,
  paymentInfoMap,
  disabled = false,
  children,
}) => {
  const isDevelopment = process.env.NODE_ENV === "development"

  return (
    <RadioGroupOption
      key={paymentProviderId}
      value={paymentProviderId}
      disabled={disabled}
      className={clx(
        "flex flex-col gap-y-2 text-small-regular cursor-pointer py-4 border rounded-rounded px-8 mb-2 hover:shadow-borders-interactive-with-active",
        {
          "border-ui-border-interactive":
            selectedPaymentOptionId === paymentProviderId,
        }
      )}
    >
      <div className="flex items-center justify-between ">
        <div className="flex items-center gap-x-4">
          <Radio checked={selectedPaymentOptionId === paymentProviderId} />
          <Text className="text-base-regular">
            {paymentInfoMap[paymentProviderId]?.title || paymentProviderId}
          </Text>
          {isManual(paymentProviderId) && isDevelopment && (
            <PaymentTest className="hidden small:block" />
          )}
        </div>
        <span className="justify-self-end text-ui-fg-base">
          {paymentInfoMap[paymentProviderId]?.icon}
        </span>
      </div>
      {isManual(paymentProviderId) && isDevelopment && (
        <PaymentTest className="small:hidden text-[10px]" />
      )}
      {children}
    </RadioGroupOption>
  )
}

export default PaymentContainer

export const StripePaymentElementContainer = ({
  paymentProviderId,
  selectedPaymentOptionId,
  paymentInfoMap,
  disabled = false,
  setError,
  setPaymentReady,
  setPaymentMethodType,
  onTerminalStateError,
  standalone = false,
  email,
}: Omit<PaymentContainerProps, "children"> & {
  setError: (error: string | null) => void
  setPaymentReady: (ready: boolean) => void
  setPaymentMethodType: (type: string) => void
  onTerminalStateError?: (message: string) => void
  standalone?: boolean
  email?: string
}) => {
  const stripeReady = useContext(StripeContext)

  const paymentElement = stripeReady ? (
    <div className="transition-all duration-150 ease-in-out">
      <PaymentElement
        key={`payment-element-${email || "no-email"}`}
        options={{
          layout: {
            type: "accordion",
            defaultCollapsed: false,
            radios: true,
            spacedAccordionItems: true,
          },
          defaultValues: {
            billingDetails: {
              email: email || undefined,
            },
          },
        }}
        onReady={() => setError(null)}
        onLoadError={(event: any) => {
          const message =
            event?.error?.message ||
            "Unable to load payment form. Please refresh and try again."
          if (
            message
              .toLowerCase()
              .includes("paymentintent is in a terminal state")
          ) {
            onTerminalStateError?.(message)
            return
          }
          setPaymentReady(false)
          setError(message)
        }}
        onChange={(e) => {
          setError(null)
          setPaymentReady(e.complete)
          setPaymentMethodType(e.value.type ?? "card")
        }}
      />
    </div>
  ) : (
    <SkeletonCardDetails />
  )

  if (standalone) {
    return paymentElement
  }

  return (
    <PaymentContainer
      paymentProviderId={paymentProviderId}
      selectedPaymentOptionId={selectedPaymentOptionId}
      paymentInfoMap={paymentInfoMap}
      disabled={disabled}
    >
      {selectedPaymentOptionId === paymentProviderId && (
        <div className="my-4">{paymentElement}</div>
      )}
    </PaymentContainer>
  )
}
