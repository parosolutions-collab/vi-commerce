import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Tailwind,
  Text,
} from "@react-email/components"

type ContactFormOwnerEmailProps = {
  name: string
  email: string
  message: string
  storeName?: string
}

function ContactFormOwnerEmailComponent({
  name,
  email,
  message,
  storeName,
}: ContactFormOwnerEmailProps) {
  const brandName = storeName || "Store"

  return (
    <Tailwind>
      <Html className="font-sans bg-gray-100">
        <Head />
        <Preview>New contact form submission</Preview>
        <Body className="bg-white my-10 mx-auto w-full max-w-2xl">
          <Section className="bg-[#27272a] text-white px-6 py-4">
            <Text className="text-lg font-bold m-0">{brandName}</Text>
          </Section>

          <Container className="p-6">
            <Heading className="text-2xl font-bold text-gray-800 m-0">
              New Contact Message
            </Heading>
            <Text className="text-gray-600 mt-3 mb-0">
              A customer submitted the contact form.
            </Text>
          </Container>

          <Container className="px-6 pb-6">
            <Text className="text-gray-800 m-0">
              <strong>Name:</strong> {name}
            </Text>
            <Text className="text-gray-800 mt-2 mb-0">
              <strong>Email:</strong> {email}
            </Text>
            <Text className="text-gray-800 mt-4 mb-1">
              <strong>Message:</strong>
            </Text>
            <Section className="bg-gray-50 border border-gray-200 rounded-md p-4">
              <Text className="text-gray-700 whitespace-pre-line m-0">
                {message}
              </Text>
            </Section>
          </Container>
        </Body>
      </Html>
    </Tailwind>
  )
}

export const contactFormOwnerEmail = (props: unknown) => (
  <ContactFormOwnerEmailComponent {...(props as ContactFormOwnerEmailProps)} />
)
