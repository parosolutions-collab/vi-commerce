import {
  Text,
  Column,
  Container,
  Heading,
  Html,
  Img,
  Row,
  Section,
  Tailwind,
  Head,
  Preview,
  Body,
  Link,
} from "@react-email/components"
import { BigNumberValue, CustomerDTO, OrderDTO } from "@medusajs/framework/types"

type OrderShippedEmailProps = {
  order: OrderDTO & {
    customer: CustomerDTO
  }
  storeName?: string
}

function OrderShippedEmailComponent({ order, storeName }: OrderShippedEmailProps) {
  const brandName = storeName || "Store"
  const formatter = new Intl.NumberFormat([], {
    style: "currency",
    currencyDisplay: "narrowSymbol",
    currency: order.currency_code,
  })

  const formatPrice = (price: BigNumberValue) => {
    if (typeof price === "number") {
      return formatter.format(price)
    }
    if (typeof price === "string") {
      return formatter.format(parseFloat(price))
    }
    return price?.toString() || ""
  }

  const firstTrackingLink =
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (order as any)?.fulfillments?.[0]?.tracking_links?.[0]?.url || null

  return (
    <Tailwind>
      <Html className="font-sans bg-gray-100">
        <Head />
        <Preview>Your order has shipped</Preview>
        <Body className="bg-white my-10 mx-auto w-full max-w-2xl">
          <Section className="bg-[#27272a] text-white px-6 py-4">
            <Text className="text-lg font-bold m-0">{brandName}</Text>
          </Section>

          <Container className="p-6">
            <Heading className="text-2xl font-bold text-center text-gray-800">
              Your order is on the way
              {order.customer?.first_name || order.shipping_address?.first_name
                ? `, ${order.customer?.first_name || order.shipping_address?.first_name}`
                : ""}
              !
            </Heading>
            <Text className="text-center text-gray-600 mt-2">
              Order #{order.display_id} has been shipped.
            </Text>
            {firstTrackingLink && (
              <Text className="text-center mt-4">
                <Link href={firstTrackingLink}>Track your shipment</Link>
              </Text>
            )}
          </Container>

          <Container className="px-6">
            <Heading className="text-xl font-semibold text-gray-800 mb-4">
              Shipped Items
            </Heading>
            {order.items?.map((item) => (
              <Section key={item.id} className="border-b border-gray-200 py-4">
                <Row>
                  <Column className="w-1/3">
                    {item.thumbnail && (
                      <Img
                        src={item.thumbnail}
                        alt={item.product_title ?? ""}
                        className="rounded-lg"
                        width="100%"
                      />
                    )}
                  </Column>
                  <Column className="w-2/3 pl-4">
                    <Text className="text-lg font-semibold text-gray-800">
                      {item.product_title}
                    </Text>
                    <Text className="text-gray-600">{item.variant_title}</Text>
                    <Text className="text-gray-500">Qty: {item.quantity}</Text>
                    <Text className="text-gray-800 mt-2 font-bold">
                      {formatPrice(item.total)}
                    </Text>
                  </Column>
                </Row>
              </Section>
            ))}

            <Section className="mt-8">
              <Heading className="text-xl font-semibold text-gray-800 mb-4">
                Order Total
              </Heading>
              <Row className="border-t border-gray-200 mt-4 text-gray-800 font-bold">
                <Column className="w-1/2">
                  <Text>Total</Text>
                </Column>
                <Column className="w-1/2 text-right">
                  <Text>{formatPrice(order.total)}</Text>
                </Column>
              </Row>
            </Section>
          </Container>

          <Section className="bg-gray-50 p-6 mt-10">
            <Text className="text-center text-gray-400 text-xs mt-4">
              &copy; {new Date().getFullYear()} {brandName}. All rights reserved.
            </Text>
          </Section>
        </Body>
      </Html>
    </Tailwind>
  )
}

export const orderShippedEmail = (props: unknown) => (
  <OrderShippedEmailComponent {...(props as OrderShippedEmailProps)} />
)
