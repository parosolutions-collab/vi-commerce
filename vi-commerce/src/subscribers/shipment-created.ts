import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { sendOrderShippedWorkflow } from "../workflows/send-order-shipped"

type ShipmentCreatedEventData = {
  id: string
  no_notification?: boolean
}

export default async function shipmentCreatedHandler({
  event: { data },
  container,
}: SubscriberArgs<ShipmentCreatedEventData>) {
  try {
    await sendOrderShippedWorkflow(container).run({
      input: {
        fulfillment_id: data.id,
        no_notification: data.no_notification,
      },
    })
  } catch (error) {
    console.error(`[shipment-created] Failed to send shipped notification for fulfillment ${data.id}:`, error)
  }
}

export const config: SubscriberConfig = {
  event: "shipment.created",
}

