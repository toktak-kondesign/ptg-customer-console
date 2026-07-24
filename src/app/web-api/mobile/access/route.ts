import { NextRequest, NextResponse } from "next/server";
import { getWebAuthenticatedAccessToken } from "@/lib/mobile-daily-work-context";

export async function GET(request: NextRequest) {
  const repairId = request.nextUrl.searchParams.get("repairId")?.trim();
  const repairCode = request.nextUrl.searchParams.get("repairCode")?.trim();
  if (!repairId || !repairCode) {
    return NextResponse.json({ message: "ไม่พบ QR Code สำหรับเข้าใช้งาน" }, { status: 400 });
  }

  return NextResponse.json({
    payload: {
      repairId,
      repairCode,
      workId: request.nextUrl.searchParams.get("workId")?.trim() || undefined,
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    getWebAuthenticatedAccessToken(request);
  } catch {
    return NextResponse.json(
      { message: "กรุณาเข้าสู่ระบบก่อนสร้าง QR Code", code: "AUTH_REQUIRED" },
      { status: 401 },
    );
  }

  try {
    const body = await request.json();
    if (!body?.repairRequestId || !body?.repairRequestNo || !body?.workId) {
      return NextResponse.json(
        { message: "ข้อมูลใบแจ้งซ่อมไม่ครบถ้วน" },
        { status: 400 },
      );
    }

    return NextResponse.json({
      repairId: String(body.repairRequestId),
      repairCode: String(body.repairRequestNo),
      workId: String(body.workId),
      projectName: body.projectName ? String(body.projectName) : undefined,
      workTitle: body.workTitle ? String(body.workTitle) : undefined,
      fullAddress: body.fullAddress ? String(body.fullAddress) : undefined,
    });
  } catch (error) {
    console.error("[Mobile access] Failed to create token", error);
    return NextResponse.json(
      { message: "ไม่สามารถสร้าง QR Code ได้" },
      { status: 500 },
    );
  }
}
