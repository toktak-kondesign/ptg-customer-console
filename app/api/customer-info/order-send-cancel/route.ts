import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const PDF_API_URL = process.env.PDF_API_URL || "http://localhost:3400";

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const upstream = await fetch(
      `${PDF_API_URL}/api/customer-info/order-send-cancel`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      },
    );
    const data: unknown = await upstream.json();
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      { status: "error", error: "ไม่สามารถเชื่อมต่อบริการยกเลิกใบขึ้นสินค้าได้" },
      { status: 502 },
    );
  }
}
