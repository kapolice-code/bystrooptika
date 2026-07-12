import { NextResponse } from "next/server";
import { getFrameById } from "@/lib/frames";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const frame = await getFrameById(id);
  if (!frame || !frame.isActive) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }
  return NextResponse.json({ frame });
}
