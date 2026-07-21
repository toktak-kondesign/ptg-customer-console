import { NextRequest, NextResponse } from "next/server";
import {
  createMobileAccessToken,
  verifyMobileAccessToken,
} from "@/lib/mobile-daily-work-context";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("access")?.trim();
  if (!token) {
    return NextResponse.json({ message: "ไม่พบ QR Code สำหรับเข้าใช้งาน" }, { status: 400 });
  }

  try {
    return NextResponse.json({ payload: verifyMobileAccessToken(token) });
  } catch {
    return NextResponse.json(
      { message: "QR Code ไม่ถูกต้องหรือหมดอายุแล้ว" },
      { status: 401 },
    );
  }
}

export async function POST(request: NextRequest) {
  const user = request.cookies.get("user")?.value;
  const accessToken = request.cookies.get("accessToken")?.value;
  if (!user || !accessToken || accessToken === "undefined") {
    return NextResponse.json({ message: "กรุณาเข้าสู่ระบบก่อนสร้าง QR Code" }, { status: 401 });
  }

  try {
    const body = await request.json();
    if (!body?.repairRequestId || !body?.repairRequestNo || !body?.workId) {
      return NextResponse.json(
        { message: "ข้อมูลใบแจ้งซ่อมไม่ครบถ้วน" },
        { status: 400 },
      );
    }

    const access = createMobileAccessToken({
      repairRequestId: body.repairRequestId,
      repairRequestNo: String(body.repairRequestNo),
      workId: String(body.workId),
      projectName: body.projectName ? String(body.projectName) : undefined,
      workTitle: body.workTitle ? String(body.workTitle) : undefined,
      fullAddress: body.fullAddress ? String(body.fullAddress) : undefined,
    });

    return NextResponse.json({ access });
  } catch (error) {
    console.error("[Mobile access] Failed to create token", error);
    return NextResponse.json(
      { message: "ไม่สามารถสร้าง QR Code ได้" },
      { status: 500 },
    );
  }
}
