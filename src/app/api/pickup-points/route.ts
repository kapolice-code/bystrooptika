import { NextResponse } from "next/server";
import { getPickupPoints } from "@/lib/pickup-points";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const city = searchParams.get("city")?.slice(0, 100) ?? undefined;
  const providerParam = searchParams.get("provider") ?? undefined;
  const provider =
    providerParam === "cdek" || providerParam === "yandex"
      ? providerParam
      : undefined;

  const latRaw = searchParams.get("lat");
  const lngRaw = searchParams.get("lng");
  const lat = latRaw ? Number(latRaw) : undefined;
  const lng = lngRaw ? Number(lngRaw) : undefined;
  const coords =
    lat != null &&
    lng != null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
      ? { lat, lng }
      : undefined;

  try {
    const points = await getPickupPoints(city, provider, coords);
    return NextResponse.json({ points });
  } catch (error) {
    console.error(
      "[pickup-points] fetch failed:",
      error instanceof Error ? error.message : "unknown",
    );
    return NextResponse.json({ points: [] }, { status: 200 });
  }
}
