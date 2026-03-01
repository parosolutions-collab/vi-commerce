import {
  AbstractNotificationProviderService,
  MedusaError,
} from "@medusajs/framework/utils"
import {
  Logger,
  ProviderSendNotificationDTO,
  ProviderSendNotificationResultsDTO,
} from "@medusajs/framework/types"
import { Resend, CreateEmailOptions } from "resend"
import { orderPlacedEmail } from "./emails/order-placed"
import { orderPlacedOwnerEmail } from "./emails/order-placed-owner"
import { orderShippedEmail } from "./emails/order-shipped"
import { contactFormOwnerEmail } from "./emails/contact-form-owner"

type ResendOptions = {
  api_key: string
  from: string
}

enum Templates {
  ORDER_PLACED = "order-placed",
  ORDER_PLACED_OWNER = "order-placed-owner",
  ORDER_SHIPPED = "order-shipped",
  CONTACT_FORM_OWNER = "contact-form-owner",
}

const templates: Record<string, (props: unknown) => React.ReactNode> = {
  [Templates.ORDER_PLACED]: orderPlacedEmail,
  [Templates.ORDER_PLACED_OWNER]: orderPlacedOwnerEmail,
  [Templates.ORDER_SHIPPED]: orderShippedEmail,
  [Templates.CONTACT_FORM_OWNER]: contactFormOwnerEmail,
}

const templateSubjects: Record<string, string> = {
  [Templates.ORDER_PLACED]: "Order Confirmation",
  [Templates.ORDER_PLACED_OWNER]: "New order received",
  [Templates.ORDER_SHIPPED]: "Your order is on the way",
  [Templates.CONTACT_FORM_OWNER]: "New contact form submission",
}

type InjectedDependencies = {
  logger: Logger
}

class ResendNotificationProviderService extends AbstractNotificationProviderService {
  static identifier = "notification-resend"
  private resendClient: Resend
  private options: ResendOptions
  private logger: Logger

  constructor({ logger }: InjectedDependencies, options: ResendOptions) {
    super()
    this.resendClient = new Resend(options.api_key)
    this.options = options
    this.logger = logger
  }

  static validateOptions(options: Record<any, any>) {
    if (!options.api_key) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Option `api_key` is required in the provider's options."
      )
    }
    if (!options.from) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Option `from` is required in the provider's options."
      )
    }
  }

  async send(
    notification: ProviderSendNotificationDTO
  ): Promise<ProviderSendNotificationResultsDTO> {
    const template = templates[notification.template]

    if (!template) {
      const msg =
        `Couldn't find an email template for ${notification.template}. ` +
        `Valid options are ${Object.values(Templates).join(", ")}`
      this.logger.error(msg)
      throw new MedusaError(MedusaError.Types.INVALID_DATA, msg)
    }

    const subject =
      templateSubjects[notification.template] || "New Email"

    let emailOptions: CreateEmailOptions
    if (typeof template === "string") {
      emailOptions = {
        from: this.options.from,
        to: [notification.to],
        subject,
        html: template,
      }
    } else {
      emailOptions = {
        from: this.options.from,
        to: [notification.to],
        subject,
        react: template(notification.data),
      }
    }

    const { data, error } = await this.resendClient.emails.send(emailOptions)

    if (error || !data) {
      this.logger.error("Failed to send email", error as any)
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `Failed to send email to ${notification.to}: ${error?.message || "unknown error"}`
      )
    }

    return { id: data.id }
  }
}

export default ResendNotificationProviderService
