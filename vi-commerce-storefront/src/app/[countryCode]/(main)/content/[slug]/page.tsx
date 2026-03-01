import { Metadata } from "next"
import { notFound } from "next/navigation"

type PolicyBlock =
  | string
  | { type: "subheading"; text: string }
  | { type: "list"; items: string[]; ordered?: boolean }

type Policy = {
  title: string
  lastUpdated: string
  sections: {
    heading: string
    body: PolicyBlock[]
  }[]
}

const policies: Record<string, Policy> = {
  "terms-of-use": {
    title: "Terms & Conditions",
    lastUpdated: "November 2025",
    sections: [
      {
        heading: "1. About Us",
        body: [
          "These Terms & Conditions apply to purchases made through our website and any related services.",
          "In these terms, \"we\", \"us\" and \"our\" refer to the store operator, and \"you\" refers to the customer.",
        ],
      },
      {
        heading: "2. Products and Availability",
        body: [
          "Product descriptions, images and specifications are provided for guidance and may be updated from time to time.",
          "Availability is not guaranteed until your order is accepted.",
          {
            type: "list",
            items: [
              "We may update product information without prior notice.",
              "Prices and promotions may change before checkout.",
              "We reserve the right to limit quantities where required.",
            ],
          },
        ],
      },
      {
        heading: "3. Order Process",
        body: [
          "When you place an order:",
          {
            type: "list",
            ordered: true,
            items: [
              "You will receive an order acknowledgement email.",
              "Your order is reviewed and processed.",
              "A separate confirmation indicates acceptance and dispatch planning.",
            ],
          },
          "We may cancel or refuse an order for legal, security, pricing or stock reasons.",
        ],
      },
      {
        heading: "4. Pricing and Payment",
        body: [
          "All prices shown include VAT where applicable, unless stated otherwise.",
          "Payment must be completed at checkout using an approved payment method.",
          "If a pricing error is identified after purchase, we will contact you before dispatch.",
        ],
      },
      {
        heading: "5. Delivery",
        body: [
          "Delivery timeframes are estimates and may vary based on destination, carrier performance and peak periods.",
          {
            type: "list",
            items: [
              "Please ensure delivery details are accurate.",
              "Someone may need to be available to receive the order.",
              "Additional charges may apply for failed deliveries or special access requirements.",
            ],
          },
        ],
      },
      {
        heading: "6. Returns and Refunds",
        body: [
          "Returns and refunds are handled in line with our published Refund & Returns Policy and applicable consumer law.",
          "Where items are damaged, faulty or not as described, please contact us promptly with order details.",
        ],
      },
      {
        heading: "7. Warranty and Defects",
        body: [
          "Where a product warranty applies, details are provided on the relevant product page or policy page.",
          "Warranty coverage does not include misuse, accidental damage or issues caused by incorrect installation or handling.",
        ],
      },
      {
        heading: "8. Limitation of Liability",
        body: [
          "Nothing in these terms limits any rights that cannot be excluded under law.",
          {
            type: "list",
            items: [
              "We are not liable for indirect or consequential losses.",
              "Our total liability is limited to the amount paid for the affected order.",
              "We are not responsible for delays caused by events outside our reasonable control.",
            ],
          },
        ],
      },
      {
        heading: "9. Changes to These Terms",
        body: [
          "We may update these Terms & Conditions from time to time.",
          "The latest version will always be available on this page.",
        ],
      },
      {
        heading: "10. Contact Us",
        body: [
          "If you have any questions about these terms, please contact us:",
          "Email: support@yourstore.com",
        ],
      },
    ],
  },
  "privacy-policy": {
    title: "Privacy Policy",
    lastUpdated: "November 2025",
    sections: [
      {
        heading: "1. Introduction",
        body: [
          "This Privacy Policy explains how we collect, use and protect personal data when you visit our website, place an order or contact us.",
          "We aim to comply with applicable data protection laws, including UK GDPR and the Data Protection Act 2018.",
        ],
      },
      {
        heading: "2. Data We Collect",
        body: [
          "We may collect information you provide directly, including contact, account and order details.",
          "We also collect technical and usage data through cookies and analytics tools.",
          {
            type: "list",
            items: [
              "Identity and contact data (name, email, phone, address)",
              "Order and transaction data",
              "Technical and usage data (IP, browser, device, page activity)",
            ],
          },
        ],
      },
      {
        heading: "3. How We Use Your Data",
        body: [
          "We use personal data to provide services, process orders and support customers.",
          {
            type: "list",
            items: [
              "Order processing, delivery and customer service",
              "Account management",
              "Service messages and operational notifications",
              "Fraud prevention, security and legal compliance",
              "Marketing communications where consent or lawful basis applies",
            ],
          },
        ],
      },
      {
        heading: "4. Legal Bases",
        body: [
          "Our legal bases include contract performance, legal obligations, legitimate interests and consent where required.",
        ],
      },
      {
        heading: "5. Sharing and Processors",
        body: [
          "We do not sell personal data.",
          "We may share data with trusted service providers such as payment processors, delivery partners, hosting providers and analytics providers.",
        ],
      },
      {
        heading: "6. International Transfers",
        body: [
          "Where data is transferred outside the UK/EEA, we use appropriate safeguards such as adequacy decisions or standard contractual clauses.",
        ],
      },
      {
        heading: "7. Retention",
        body: [
          "We retain personal data only as long as necessary for the purposes described, legal requirements and dispute resolution.",
        ],
      },
      {
        heading: "8. Cookies",
        body: [
          "We use cookies for essential functionality, performance, analytics and (where applicable) marketing.",
          "You can manage cookie preferences through your browser settings.",
        ],
      },
      {
        heading: "9. Your Rights",
        body: [
          "You may have rights to access, correct, delete, restrict or object to processing, and to data portability where applicable.",
          "To exercise rights, contact us and we may request identity verification.",
        ],
      },
      {
        heading: "10. Contact",
        body: [
          "For privacy questions or requests:",
          "Email: privacy@yourstore.com",
        ],
      },
    ],
  },
  "returns-policy": {
    title: "Refund & Returns Policy",
    lastUpdated: "November 2025",
    sections: [
      {
        heading: "1. Overview",
        body: [
          "This policy explains how cancellations, returns, replacements and refunds are handled.",
          "Your statutory rights are not affected.",
        ],
      },
      {
        heading: "2. Cancellations",
        body: [
          "You may request cancellation before processing or production begins.",
          "Once processing, production or dispatch starts, cancellation may not be possible.",
        ],
      },
      {
        heading: "3. Returns Eligibility",
        body: [
          "Returns may be accepted for faulty, damaged or incorrectly supplied items.",
          "Returns for change of mind may be limited for made-to-order, personalised or perishable goods.",
        ],
      },
      {
        heading: "4. Damaged or Incorrect Orders",
        body: [
          "Please inspect items on delivery and report issues promptly.",
          {
            type: "list",
            items: [
              "Report damage or discrepancies as soon as possible.",
              "Provide clear photos and your order number.",
              "Keep packaging where possible until the issue is resolved.",
            ],
          },
        ],
      },
      {
        heading: "5. Refunds",
        body: [
          "Approved refunds are returned to the original payment method.",
          "Processing times depend on your bank or card provider.",
        ],
      },
      {
        heading: "6. Replacements",
        body: [
          "Where appropriate, we may offer a replacement instead of a refund.",
        ],
      },
      {
        heading: "7. Return Shipping",
        body: [
          "If a return is approved, we will provide return instructions.",
          "Responsibility for return shipping costs depends on the reason for return and applicable law.",
        ],
      },
      {
        heading: "8. Contact Us",
        body: [
          "If you need help with a return or refund:",
          "Email: support@yourstore.com",
        ],
      },
    ],
  },
  "shipping-policy": {
    title: "Delivery Information",
    lastUpdated: "November 2025",
    sections: [
      {
        heading: "1. Delivery Coverage",
        body: [
          "We deliver to most UK mainland locations.",
          "Some remote areas may require additional time or charges.",
        ],
      },
      {
        heading: "2. Delivery Times",
        body: [
          "Estimated lead times are shown at checkout or in order communications.",
          "Delivery estimates are not guaranteed and may change due to external factors.",
        ],
      },
      {
        heading: "3. Dispatch and Tracking",
        body: [
          "When available, tracking details are sent once your order is dispatched.",
        ],
      },
      {
        heading: "4. Receiving Your Order",
        body: [
          "Please ensure someone is available to receive and inspect the delivery where required.",
          "If delivery cannot be completed, redelivery may be required and additional fees may apply.",
        ],
      },
      {
        heading: "5. Delivery Issues",
        body: [
          "If your order is late, missing or arrives damaged, contact us with your order number and any supporting photos.",
        ],
      },
      {
        heading: "6. Address Accuracy",
        body: [
          "Customers are responsible for providing accurate delivery details.",
          "We are not responsible for delays or losses caused by incorrect address information.",
        ],
      },
      {
        heading: "7. Contact Us",
        body: [
          "For delivery support:",
          "Email: support@yourstore.com",
        ],
      },
    ],
  },
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await props.params
  const page = policies[slug]

  if (!page) {
    return { title: "Policy" }
  }

  return {
    title: page.title,
    description: `${page.title} page`,
  }
}

export default async function ContentPage(props: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await props.params
  const page = policies[slug]

  if (!page) {
    notFound()
  }

  return (
    <div className="w-full bg-white">
      <article className="content-container mx-auto max-w-[900px] py-12 small:py-16">
        <h1 className="text-[2.3rem] font-black leading-tight text-[#105690]">
          {page.title}
        </h1>
        <p className="mt-2 text-[1.05rem] text-[#333]">
          Last updated: {page.lastUpdated}
        </p>

        <div className="mt-8 space-y-8">
          {page.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="relative mt-8 text-[1.6rem] font-extrabold text-[#105690] before:mb-2 before:block before:h-[3px] before:w-[50px] before:rounded-[3px] before:bg-[#105690] before:content-['']">
                {section.heading}
              </h2>
              <div className="mt-3 space-y-3">
                {section.body.map((block, idx) => {
                  if (typeof block === "string") {
                    return (
                      <p
                        key={`${section.heading}-${idx}`}
                        className="text-[1.05rem] leading-[1.7] text-[#333]"
                      >
                        {block}
                      </p>
                    )
                  }

                  if (block.type === "subheading") {
                    return (
                      <h3
                        key={`${section.heading}-${idx}`}
                        className="mt-5 text-[1.25rem] font-bold text-[#105690]"
                      >
                        {block.text}
                      </h3>
                    )
                  }

                  const ListTag = block.ordered ? "ol" : "ul"
                  return (
                    <ListTag
                      key={`${section.heading}-${idx}`}
                      className={`${block.ordered ? "list-decimal" : "list-disc"} space-y-1 pl-6`}
                    >
                      {block.items.map((item, itemIdx) => (
                        <li
                          key={`${section.heading}-${idx}-${itemIdx}`}
                          className="text-[1.05rem] text-[#444]"
                        >
                          {item}
                        </li>
                      ))}
                    </ListTag>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      </article>
    </div>
  )
}
