import { NextRequest, NextResponse } from "next/server";

const PO_API_BASE_URL =
  process.env.PO_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.API_BASE_URL ||
  "http://localhost";

const PO_CLIENT_ID =
  process.env.PO_CLIENT_ID ||
  process.env.REPAIR_REQUEST_CLIENT_ID ||
  "44ba3b95-469a-4a7c-9c60-6063bac48b44";

const PO_CLIENT_SECRET =
  process.env.PO_CLIENT_SECRET ||
  process.env.REPAIR_REQUEST_CLIENT_SECRET ||
  "c30bdb6086ebcb212d8461fee736bf7d5354c5c240f2fba4b73af5435a8bf75e";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ poNumberTemp: string }> }
) {
  try {
    const { poNumberTemp } = await context.params;

    if (!poNumberTemp || !poNumberTemp.trim()) {
      return NextResponse.json(
        { status: false, message: "poNumberTemp is required" },
        { status: 400 }
      );
    }

    const contentType = req.headers.get("content-type") || "";
    const encodedTempNo = encodeURIComponent(poNumberTemp.trim());
    const upstreamUrl = `${PO_API_BASE_URL}/v1/po-request/update/${encodedTempNo}`;

    const upstreamHeaders: Record<string, string> = {
      accept: "application/json",
      "X-Client-Id": PO_CLIENT_ID,
      "X-Client-Secret": PO_CLIENT_SECRET,
    };
    let upstreamBody: BodyInit;
    let upstreamMethod: "POST" | "PUT" = "PUT";

    if (contentType.includes("multipart/form-data")) {
      // PHP only populates $_POST and $_FILES on POST for multipart/form-data
      upstreamMethod = "POST";
      const incomingForm = await req.formData();
      const upstreamForm = new FormData();
      for (const [key, val] of incomingForm.entries()) {
        if (typeof val === "object" && val !== null && "arrayBuffer" in val) {
          const fileObj = val as File;
          upstreamForm.append(key, fileObj, fileObj.name || "document.pdf");
        } else {
          upstreamForm.append(key, String(val));
        }
      }
      upstreamBody = upstreamForm;
    } else {
      const body = await req.json();
      upstreamHeaders["Content-Type"] = "application/json";
      upstreamBody = JSON.stringify(body);
    }

    const upstreamRes = await fetch(upstreamUrl, {
      method: upstreamMethod,
      headers: upstreamHeaders,
      body: upstreamBody,
      cache: "no-store",
    });

    const rawText = await upstreamRes.text();
    let parsed: unknown;
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      parsed = { raw: rawText };
    }

    return NextResponse.json(parsed, { status: upstreamRes.status });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to proxy PO request update";
    return NextResponse.json(
      {
        status: false,
        message,
      },
      { status: 500 }
    );
  }
}

export { PUT as POST };
