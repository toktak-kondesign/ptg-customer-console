import { DailyWorkRow, DailyWorkSearchOption, MobileData, MobileRepairOption, Technician, WorkDetail } from "./mobile-types";
import callApi, { API_BASE_URL } from "@/services/api";

class MobileApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

async function fetchMobileApi<T>(url: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });
  const responseData = await response.json().catch(() => null);
  if (!response.ok) {
    throw new MobileApiError(
      responseData?.message || "ไม่สามารถดำเนินการได้",
      response.status,
      responseData?.code,
    );
  }
  return responseData as T;
}

function localDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

type UpstreamListResponse = {
  data?: UpstreamListRow[];
};

type ProjectInformation = {
  id?: string | number;
  project_id?: string | number;
  serviceReq?: Array<{ serviceReq_id?: string | number }>;
};

type ProjectInformationResponse = ProjectInformation[] | { data?: ProjectInformation[] };

type SupplierListResponse = {
  data?: Array<{
    supplier_id?: string | number;
    supplier_code?: string;
    supplier_name?: string;
  }>;
};

type DailyWorkSelectRow = {
  ticket_no?: string | number;
  problem_detail?: string;
  id?: string | number;
  text?: string;
  value?: string | number;
  label?: string;
};

type DailyWorkSelectResponse = DailyWorkSelectRow[] | { data?: DailyWorkSelectRow[] };

type UpstreamListRow = Partial<DailyWorkRow> & {
  serviceReq_id?: string | number;
  PjserviceReq_id?: string | number;
  work_id?: string | number;
};

type UpstreamWorkDetail = WorkDetail & {
  work_id?: string | number;
  serviceReq_id?: string | number;
  ticket_no?: string;
  work_time?: string;
  work_type?: string | number;
  work_status?: string | number;
  problem_detail?: string;
  Projectinformation?: {
    project_id?: string | number | null;
    project_name?: string;
    address?: string;
  } | null;
};

const workSummaryCache = new Map<string, { expiresAt: number; detail: UpstreamWorkDetail }>();
const workSummaryCacheTtl = 5 * 60 * 1000;

function apiUrl(path: string) {
  return `${API_BASE_URL}${path.replace(/^\//, "")}`;
}

function sameId(left: unknown, right: unknown) {
  return String(left ?? "") === String(right ?? "");
}

function findProjectId(projects: ProjectInformation[], repairId: string) {
  const project = projects.find((item) =>
    (item.serviceReq || []).some((repair) => sameId(repair.serviceReq_id, repairId)),
  );
  return project?.id ?? project?.project_id;
}

function projectRecords(response: ProjectInformationResponse) {
  return Array.isArray(response) ? response : response.data || [];
}

function supplierOptions(response: SupplierListResponse): NonNullable<MobileData["suppliers"]> {
  return (response.data || [])
    .filter((supplier) => supplier.supplier_id != null)
    .map((supplier) => ({
      id: String(supplier.supplier_id),
      text: supplier.supplier_code
        ? `[${supplier.supplier_code}] ${supplier.supplier_name || ""}`.trim()
        : supplier.supplier_name || "",
    }));
}

function dailyWorkOptions(response: DailyWorkSelectResponse): DailyWorkSearchOption[] {
  const rows = Array.isArray(response) ? response : response.data || [];
  return rows.flatMap((item) => {
    const id = item.ticket_no ?? item.id ?? item.value;
    if (id == null || String(id).trim() === "") return [];

    const problemDetail = String(item.problem_detail || "").trim();
    const fallbackLabel = String(item.text || item.label || "").trim();
    return [{
      id: String(id),
      label: [
        `[${String(id)}]`,
        problemDetail || fallbackLabel,
      ].filter(Boolean).join(" "),
    }];
  });
}

function supplierListUrl(search: string) {
  const query = new URLSearchParams({
    page: "1",
    perPage: "50",
    order: "running_no",
    sort: "asc",
    search,
  });
  return apiUrl(`v1/supplier/list?${query.toString()}`);
}

function workStatusName(status: unknown) {
  return String(status) === "2"
    ? "ส่งงานแล้ว"
    : String(status) === "1"
      ? "เข้าทำงานแล้ว"
      : "-";
}

function apiError(error: unknown, fallback: string) {
  const responseMessage = (error as { response?: { data?: { message?: string } } })
    ?.response?.data?.message;
  return new Error(
    responseMessage || (error instanceof Error ? error.message : fallback),
  );
}

function responseErrorMessage(responseData: unknown) {
  if (typeof responseData === "string") return responseData.trim();
  if (!responseData || typeof responseData !== "object") return "";

  const response = responseData as { messages?: unknown; errors?: unknown; message?: unknown; error?: unknown };
  const nestedMessages = flattenErrorMessages(response.messages);
  if (nestedMessages) return nestedMessages;
  const validationErrors = flattenErrorMessages(response.errors);
  if (validationErrors) return validationErrors;
  if (typeof response.message === "string") return response.message;
  if (typeof response.error === "string") return response.error;
  return "";
}

function flattenErrorMessages(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (!value || typeof value !== "object") return "";
  return Object.values(value)
    .flatMap((item) => Array.isArray(item) ? item : [item])
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .join(" ");
}

async function loadContext() {
  const result = await fetchMobileApi<{ payload: MobileData["context"] }>(
    "/web-api/mobile/context/",
    { method: "GET", cache: "no-store" },
  );
  return result.payload;
}

async function loadRecords(search: string, startDate = "", endDate = "") {
  const query = new URLSearchParams({
    page: "1",
    perPage: "100",
    order: "id",
    sort: "desc",
    search,
    project_id: "",
    status: "",
    start_date: startDate,
    end_date: endDate,
    engineer_id: "",
    foreman_id: "",
    contractor_id: "",
  });
  const body = await callApi<UpstreamListResponse | UpstreamListRow[]>(
    apiUrl(`v1/daily-work-record/list?${query.toString()}`),
  );
  const rows = Array.isArray(body) ? body : body?.data || [];

  return rows
    .filter((item) => item.work_id != null)
    .map((item): DailyWorkRow => ({
      ...item,
      work_id: String(item.work_id),
      ticket_no: item.ticket_no,
      PjserviceReq_id: String(item.PjserviceReq_id || item.serviceReq_id || ""),
      Pj_ticket_no: item.Pj_ticket_no || "",
      create_date: item.create_date,
      work_statusName: item.work_statusName || workStatusName(item.work_status),
    }));
}

async function enrichRecordsWithTime(records: DailyWorkRow[]) {
  const recordsToEnrich = records.filter((record) =>
    record.work_type == null || record.work_type === "" ||
    (!record.estimate_start_time && !record.estimate_end_time && !record.work_time && !record.create_date),
  );
  const details = new Map<string, UpstreamWorkDetail>();
  const concurrency = 10;
  let nextIndex = 0;

  await Promise.all(Array.from({ length: Math.min(concurrency, recordsToEnrich.length) }, async () => {
    while (nextIndex < recordsToEnrich.length) {
      const record = recordsToEnrich[nextIndex++];
      const cached = workSummaryCache.get(record.work_id);
      if (cached && cached.expiresAt > Date.now()) {
        details.set(record.work_id, cached.detail);
        continue;
      }
      try {
        const detail = await callApi<UpstreamWorkDetail>(
          apiUrl(`v1/daily-work-record/view/${encodeURIComponent(record.work_id)}`),
        );
        details.set(record.work_id, detail);
        workSummaryCache.set(record.work_id, { expiresAt: Date.now() + workSummaryCacheTtl, detail });
        if (workSummaryCache.size > 500) {
          const oldestKey = workSummaryCache.keys().next().value;
          if (oldestKey) workSummaryCache.delete(oldestKey);
        }
      } catch {
        // Preserve the list data if an individual record can no longer be read.
      }
    }
  }));

  return records.map((record) => {
    const detail = details.get(record.work_id);
    if (!detail) return record;
    return {
      ...record,
      create_date: record.create_date || detail.create_date,
      estimate_start_time: record.estimate_start_time || detail.estimate_start_time,
      estimate_end_time: record.estimate_end_time || detail.estimate_end_time,
      work_time: record.work_time || detail.work_time,
      work_type: record.work_type || detail.work_type,
    };
  });
}

async function resolveWorkId(context: MobileData["context"]) {
  if (context.workId) return context.workId;
  const grouped = await callApi<Record<string, Array<{ work_id?: string; serviceReq_id?: string }>>>(
    apiUrl(`v1/daily-work-record/work-id-by-service-req-id/${encodeURIComponent(context.repairId)}`),
  );
  return Object.values(grouped || {})
    .flat()
    .find((item) => sameId(item.serviceReq_id, context.repairId))?.work_id;
}

function normalizeDetail(detail: UpstreamWorkDetail, editMode: boolean): UpstreamWorkDetail {
  return {
    ...detail,
    technicians: Array.isArray(detail?.technicians)
      ? detail.technicians.map((technician) => {
          const item = technician as Technician & {
            staff_id?: number;
            staff_name?: string;
            action_name?: string;
          };
          return {
            ...item,
            running_no: Number(editMode ? item.running_no ?? item.staff_id : item.staff_id ?? item.running_no),
            full_name: String(item.full_name ?? item.staff_name ?? item.action_name ?? ""),
            selected: item.selected ?? !editMode,
          };
        })
      : [],
  };
}

async function readMobileDataDirect(include?: string, params?: Record<string, string>) {
  try {
    const context = await loadContext();
    const listOnly = params?.listOnly === "true";
    const requestedWorkId = params?.workId;
    const requiresDetailScope = Boolean(requestedWorkId || params?.editMode === "true");
    const baseRepair: MobileData["repair"] = {
      serviceReq_id: String(context.repairId),
      ticket_no: context.repairCode,
      problem_detail: context.workTitle,
      project_id: null,
      fullAddress: context.fullAddress,
    };

    if (!requiresDetailScope && include) {
      const result: MobileData = {
        context,
        repair: baseRepair,
        record: null,
        recordDetail: null,
      };

      if (include === "technicians") {
        result.technicians = await callApi<Technician[]>(
          apiUrl(`v1/daily-work-record/technician-list/${encodeURIComponent(params?.date || localDate())}`),
        );
      } else if (include === "repairOptions") {
        const [repairOptions, projects] = await Promise.all([
          callApi<MobileRepairOption[]>(apiUrl("v1/select/serviceReq-daily-work"), "POST", { search: "", length: "-1" }),
          callApi<ProjectInformationResponse>(apiUrl("v1/select/project-information"), "POST", { search: "", length: "-1", include_PJserviceReq: true }),
        ]);
        result.repairOptions = repairOptions.map((repair) => ({
          ...repair,
          project_id: repair.project_id ?? findProjectId(projectRecords(projects), repair.serviceReq_id) ?? null,
        }));
      } else if (include === "dailyWorkOptions") {
        const response = await callApi<DailyWorkSelectResponse>(
          apiUrl("v1/select/daily-work-record"),
          "POST",
          { search: params?.search || "" },
        );
        console.log("[Mobile daily work] /v1/select/daily-work-record response:", response);
        result.dailyWorkOptions = dailyWorkOptions(response);
      } else if (include === "suppliers") {
        const suppliers = await callApi<SupplierListResponse>(
          supplierListUrl(params?.search || ""),
        );
        result.suppliers = supplierOptions(suppliers);
      } else if (include === "categories") {
        const repairId = params?.repairId || String(context.repairId);
        if (!repairId) throw new Error("กรุณาเลือกใบแจ้งซ่อม");
        result.categories = await callApi<MobileData["categories"]>(
          apiUrl("v1/select/PJserviceReqBOQL2"),
          "POST",
          { search: "", serviceReq_id: repairId },
        ).catch((error: { status?: number; response?: { status?: number } }) => {
          if ((error?.status ?? error?.response?.status) === 404) return [];
          throw error;
        });
      }

      return result;
    }

    const listedRecords = await loadRecords(
      params?.search || (context.scope === "all" ? "" : context.repairCode || ""),
      params?.startDate || "",
      params?.endDate || "",
    );
    const enrichDetails = params?.enrichDetails !== "false";
    const records = listOnly && enrichDetails ? await enrichRecordsWithTime(listedRecords) : listedRecords;

    if (listOnly && !requestedWorkId && !include) {
      return {
        context,
        repair: baseRepair,
        record: null,
        recordDetail: null,
        records,
      } satisfies MobileData;
    }

    if (!requiresDetailScope) {
      return {
        context,
        repair: baseRepair,
        record: null,
        recordDetail: null,
        records,
      } satisfies MobileData;
    }

    const workId = requestedWorkId || (context.scope === "all" ? undefined : await resolveWorkId(context));
    if (!workId) throw new Error("ไม่พบรายการปฏิบัติงานของใบแจ้งซ่อมนี้");
    const selectedListRecord = requestedWorkId
      ? records.find((item) => sameId(item.work_id, requestedWorkId))
      : undefined;

    const isEditMode = params?.editMode === "true";
    const detailEndpoint = isEditMode ? "dataEdit" : "view";
    const detail = normalizeDetail(await callApi<UpstreamWorkDetail>(
      apiUrl(`v1/daily-work-record/${detailEndpoint}/${encodeURIComponent(workId)}`),
    ), isEditMode);
    if (context.scope !== "all" && !sameId(detail.serviceReq_id, context.repairId)) {
      throw new Error("รายการปฏิบัติงานไม่ตรงกับใบแจ้งซ่อมนี้");
    }

    const project = detail.Projectinformation;
    const repair: MobileData["repair"] = {
      serviceReq_id: String(detail.serviceReq_id || context.repairId),
      ticket_no: selectedListRecord?.Pj_ticket_no || context.repairCode || detail.ticket_no || "",
      problem_detail: detail.problem_detail || selectedListRecord?.problem_detail || context.workTitle,
      project_id: project?.project_id ?? null,
      fullAddress: context.fullAddress || project?.address,
    };
    const record: DailyWorkRow = {
      work_id: String(detail.work_id || workId),
      ticket_no: detail.ticket_no,
      PjserviceReq_id: String(detail.serviceReq_id || context.repairId),
      Pj_ticket_no: selectedListRecord?.Pj_ticket_no || context.repairCode || detail.ticket_no || "",
      work_date: selectedListRecord?.work_date || detail.work_date,
      create_date: selectedListRecord?.create_date || detail.create_date,
      estimate_start_time: selectedListRecord?.estimate_start_time || detail.estimate_start_time,
      estimate_end_time: selectedListRecord?.estimate_end_time || detail.estimate_end_time,
      work_time: selectedListRecord?.work_time || detail.work_time,
      work_status: detail.work_status,
      work_statusName: selectedListRecord?.work_statusName || workStatusName(detail.work_status),
      project_name: selectedListRecord?.project_name || context.projectName,
      problem_detail: detail.problem_detail || selectedListRecord?.problem_detail || context.workTitle,
      fullAddress: context.fullAddress || project?.address,
      work_type: selectedListRecord?.work_type || detail.work_type,
    };
    const result: MobileData = {
      context,
      repair,
      record,
      recordDetail: detail,
      records,
    };

    if (include === "closeData") {
      const workDate = detail.work_date || record.work_date;
      if (!workDate) throw new Error("ไม่พบวันที่ปฏิบัติงาน");
      const [categories, technicians] = await Promise.all([
        callApi<MobileData["categories"]>(
          apiUrl("v1/select/PJserviceReqBOQL2"),
          "POST",
          { search: "", serviceReq_id: repair.serviceReq_id },
        ).catch((error: unknown) => {
          const status = (error as { status?: number; response?: { status?: number } })?.status
            ?? (error as { response?: { status?: number } })?.response?.status;
          // Keep deployed/mobile-direct behavior consistent with the admin
          // close form when this repair has no BOQ L2 categories.
          if (status === 404) return [];
          throw error;
        }),
        callApi<Technician[]>(
          apiUrl(`v1/daily-work-record/technician-list/${encodeURIComponent(workDate)}`),
        ),
      ]);
      result.categories = categories;
      result.technicians = technicians;
    } else if (include === "technicians") {
      result.technicians = await callApi<Technician[]>(
        apiUrl(`v1/daily-work-record/technician-list/${encodeURIComponent(params?.date || localDate())}`),
      );
    } else if (include === "suppliers") {
      result.suppliers = await callApi<MobileData["suppliers"]>(
        apiUrl("v1/select/suppliers"),
        "POST",
        { search: "" },
      );
    } else if (include === "categories") {
      result.categories = await callApi<MobileData["categories"]>(
        apiUrl("v1/select/PJserviceReqBOQL2"),
        "POST",
        { search: "", serviceReq_id: repair.serviceReq_id },
      );
    }

    return result;
  } catch (error) {
    throw apiError(error, "ไม่สามารถอ่านข้อมูลจากระบบหลักได้ กรุณาลองใหม่อีกครั้ง");
  }
}

export async function readMobileData(include?: string, params?: Record<string, string>) {
  const hostname = typeof window === "undefined" ? "" : window.location.hostname;
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  if (!isLocal) return readMobileDataDirect(include, params);

  const searchParams = new URLSearchParams();
  if (include) {
    searchParams.set("include", include);
    searchParams.set("date", localDate());
  }
  Object.entries(params || {}).forEach(([key, value]) => searchParams.set(key, value));
  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
  return fetchMobileApi<MobileData>(`/web-api/mobile/daily-work-record/${query}`, {
    method: "GET",
    cache: "no-store",
  });
}

export function writeMobileData(form: FormData) {
  const hostname = typeof window === "undefined" ? "" : window.location.hostname;
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";

  // Local development already works through the Next.js proxy. On a deployed
  // host, submit multipart data exactly like the existing Daily Work Record
  // pages so files and nested form fields reach the API unchanged.
  if (!isLocal) {
    const action = String(form.get("action") || "");
    const workId = String(form.get("work_id") || "");
    const endpoints: Record<string, string> = {
      insert: "v1/daily-work-record/insert",
      inspect: "v1/daily-work-record/insertSuppliers",
      close: `v1/daily-work-record/closingworkMobile/${encodeURIComponent(workId)}`,
    };
    const endpoint = endpoints[action];

    if (!endpoint || (action === "close" && !workId)) {
      return Promise.reject(new Error("ข้อมูลสำหรับบันทึกไม่ครบถ้วน"));
    }

    form.delete("action");
    form.delete("work_id");
    return callApi<unknown>(`${API_BASE_URL}${endpoint}`, "POST", form).catch((error) => {
      const responseData = error?.response?.data;
      const message = responseErrorMessage(responseData);
      throw new Error(message || error?.message || "ไม่สามารถบันทึกข้อมูลได้");
    });
  }

  return fetchMobileApi<unknown>("/web-api/mobile/daily-work-record/", {
    method: "POST",
    body: form,
  });
}

export function deleteMobileWork(workId: string) {
  const hostname = typeof window === "undefined" ? "" : window.location.hostname;
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";

  if (!isLocal) {
    return callApi<unknown>(
      `${API_BASE_URL}v1/daily-work-record/delete/${encodeURIComponent(workId)}`,
      "DELETE",
    ).catch((error) => {
      const responseData = error?.response?.data;
      const message = responseErrorMessage(responseData);
      throw new Error(message || error?.message || "ไม่สามารถลบข้อมูลได้");
    });
  }

  const query = new URLSearchParams({ workId });
  return fetchMobileApi<unknown>(`/web-api/mobile/daily-work-record/?${query.toString()}`, {
    method: "DELETE",
  });
}

export function appendValue(form: FormData, key: string, value: unknown) {
  form.append(key, String(value ?? ""));
}

export function localMobileDate() {
  return localDate();
}
