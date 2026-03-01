import { listCollections } from "@lib/data/collections"
import { getStoreInfo } from "@lib/data/store"
import { Text, clx } from "@medusajs/ui"

import LocalizedClientLink from "@modules/common/components/localized-client-link"

export default async function Footer() {
  const [{ collections }, storeInfo] = await Promise.all([
    listCollections({ fields: "*products" }),
    getStoreInfo(),
  ])

  return (
    <footer className="border-t border-ui-border-base w-full">
      <div className="content-container w-full">
        <div className="grid gap-10 py-12 small:grid-cols-[240px_minmax(0,1fr)] small:items-start">
          <div className="flex flex-col gap-3">
            <LocalizedClientLink
              href="/"
              className="txt-compact-xlarge-plus text-ui-fg-subtle hover:text-ui-fg-base uppercase"
            >
              {storeInfo.name}
            </LocalizedClientLink>
            <span className="txt-small-plus text-ui-fg-base">Contact</span>
            <a
              className="text-small-regular text-ui-fg-base hover:text-ui-fg-interactive underline"
              href="mailto:support@yourstore.com"
            >
              support@yourstore.com
            </a>
            <LocalizedClientLink
              href="/contact"
              className="text-small-regular text-ui-fg-base hover:text-ui-fg-interactive underline"
            >
              Contact Us
            </LocalizedClientLink>
          </div>

          <div className="text-small-regular grid w-full content-start items-start gap-8 xsmall:grid-cols-[1fr_auto]">
            {collections && collections.length > 0 && (
              <div className="flex flex-col gap-y-2">
                <span className="txt-small-plus txt-ui-fg-base">Collections</span>
                <ul
                  className={clx(
                    "grid grid-cols-1 gap-2 text-ui-fg-subtle txt-small",
                    {
                      "grid-cols-2": (collections?.length || 0) > 3,
                    }
                  )}
                >
                  {collections?.slice(0, 6).map((c) => (
                    <li key={c.id}>
                      <LocalizedClientLink
                        className="hover:text-ui-fg-base"
                        href={`/collections/${c.handle}`}
                      >
                        {c.title}
                      </LocalizedClientLink>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="ml-auto flex flex-col gap-y-2 text-right">
              <span className="txt-small-plus txt-ui-fg-base">Legal</span>
              <ul className="grid grid-cols-1 gap-y-2 text-ui-fg-subtle txt-small">
                <li>
                  <LocalizedClientLink
                    className="hover:text-ui-fg-base"
                    href="/content/terms-of-use"
                  >
                    Terms & Conditions
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    className="hover:text-ui-fg-base"
                    href="/content/privacy-policy"
                  >
                    Privacy Policy
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    className="hover:text-ui-fg-base"
                    href="/content/returns-policy"
                  >
                    Returns & Refunds
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    className="hover:text-ui-fg-base"
                    href="/content/shipping-policy"
                  >
                    Shipping Policy
                  </LocalizedClientLink>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2 border-t border-ui-border-base py-6 text-ui-fg-muted xsmall:flex-row xsmall:items-center xsmall:justify-between">
          <Text className="txt-compact-small">
            &copy; {new Date().getFullYear()} {storeInfo.name}. All rights reserved.
          </Text>
        </div>
      </div>
    </footer>
  )
}
