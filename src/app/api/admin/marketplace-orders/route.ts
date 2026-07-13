import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  requireAdminApi,
  isAdminResponse,
  ORDER_ROLES,
} from "@/lib/admin-auth";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { roles: ORDER_ROLES });
  if (isAdminResponse(auth)) return auth;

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
