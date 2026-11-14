import { NextRequest, NextResponse } from "next/server";

const PO_API_BASE_URL =
  process.env.PO_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.API_BASE_URL ||
  "http://localhost";

function getUploadBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "").replace(/\/v1$/, "");
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await context.params;
    const decoded = decodeURIComponent(filename || "").trim();
    const safeFilename = decoded.replace(/\.\./g, "").replace(/[/\\]/g, "");

    if (!safeFilename) {
      return NextResponse.json(
        { status: false, message: "filename is required" },
        { status: 400 }
      );
    }

    const uploadBaseUrl = getUploadBaseUrl(PO_API_BASE_URL);
    const upstreamUrl = `${uploadBaseUrl}/uploads/po-file/${encodeURIComponent(safeFilename)}`;

    const upstreamRes = await fetch(upstreamUrl, {
      method: "GET",
      cache: "no-store",
    });

    if (!upstreamRes.ok) {
      return NextResponse.json(
        {
          status: false,
          message: `ไม่สามารถโหลดไฟล์ PDF ได้ (HTTP ${upstreamRes.status})`,
        },
        { status: upstreamRes.status }
      );
    }

    const arrayBuffer = await upstreamRes.arrayBuffer();

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${safeFilename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to proxy PO quotation PDF file";
    return NextResponse.json(
      {
        status: false,
        message,
      },
      { status: 500 }
    );
  }
}
