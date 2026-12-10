import { NextRequest, NextResponse } from "next/server";
import {
  fetchMobileUpstream,
  getAuthenticatedAccessToken,
  getMobileAuthErrorCode,
  getMobileContext,
  upstreamResponse,
} from "@/lib/mobile-daily-work-context";

export const runtime = "nodejs";

type RepairRequest = {
  serviceReq_id: string;
  ticket_no: string;
  engineerName?: string;
  foremanName?: string;
  problem_detail?: string;
  project_id?: string | number | null;
  fullAddress?: string;
};

type MobileRepairOption = {
  serviceReq_id: string;
  ticket_no: string;
  project_id?: string | number | null;
  projectStatus_id?: string | number | null;
  problem_detail?: string;
  fullAddress?: string;
  project_name?: string;
  projectName?: string;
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

type DailyWorkRow = {
  work_id: string;
  ticket_no?: string;
  PjserviceReq_id: string;
  Pj_ticket_no: string;
  work_date?: string;
  create_date?: string;
  estimate_start_time?: string;
  estimate_end_time?: string;
  estimate_work_time?: string | number;
  work_time?: string;
  work_status?: number | string;
  work_statusName?: string;
  projectStatus_id?: number | string | null;
  project_name?: string;
  problem_detail?: string;
  fullAddress?: string;
  work_type?: number | string;
  [key: string]: unknown;
};

type MobileWorkDetail = {
  work_id: string;
  serviceReq_id: string;
  ticket_no?: string;
  work_date?: string;
  create_date?: string;
  estimate_start_time?: string;
  estimate_end_time?: string;
  estimate_work_time?: string | number;
  work_time?: string;
  work_type?: number | string;
  work_status?: number | string;
  projectStatus_id?: number | string | null;
  problem_detail?: string;
  project_id?: string | number | null;
  Projectinformation?: {
    project_id?: string | number | null;
    project_name?: string;
    address?: string;
  } | null;
  technicians?: unknown[];
  workRecordsList?: unknown[];
};

function sameId(left: unknown, right: unknown) {
  return String(left ?? "") === String(right ?? "");
}

function workStatusName(status: unknown) {
  return String(status) === "2"
    ? "ส่งงานแล้ว"
    : String(status) === "1"
      ? "เข้าทำงานแล้ว"
      : "-";
}

function isClosedRecord(record: DailyWorkRow) {
  return String(record.work_status) === "2" || record.work_statusName === "ส่งงานแล้ว";
}

type UpstreamDailyWorkRecord = {
  work_id?: string | number;
  serviceReq_id?: string | number;
  ticket_no?: string;
  work_date?: string;
  create_date?: string;
  estimate_start_time?: string;
  estimate_end_time?: string;
  work_time?: string;
  work_status?: number | string;
  work_type?: number | string;
  Pj_ticket_no?: string;
  PjserviceReq_id?: string | number;
  project_name?: string;
  problem_detail?: string;
  work_statusName?: string;
  projectStatus_id?: number | string | null;
};

const workSummaryCache = new Map<string, { expiresAt: number; detail: MobileWorkDetail }>();
const workSummaryCacheTtl = 5 * 60 * 1000;

async function loadSystemRecords(
  accessToken: string,
  search: string,
  hostname: string,
  startDate = "",
  endDate = "",
  includeTimes = false,
) {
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
  const response = await fetchMobileUpstream(
    accessToken,
    `/v1/daily-work-record/list?${query.toString()}`,
    { method: "GET" },
    hostname,
  );
  const result = await upstreamResponse(response);
  console.log(
  "Mobile List result:",
  JSON.stringify(result, null, 2)
);
  if (!result.ok) throw new Error(`Upstream request failed: ${result.status}`);

  const body = result.body as { data?: UpstreamDailyWorkRecord[] } | UpstreamDailyWorkRecord[];
  const candidates = Array.isArray(body) ? body : body?.data || [];

  const records = candidates
    .map((item) => ({
      work_id: String(item.work_id),
      ticket_no: item.ticket_no,
      PjserviceReq_id: String(item.PjserviceReq_id || item.serviceReq_id || ""),
      Pj_ticket_no: item.Pj_ticket_no || "",
      work_date: item.work_date,
      create_date: item.create_date,
      estimate_start_time: item.estimate_start_time,
      estimate_end_time: item.estimate_end_time,
      work_time: item.work_time,
      work_status: item.work_status,
      work_statusName: item.work_statusName || workStatusName(item.work_status),
      projectStatus_id: item.projectStatus_id,
      work_type: item.work_type,
      project_name: item.project_name,
      problem_detail: item.problem_detail,
    }));

  if (!includeTimes) return records;
  return enrichSystemRecordsWithTime(records, accessToken, hostname);
}

async function enrichSystemRecordsWithTime(
  records: DailyWorkRow[],
  accessToken: string,
  hostname: string,
) {
  const recordsToEnrich = records.filter((record) =>
    record.work_type == null || record.work_type === "" ||
    (!record.estimate_start_time && !record.estimate_end_time && !record.work_time && !record.create_date),
  );
  const details = new Map<string, MobileWorkDetail>();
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
        const response = await fetchMobileUpstream(
          accessToken,
          `/v1/daily-work-record/view/${encodeURIComponent(record.work_id)}`,
          { method: "GET" },
          hostname,
        );
        const result = await upstreamResponse(response);
        if (result.ok) {
          const detail = result.body as MobileWorkDetail;
          details.set(record.work_id, detail);
          workSummaryCache.set(record.work_id, { expiresAt: Date.now() + workSummaryCacheTtl, detail });
          if (workSummaryCache.size > 500) {
            const oldestKey = workSummaryCache.keys().next().value;
            if (oldestKey) workSummaryCache.delete(oldestKey);
          }
        }
      } catch {
        // Keep the original row when its detail endpoint cannot be read.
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

async function upstreamJson(
  accessToken: string,
  path: string,
  body: unknown,
  hostname: string,
  emptyOnNotFound = false,
) {
  const response = await fetchMobileUpstream(accessToken, path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }, hostname);
  const result = await upstreamResponse(response);
  if (emptyOnNotFound && result.status === 404) return [];
  if (!result.ok) throw new Error(`Upstream request failed: ${result.status}`);
  return result.body;
}

async function loadSupplierOptions(
  accessToken: string,
  search: string,
  hostname: string,
) {
  const query = new URLSearchParams({
    page: "1",
    perPage: "50",
    order: "running_no",
    sort: "asc",
    search,
  });
  const response = await fetchMobileUpstream(
    accessToken,
    `/v1/supplier/list?${query.toString()}`,
    { method: "GET" },
    hostname,
  );
  const result = await upstreamResponse(response);
  if (!result.ok) throw new Error(`Upstream request failed: ${result.status}`);

  const suppliers = (result.body as SupplierListResponse)?.data || [];
  return suppliers
    .filter((supplier) => supplier.supplier_id != null)
    .map((supplier) => ({
      id: String(supplier.supplier_id),
      text: supplier.supplier_code
        ? `[${supplier.supplier_code}] ${supplier.supplier_name || ""}`.trim()
        : supplier.supplier_name || "",
    }));
}

function normalizeDailyWorkOptions(response: DailyWorkSelectResponse) {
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

function findProjectId(projects: ProjectInformation[], repairId: string) {
  const project = projects.find((item) =>
    (item.serviceReq || []).some((repair) => sameId(repair.serviceReq_id, repairId)),
  );
  return project?.id ?? project?.project_id;
}

function projectRecords(response: ProjectInformationResponse) {
  return Array.isArray(response) ? response : response.data || [];
}

async function loadProjectId(accessToken: string, repairId: string, hostname: string) {
  const projects = await upstreamJson(
    accessToken,
    "/v1/select/project-information",
    { search: "", length: "-1", include_PJserviceReq: true },
    hostname,
  ) as ProjectInformationResponse;
  return findProjectId(projectRecords(projects), repairId);
}

function upstreamErrorMessage(body: unknown) {
  if (typeof body === "string") return body.trim();
  if (!body || typeof body !== "object" || Array.isArray(body)) return "";
  const response = body as { message?: unknown; error?: unknown; errors?: unknown; messages?: unknown };
  // Some API responses retain a generic `message` and put the useful reason
  // in `messages`, for example: { messages: { error: "..." } }.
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

async function loadCurrentScope(request: NextRequest, requestedWorkId?: string, editMode = false) {
  const accessToken = getAuthenticatedAccessToken(request);
  const context = getMobileContext(request);
  const repairRequestNo = context.repairCode;

  let workId = requestedWorkId || context.workId;
  let selectedListRecord: DailyWorkRow | undefined;
  let selectedListRecordsPromise: Promise<DailyWorkRow[]> | undefined;
  if (requestedWorkId) {
    selectedListRecordsPromise = loadSystemRecords(accessToken, repairRequestNo || "", request.nextUrl.hostname);
  }
  if (!workId) {
    const workIdResponse = await fetchMobileUpstream(
      accessToken,
      `/v1/daily-work-record/work-id-by-service-req-id/${encodeURIComponent(String(context.repairId))}`,
      { method: "GET" },
      request.nextUrl.hostname,
    );
    const workIdResult = await upstreamResponse(workIdResponse);
    if (!workIdResult.ok) throw new Error(`Upstream request failed: ${workIdResult.status}`);
    const grouped = workIdResult.body as Record<string, Array<{ work_id?: string; serviceReq_id?: string }>>;
    const candidates = Object.values(grouped || {}).flat();
    workId = candidates.find((item) => sameId(item.serviceReq_id, context.repairId))?.work_id;
  }
  if (!workId) throw new Error("ไม่พบรายการปฏิบัติงานของใบแจ้งซ่อมนี้");

  const detailResponse = await fetchMobileUpstream(
    accessToken,
    `/v1/daily-work-record/${editMode ? "dataEdit" : "view"}/${encodeURIComponent(workId)}`,
    { method: "GET" },
    request.nextUrl.hostname,
  );
  const detailResult = await upstreamResponse(detailResponse);
  if (!detailResult.ok) throw new Error(`Upstream request failed: ${detailResult.status}`);

  const rawRecordDetail = detailResult.body as MobileWorkDetail;
  console.log("[Mobile daily work] workRecordsList:", rawRecordDetail.workRecordsList);
  if (selectedListRecordsPromise) {
    const systemRecords = await selectedListRecordsPromise;
    selectedListRecord = systemRecords.find((item) => sameId(item.work_id, requestedWorkId));
  }
  const recordDetail: MobileWorkDetail = {
    ...rawRecordDetail,
    technicians: Array.isArray(rawRecordDetail?.technicians)
      ? rawRecordDetail.technicians.map((technician) => {
          const item = technician as Record<string, unknown>;
          return {
            ...item,
            // The old view endpoint calls these fields staff_id/staff_name.
            // Mobile components use the same normalized shape as technician-list.
            running_no: Number(editMode ? item.running_no ?? item.staff_id : item.staff_id ?? item.running_no),
            full_name: String(item.full_name ?? item.staff_name ?? item.action_name ?? ""),
            selected: item.selected ?? !editMode,
          };
        })
      : [],
  };
  if (!recordDetail || (context.scope !== "all" && !sameId(recordDetail.serviceReq_id, context.repairId))) {
    throw new Error("รายการปฏิบัติงานไม่ตรงกับใบแจ้งซ่อมนี้");
  }

  const projectInformation = recordDetail.Projectinformation;
  const repair: RepairRequest = {
    serviceReq_id: String(recordDetail.serviceReq_id),
    ticket_no: selectedListRecord?.Pj_ticket_no || repairRequestNo || recordDetail.ticket_no || "",
    problem_detail: recordDetail.problem_detail || selectedListRecord?.problem_detail || context.workTitle,
    project_id: projectInformation?.project_id ?? null,
    fullAddress: context.fullAddress || projectInformation?.address,
  };
  const record: DailyWorkRow = {
    work_id: String(recordDetail.work_id),
    ticket_no: recordDetail.ticket_no,
    PjserviceReq_id: String(recordDetail.serviceReq_id),
    Pj_ticket_no: selectedListRecord?.Pj_ticket_no || repairRequestNo || recordDetail.ticket_no || "",
    work_date: selectedListRecord?.work_date || recordDetail.work_date,
    create_date: selectedListRecord?.create_date || recordDetail.create_date,
    estimate_start_time: selectedListRecord?.estimate_start_time || recordDetail.estimate_start_time,
    estimate_end_time: selectedListRecord?.estimate_end_time || recordDetail.estimate_end_time,
    work_time: selectedListRecord?.work_time || recordDetail.work_time,
    work_status: recordDetail.work_status,
    work_statusName: selectedListRecord?.work_statusName || workStatusName(recordDetail.work_status),
    projectStatus_id: selectedListRecord?.projectStatus_id ?? recordDetail.projectStatus_id,
    project_name: selectedListRecord?.project_name || context.projectName,
    problem_detail: recordDetail.problem_detail || selectedListRecord?.problem_detail || context.workTitle,
    fullAddress: context.fullAddress || projectInformation?.address,
    work_type: selectedListRecord?.work_type || recordDetail.work_type,
  };

  return { accessToken, context, repair, record, recordDetail };
}

export async function GET(request: NextRequest) {
  try {
    const requestedWorkId = request.nextUrl.searchParams.get("workId") || undefined;
    const include = request.nextUrl.searchParams.get("include");
    const listOnly = request.nextUrl.searchParams.get("listOnly") === "true";
    const enrichDetails = request.nextUrl.searchParams.get("enrichDetails") !== "false";
    const editMode = request.nextUrl.searchParams.get("editMode") === "true";
    const search = request.nextUrl.searchParams.get("search") || "";
    const startDate = request.nextUrl.searchParams.get("startDate") || "";
    const endDate = request.nextUrl.searchParams.get("endDate") || "";
    const requestedRepairId = request.nextUrl.searchParams.get("repairId") || "";
    const accessToken = getAuthenticatedAccessToken(request);
    const context = getMobileContext(request);
    const requiresDetailScope = Boolean(requestedWorkId || editMode);
    const baseRepair = {
      serviceReq_id: String(context.repairId),
      ticket_no: context.repairCode,
      problem_detail: context.workTitle,
      project_id: null,
      fullAddress: context.fullAddress,
    };

    // Selection pages only need one lookup. Avoid loading the complete Daily
    // Work list before every technician, repair, supplier, or category request.
    if (!requiresDetailScope && include) {
      const fastResult: Record<string, unknown> = {
        context,
        repair: baseRepair,
        record: null,
        recordDetail: null,
      };

      if (include === "technicians") {
        const date = request.nextUrl.searchParams.get("date");
        if (!date) throw new Error("Work date is required");
        const response = await fetchMobileUpstream(
          accessToken,
          `/v1/daily-work-record/technician-list/${encodeURIComponent(date)}`,
          { method: "GET" },
          request.nextUrl.hostname,
        );
        const responseResult = await upstreamResponse(response);
        if (!responseResult.ok) throw new Error(`Upstream request failed: ${responseResult.status}`);
        fastResult.technicians = responseResult.body;
        return NextResponse.json(fastResult);
      }

      if (include === "repairOptions") {
        const [repairOptions, projects] = await Promise.all([
          upstreamJson(accessToken, "/v1/select/serviceReq-daily-work", { search: "", length: "-1" }, request.nextUrl.hostname) as Promise<MobileRepairOption[]>,
          upstreamJson(accessToken, "/v1/select/project-information", { search: "", length: "-1", include_PJserviceReq: true }, request.nextUrl.hostname) as Promise<ProjectInformationResponse>,
        ]);
        fastResult.repairOptions = repairOptions.map((repair) => ({
          ...repair,
          project_id: repair.project_id ?? findProjectId(projectRecords(projects), repair.serviceReq_id) ?? null,
        }));
        return NextResponse.json(fastResult);
      }

      if (include === "dailyWorkOptions") {
        const options = await upstreamJson(
          accessToken,
          "/v1/select/daily-work-record",
          { search },
          request.nextUrl.hostname,
        ) as DailyWorkSelectResponse;
        console.log("[Mobile daily work] /v1/select/daily-work-record response:", options);
        fastResult.dailyWorkOptions = normalizeDailyWorkOptions(options);
        return NextResponse.json(fastResult);
      }

      if (include === "suppliers") {
        fastResult.suppliers = await loadSupplierOptions(
          accessToken,
          search,
          request.nextUrl.hostname,
        );
        return NextResponse.json(fastResult);
      }

      if (include === "categories") {
        const serviceReqId = requestedRepairId || String(context.repairId || "");
        if (!serviceReqId) throw new Error("Repair request is required");
        fastResult.categories = await upstreamJson(
          accessToken,
          "/v1/select/PJserviceReqBOQL2",
          { search: "", serviceReq_id: serviceReqId },
          request.nextUrl.hostname,
          true,
        );
        return NextResponse.json(fastResult);
      }
    }

    const scope = requiresDetailScope
      ? await loadCurrentScope(request, requestedWorkId, editMode)
      : null;
    const result: Record<string, unknown> = {
      context,
      repair: scope?.repair || baseRepair,
      record: scope?.record || null,
      recordDetail: scope?.recordDetail || null,
      records: requiresDetailScope
        ? scope?.record ? [scope.record] : []
        : await loadSystemRecords(
            accessToken,
            search || (context.scope === "all" ? "" : String(context.repairCode || "")),
            request.nextUrl.hostname,
            startDate,
            endDate,
            listOnly && enrichDetails,
          ),
    };

    if (include === "closeData") {
      const serviceReqId = scope?.repair.serviceReq_id || String(context.repairId);
      const workDate = scope?.recordDetail.work_date || scope?.record.work_date;
      if (!serviceReqId) throw new Error("Repair request is required");
      if (!workDate) throw new Error("Work date is required");

      const [categories, technicians] = await Promise.all([
        (async () => {
          const response = await fetchMobileUpstream(
            accessToken,
            "/v1/select/PJserviceReqBOQL2",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ search: "", serviceReq_id: serviceReqId }),
            },
            request.nextUrl.hostname,
          );
          const responseResult = await upstreamResponse(response);
          // Match the admin close form: a repair without BOQ L2 categories is
          // valid and should leave the category selector empty.
          if (responseResult.status === 404) return [];
          if (!responseResult.ok) throw new Error(`Upstream request failed: ${responseResult.status}`);
          return responseResult.body;
        })(),
        (async () => {
          const response = await fetchMobileUpstream(
            accessToken,
            `/v1/daily-work-record/technician-list/${encodeURIComponent(workDate)}`,
            { method: "GET" },
            request.nextUrl.hostname,
          );
          const responseResult = await upstreamResponse(response);
          if (!responseResult.ok) throw new Error(`Upstream request failed: ${responseResult.status}`);
          return responseResult.body;
        })(),
      ]);
      result.categories = categories;
      result.technicians = technicians;
    }

    if (include === "technicians") {
      const date = request.nextUrl.searchParams.get("date");
      if (!date) throw new Error("Work date is required");
      const techniciansResponse = await fetchMobileUpstream(
        accessToken,
        `/v1/daily-work-record/technician-list/${encodeURIComponent(date)}`,
        { method: "GET" },
        request.nextUrl.hostname,
      );
      const techniciansResult = await upstreamResponse(techniciansResponse);
      if (!techniciansResult.ok) throw new Error(`Upstream request failed: ${techniciansResult.status}`);
      result.technicians = techniciansResult.body;
    }

    if (include === "repairOptions") {
      const repairOptions = await upstreamJson(
        accessToken,
        "/v1/select/serviceReq-daily-work",
        { search: "", length: "-1" },
        request.nextUrl.hostname,
      ) as MobileRepairOption[];
      const projects = await upstreamJson(
        accessToken,
        "/v1/select/project-information",
        { search: "", length: "-1", include_PJserviceReq: true },
        request.nextUrl.hostname,
      ) as ProjectInformationResponse;
      const enrichedRepairOptions = repairOptions.map((repair) => ({
        ...repair,
        project_id: repair.project_id ?? findProjectId(projectRecords(projects), repair.serviceReq_id) ?? null,
      }));
      result.repairOptions = enrichedRepairOptions;
    }

    if (include === "suppliers") {
      result.suppliers = await loadSupplierOptions(
        accessToken,
        search,
        request.nextUrl.hostname,
      );
    }

    if (include === "categories") {
      const serviceReqId = requestedRepairId || scope?.repair.serviceReq_id || String(context.repairId);
      if (!serviceReqId) throw new Error("Repair request is required");
      result.categories = await upstreamJson(
        accessToken,
        "/v1/select/PJserviceReqBOQL2",
        { search: "", serviceReq_id: serviceReqId },
        request.nextUrl.hostname,
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("[Mobile daily work] Read failed", error);
    const message = error instanceof Error ? error.message : "";
    const authCode = getMobileAuthErrorCode(error);
    const upstreamStatus = message.match(/^Upstream request failed: (\d+)$/)?.[1];
    const status = authCode
      ? 401
      : upstreamStatus && [401, 403, 404, 409].includes(Number(upstreamStatus))
        ? Number(upstreamStatus)
        : 502;
    return NextResponse.json(
      {
        message: authCode
          ? "กรุณาเข้าสู่ระบบ Mobile ใหม่อีกครั้ง"
          : "ไม่สามารถอ่านข้อมูลจากระบบหลักได้ กรุณาลองใหม่อีกครั้ง",
        ...(authCode ? { code: authCode } : {}),
      },
      { status },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const incoming = await request.formData();
    const action = String(incoming.get("action") || "");
    if (!["insert", "inspect", "close"].includes(action)) {
      return NextResponse.json({ message: "ไม่รู้จักประเภทการบันทึก" }, { status: 400 });
    }

    const requestedWorkId = action === "close"
      ? String(incoming.get("work_id") || "")
      : undefined;
    if (action === "close" && !requestedWorkId) {
      return NextResponse.json(
        { message: "ไม่พบเลขที่บันทึกประจำวันที่ต้องการปิดงาน" },
        { status: 400 },
      );
    }

    const accessToken = getAuthenticatedAccessToken(request);
    const context = getMobileContext(request);
    const requiresExistingWork = action === "close";
    const scope = requiresExistingWork
      ? await loadCurrentScope(request, requestedWorkId)
      : null;
    if (scope && isClosedRecord(scope.record)) {
      return NextResponse.json(
        {
          success: false,
          code: "JOB_ALREADY_CLOSED",
          message: "งานนี้ถูกปิดแล้ว ไม่สามารถบันทึกข้อมูลเพิ่มเติมได้",
        },
        { status: 409 },
      );
    }
    if (action === "close" && scope && String(scope.recordDetail.work_type) !== "1") {
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_WORK_TYPE",
          message: "รายการตรวจงานผู้รับเหมาไม่ต้องบันทึกปิดงาน",
        },
        { status: 409 },
      );
    }
    const forwarded = new FormData();

    for (const [key, value] of incoming.entries()) {
      if (key === "action" || key === "serviceReq_id" || key === "project_id" || key === "work_id") {
        continue;
      }
      if (typeof value === "string") {
        forwarded.append(key, value);
      } else {
        forwarded.append(key, value, value.name);
      }
    }

    let endpoint = "/v1/daily-work-record/insert";
    if (action === "insert") {
      const repairId = String(incoming.get("serviceReq_id") || context.repairId || "");
      if (!repairId) {
        return NextResponse.json(
          { message: "กรุณาเลือกใบแจ้งซ่อม" },
          { status: 400 },
        );
      }
      forwarded.append("serviceReq_id", repairId);
    } else if (action === "inspect") {
      const repairId = String(incoming.get("serviceReq_id") || scope?.repair.serviceReq_id || context.repairId || "");
      const requestedProjectId = incoming.get("project_id") || scope?.repair.project_id;
      const projectId = requestedProjectId || await loadProjectId(accessToken, repairId, request.nextUrl.hostname);
      if (!repairId) {
        return NextResponse.json(
          { message: "กรุณาเลือกใบแจ้งซ่อม" },
          { status: 400 },
        );
      }
      endpoint = "/v1/daily-work-record/insertSuppliers";
      forwarded.append("project_id", projectId == null || projectId === "" ? "" : String(projectId));
      forwarded.append("serviceReq_id", repairId);
    } else if (action === "close") {
      if (!scope) {
        throw new Error("Mobile work context is required");
      }
      endpoint = `/v1/daily-work-record/closingworkMobile/${encodeURIComponent(scope.record.work_id)}`;
    }

    const response = await fetchMobileUpstream(accessToken, endpoint, {
      method: "POST",
      body: forwarded,
    }, request.nextUrl.hostname);
    const result = await upstreamResponse(response);
    if (!result.ok) {
      const message = upstreamErrorMessage(result.body) || "ไม่สามารถบันทึกข้อมูลจากระบบหลักได้";
      const body = result.body && typeof result.body === "object" && !Array.isArray(result.body)
        ? { ...result.body as Record<string, unknown>, message }
        : { message };
      return NextResponse.json(body, { status: result.status });
    }
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    console.error("[Mobile daily work] Write failed", error);
    const message = error instanceof Error ? error.message : "";
    const authCode = getMobileAuthErrorCode(error);
    const upstreamStatus = message.match(/^Upstream request failed: (\d+)$/)?.[1];
    const status = authCode
      ? 401
      : upstreamStatus && [401, 403, 404, 409, 422].includes(Number(upstreamStatus))
        ? Number(upstreamStatus)
        : 409;
    return NextResponse.json(
      {
        success: false,
        code: authCode || (upstreamStatus ? "UPSTREAM_ERROR" : "WRITE_FAILED"),
        message: authCode
          ? "กรุณาเข้าสู่ระบบ Mobile ใหม่อีกครั้ง"
          : "ไม่สามารถบันทึกข้อมูลปัจจุบันได้ กรุณารีเฟรชแล้วลองใหม่",
      },
      { status },
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const workId = request.nextUrl.searchParams.get("workId")?.trim();
    if (!workId) {
      return NextResponse.json({ message: "ไม่พบรายการปฏิบัติงานที่ต้องการลบ" }, { status: 400 });
    }

    const accessToken = getAuthenticatedAccessToken(request);
    const scope = await loadCurrentScope(request, workId);
    if (Number(scope.record.projectStatus_id) !== 2) {
      return NextResponse.json(
        { message: "ลบได้เฉพาะรายการที่มีสถานะโครงการเป็น 2 เท่านั้น" },
        { status: 409 },
      );
    }

    const response = await fetchMobileUpstream(
      accessToken,
      `/v1/daily-work-record/delete/${encodeURIComponent(workId)}`,
      { method: "DELETE" },
      request.nextUrl.hostname,
    );
    const result = await upstreamResponse(response);
    if (!result.ok) {
      const message = upstreamErrorMessage(result.body) || "ไม่สามารถลบข้อมูลจากระบบหลักได้";
      const body = result.body && typeof result.body === "object" && !Array.isArray(result.body)
        ? { ...result.body as Record<string, unknown>, message }
        : { message };
      return NextResponse.json(body, { status: result.status });
    }

    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    console.error("[Mobile daily work] Delete failed", error);
    const message = error instanceof Error ? error.message : "";
    const authCode = getMobileAuthErrorCode(error);
    const upstreamStatus = message.match(/^Upstream request failed: (\d+)$/)?.[1];
    const status = authCode
      ? 401
      : upstreamStatus && [401, 403, 404, 409, 422].includes(Number(upstreamStatus))
        ? Number(upstreamStatus)
        : 409;
    return NextResponse.json(
      {
        success: false,
        code: authCode || (upstreamStatus ? "UPSTREAM_ERROR" : "DELETE_FAILED"),
        message: authCode
          ? "กรุณาเข้าสู่ระบบ Mobile ใหม่อีกครั้ง"
          : message || "ไม่สามารถลบข้อมูลได้ กรุณารีเฟรชแล้วลองใหม่",
      },
      { status },
    );
  }
}
