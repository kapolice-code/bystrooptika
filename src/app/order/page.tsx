import { getCatalogItems } from "@/lib/lens-catalog-items";
import { getFrameById } from "@/lib/frames";
import { OrderPageClient } from "@/components/order/OrderPageClient";

export const dynamic = "force-dynamic";

export default async function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ frame?: string }>;
}) {
  const { frame: frameId } = await searchParams;

  const [catalogItems, frame] = await Promise.all([
    getCatalogItems(),
    frameId ? getFrameById(frameId) : Promise.resolve(null),
  ]);

  return (
    <OrderPageClient
      catalogItems={catalogItems}
      initialFramePrice={frame?.price ?? 0}
    />
  );
}
