import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const storeModuleService = req.scope.resolve(Modules.STORE)
  const [store] = await storeModuleService.listStores()

  res.json({
    store: {
      name: store?.name || "Store",
    },
  })
}
