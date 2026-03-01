import {
  createWorkflow,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { useQueryGraphStep } from "@medusajs/medusa/core-flows"
import { sendNotificationStep } from "./steps/send-notification"

type WorkflowInput = {
  id: string
}

const getOwnerEmail = () => {
  const email = (process.env.STORE_OWNER_EMAIL || "").trim()
  return email || null
}

export const sendOrderConfirmationWorkflow = createWorkflow(
  "send-order-confirmation",
  ({ id }: WorkflowInput) => {
    const ownerEmail = getOwnerEmail()
    const { data: stores } = useQueryGraphStep({
      entity: "store",
      fields: ["name"],
      options: {
        throwIfKeyNotFound: false,
      },
    }).config({ name: "fetch-store-for-order-confirmation" })
    const { data: orders } = useQueryGraphStep({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "email",
        "currency_code",
        "total",
        "items.*",
        "shipping_address.*",
        "billing_address.*",
        "shipping_methods.*",
        "customer.*",
        "subtotal",
        "discount_total",
        "shipping_total",
        "tax_total",
        "item_subtotal",
        "item_total",
        "item_tax_total",
      ],
      filters: {
        id,
      },
      options: {
        throwIfKeyNotFound: true,
      },
    }).config({ name: "fetch-order-for-order-confirmation" })
    const storeName = stores[0]?.name || "Store"

    const notification = when({ orders }, (data) => {
      const customerEmail = data.orders[0].email
      return !!customerEmail || (!!ownerEmail && ownerEmail !== customerEmail)
    }).then(() => {
      const order = orders[0]
      const notifications: {
        to: string
        channel: "email"
        template: "order-placed" | "order-placed-owner"
        data: {
          order: typeof order
          storeName: string
        }
      }[] = []

      if (order.email) {
        notifications.push({
          to: order.email,
          channel: "email",
          template: "order-placed",
          data: {
            order,
            storeName,
          },
        })
      }
      if (ownerEmail && ownerEmail !== order.email) {
        notifications.push({
          to: ownerEmail,
          channel: "email",
          template: "order-placed-owner",
          data: {
            order,
            storeName,
          },
        })
      }

      return sendNotificationStep(notifications)
    })

    return new WorkflowResponse({
      notification,
    })
  }
)
