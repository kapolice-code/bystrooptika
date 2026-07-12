import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const orders = await prisma.marketplaceOrder.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      statusLogs: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });
  return NextResponse.json({ orders });
}
