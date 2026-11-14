import { PoRequestInterface } from "@/types/po";

export interface PoCreateResponse {
  status?: boolean | string;
  statusCode?: number;
  message?: string;
  data?: any;
  result?: any;
  error?: any;
  [key: string]: any;
}

function buildPoRequestFormData(
  payload: Partial<PoRequestInterface>,
  pdfFile?: File | null
): FormData {
  const formData = new FormData();
  const binaryFile: Blob | null =
    (pdfFile as any)?.originFileObj instanceof Blob
      ? (pdfFile as any).originFileObj
      : pdfFile instanceof Blob
        ? pdfFile
        : null;
  const fileName =
    (pdfFile as any)?.name ||
    (binaryFile instanceof File ? binaryFile.name : "") ||
    "document.pdf";

  Object.entries(payload).forEach(([key, value]) => {
    if (key === "file_pdf") {
      if (binaryFile) {
        formData.append("file_pdf", binaryFile, fileName);
      } else if (typeof value === "string" && value) {
        formData.append("file_pdf", value);
      }
      return;
    }

    if (key === "items") {
      formData.append("items", JSON.stringify(value ?? []));
      return;
    }

    if (value !== null && value !== undefined) {
      formData.append(
        key,
        typeof value === "object" ? JSON.stringify(value) : String(value)
      );
    }
  });

  if (binaryFile && !formData.has("file_pdf")) {
    formData.append("file_pdf", binaryFile, fileName);
  }

  return formData;
}

/**
 * Service function สำหรับส่งคำขอสร้างใบจัดซื้อ (PO)
 * @param payload ข้อมูลใบสั่งซื้อตามโครงสร้าง PoRequestInterface
 * @param pdfFile ไฟล์ใบเสนอราคา (.pdf) ที่แนบ (ถ้ามี)
 * @returns ผลลัพธ์จาก API
 */
export async function createPoRequest(
  payload: PoRequestInterface,
  pdfFile?: File | null
): Promise<PoCreateResponse> {
  try {
    const formData = buildPoRequestFormData(payload, pdfFile);
    const res = await fetch("/b-api/v1/po-request/create", {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
      body: formData,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      console.error("createPoRequest failed with status:", res.status, data);
      return {
        status: false,
        statusCode: res.status,
        message: data?.message || `Request failed with status ${res.status}`,
        error: data?.error || data,
      };
    }

    return {
      status: true,
      statusCode: res.status,
      ...data,
    };
  } catch (error: any) {
    console.error("createPoRequest exception:", error);
    return {
      status: false,
      statusCode: 500,
      message: error?.message || "Network error",
      error: String(error),
    };
  }
}

export async function getPoRequestByTempNumber(
  poNumberTemp: string
): Promise<any> {
  try {
    const res = await fetch(
      `/b-api/v1/po-request/by-po-number-temp/${encodeURIComponent(poNumberTemp)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        status: false,
        statusCode: res.status,
        message: data?.message || `Request failed with status ${res.status}`,
        error: data?.error || data,
      };
    }

    return {
      status: true,
      statusCode: res.status,
      ...data,
    };
  } catch (error: any) {
    console.error("getPoRequestByTempNumber exception:", error);
    return {
      status: false,
      statusCode: 500,
      message: error?.message || "Network error",
      error: String(error),
    };
  }
}

export async function updatePoRequest(
  poNumberTemp: string,
  payload: Partial<PoRequestInterface>,
  pdfFile?: File | null
): Promise<PoCreateResponse> {
  try {
    const formData = buildPoRequestFormData(payload, pdfFile);
    const res = await fetch(
      `/b-api/v1/po-request/update/${encodeURIComponent(poNumberTemp)}`,
      {
        method: "PUT",
        headers: {
          Accept: "application/json",
        },
        body: formData,
      }
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      console.error("updatePoRequest failed with status:", res.status, data);
      return {
        status: false,
        statusCode: res.status,
        message: data?.message || `Request failed with status ${res.status}`,
        error: data?.error || data,
      };
    }

    return {
      status: true,
      statusCode: res.status,
      ...data,
    };
  } catch (error: any) {
    console.error("updatePoRequest exception:", error);
    return {
      status: false,
      statusCode: 500,
      message: error?.message || "Network error",
      error: String(error),
    };
  }
}
