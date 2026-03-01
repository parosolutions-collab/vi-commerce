import {
  createWorkflow,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { useQueryGraphStep } from "@medusajs/medusa/core-flows"
import { sendNotificationStep } from "./steps/send-notification"

type WorkflowInput = {
  fulfillment_id: string
  no_notification?: boolean
}

export const sendOrderShippedWorkflow = createWorkflow(
  "send-order-shipped",
  ({ fulfillment_id, no_notification }: WorkflowInput) => {
    const { data: stores } = useQueryGraphStep({
      entity: "store",
      fields: ["name"],
      options: {
        throwIfKeyNotFound: false,
      },
    }).config({ name: "fetch-store-for-order-shipped" })
    const { data: fulfillments } = useQueryGraphStep({
      entity: "fulfillment",
      fields: [
        "id",
        "order.id",
        "order.display_id",
        "order.email",
        "order.currency_code",
        "order.total",
        "order.items.*",
        "order.shipping_address.*",
        "order.billing_address.*",
        "order.shipping_methods.*",
        "order.customer.*",
        "order.fulfillments.*",
        "order.subtotal",
        "order.discount_total",
        "order.shipping_total",
        "order.tax_total",
        "order.item_subtotal",
        "order.item_total",
        "order.item_tax_total",
      ],
      filters: {
        id: [fulfillment_id],
      },
      options: {
        throwIfKeyNotFound: false,
      },
    }).config({ name: "fetch-fulfillment-for-order-shipped" })
    const storeName = stores[0]?.name || "Store"

    const notification = when({ fulfillments, no_notification }, (data) =>
      !!data.fulfillments?.[0]?.order?.email && !data.no_notification
    ).then(() => {
      const order = fulfillments[0].order!
      return sendNotificationStep([
        {
          to: order.email!,
          channel: "email",
          template: "order-shipped",
          data: {
            order,
            storeName,
          },
        },
      ])
    })

    return new WorkflowResponse({
      notification,
    })
  }
)
