"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { FiArrowRight, FiCheckCircle, FiLogOut, FiSearch, FiTool, FiTrash2 } from "react-icons/fi";
import type { SingleValue } from "react-select";
import { deleteMobileWork, readMobileData } from "@/components/daily-work-record/daily-work-record-api";
import { DailyWorkRow, MobileData } from "@/components/daily-work-record/mobile-types";
import { useAuth } from "@/context/auth/AuthContext";

type DailyWorkFilterOption = { value: string; label: string };

const DailyWorkFilterSelect = dynamic(() => import("react-select/async"), {
  ssr: false,
  loading: () => <div className="mt-2 h-[42px] w-full animate-pulse rounded-xl border border-slate-200 bg-[#f7f9fc]" />,
});

export default function MobileDailyWorkRecordPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [data, setData] = useState<MobileData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [repairSearch, setRepairSearch] = useState("");
  const [selectedRepairSearch, setSelectedRepairSearch] = useState<DailyWorkFilterOption | null>(null);
  const initialDateFilters = useRef({
    startDate: currentDateInputValue(),
    endDate: currentDateInputValue(),
  });
  const [startDate, setStartDate] = useState(initialDateFilters.current.startDate);
  const [endDate, setEndDate] = useState(initialDateFilters.current.endDate);
  const [deletingWorkId, setDeletingWorkId] = useState("");
  const refreshSequence = useRef(0);

  const refresh = useCallback(async (
    filters: { search?: string; startDate?: string; endDate?: string } = {},
    enrichDetails = true,
    requestId = ++refreshSequence.current,
  ) => {
    const latest = await readMobileData(undefined, {
      listOnly: "true",
      enrichDetails: String(enrichDetails),
      search: filters.search || "",
      startDate: filters.startDate || "",
      endDate: filters.endDate || "",
    });
    if (requestId === refreshSequence.current) setData(latest);
    return latest;
  }, []);

  useEffect(() => {
    const requestId = ++refreshSequence.current;
    const initialFilters = initialDateFilters.current;
    refresh(initialFilters, false, requestId)
      .then(() => {
        setLoading(false);
        void refresh(initialFilters, true, requestId).catch(() => {
          // Keep the fast list visible if optional detail enrichment fails.
        });
      })
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "ไม่สามารถอ่านข้อมูลได้"))
      .finally(() => setLoading(false));
  }, [refresh]);

  const openPage = (path: string) => {
    setError("");
    router.push(path);
  };

  const loadDailyWorkOptions = useCallback(async (inputValue: string) => {
    try {
      const latest = await readMobileData("dailyWorkOptions", { search: inputValue });
      return (latest.dailyWorkOptions || []).map((option) => ({
        value: option.id,
        label: option.label,
      }));
    } catch {
      return [];
    }
  }, []);

  const searchByDate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (startDate && endDate && startDate > endDate) {
      setError("วันที่ปฏิบัติงานต้องไม่เกินวันที่สิ้นสุด");
      return;
    }

    setRefreshing(true);
    const requestId = ++refreshSequence.current;
    try {
      const filters = { search: repairSearch, startDate, endDate };
      await refresh(filters, false, requestId);
      void refresh(filters, true, requestId).catch(() => {
        // Search results remain usable without the optional detail fields.
      });
    } catch (searchError: unknown) {
      setError(searchError instanceof Error ? searchError.message : "ไม่สามารถค้นหารายการได้");
    } finally {
      setRefreshing(false);
    }
  };

  const logout = async () => {
    await fetch("/web-api/mobile/logout/", { method: "DELETE", credentials: "include" });
    router.replace("/mobile/login");
  };

  const deleteRecord = async (record: DailyWorkRow) => {
    const canDelete = Number(record.projectStatus_id) === 2;
    if (!canDelete || deletingWorkId) return;

    if (!window.confirm(`ยืนยันการลบรายการ ${record.ticket_no || record.Pj_ticket_no || "นี้"} หรือไม่?`)) {
      return;
    }

    setError("");
    setDeletingWorkId(record.work_id);
    try {
      await deleteMobileWork(record.work_id);
      await refresh({ search: repairSearch, startDate, endDate }, false);
    } catch (deleteError: unknown) {
      setError(deleteError instanceof Error ? deleteError.message : "ไม่สามารถลบรายการได้");
    } finally {
      setDeletingWorkId("");
    }
  };

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] text-sm text-slate-500">กำลังตรวจสอบข้อมูลปัจจุบัน...</main>;
  }

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-sm">
          <p className="text-red-600">{error || "ไม่สามารถเข้าใช้งานใบแจ้งซ่อมนี้ได้"}</p>
          <button type="button" className="mt-4 rounded-lg bg-[#0769d9] px-4 py-2 text-white" onClick={() => router.replace("/mobile/login")}>กลับหน้า Login</button>
        </div>
      </main>
    );
  }

  const records = data.records?.length ? data.records : data.record ? [data.record] : [];
  const userName = user?.name || user?.user_name || user?.username || "ผู้ใช้";

  return (
    <main className="mobile-daily-work-record min-h-screen bg-[#f7f9fc] px-4 py-5 text-[#111c3b] sm:px-6 sm:py-8">
      <div className="mx-auto max-w-[480px] space-y-4">
        <div className="flex items-center justify-between rounded-2xl bg-white px-5 py-3 shadow-sm">
          <Image src="/images/logo/logo.svg" alt="PTG logo" width={150} height={37} priority className="h-auto w-[150px]" />
          <div className="min-w-0 text-right">
            <button
              type="button"
              onClick={logout}
              className="group inline-flex max-w-full items-center gap-2 rounded-lg px-2 py-1 text-right hover:bg-slate-100"
              aria-label={`ออกจากระบบ ${userName}`}
            >
              <div className="flex min-w-0 flex-col items-end">
                <span className="max-w-full truncate text-xs font-semibold text-[#132047]">
                  {userName}
                </span>

                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 group-hover:text-slate-700">
                  <FiLogOut aria-hidden="true" />
                  ออกจากระบบ
                </span>
              </div>
            </button>
          </div>
        </div>
        {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

        <section className="space-y-3">
          <ActionButton imageSrc="/images/mobile/dailyworkrecord/daily-work-record-1.png"
            title="เพิ่มใบบันทึกการปฏิบัติงาน" disabled={refreshing} onClick={() => openPage("/mobile/daily-work-record/record")} />
          <ActionButton imageSrc="/images/mobile/dailyworkrecord/daily-work-record-2.png" title="ตรวจงานผู้รับเหมา" disabled={refreshing} onClick={() => openPage("/mobile/daily-work-record/inspect")} />
        </section>

        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">รายการปฏิบัติงานประจำวัน</h2>
            </div>
            <span className="rounded-full bg-[#eaf2ff] px-3 py-1 text-xs font-bold text-[#0b67d8]">{records.length} งาน</span>
          </div>
          <form onSubmit={searchByDate} className="mb-4 rounded-2xl bg-white p-4 shadow-sm">
            <label htmlFor="mobile-daily-work-search" className="block min-w-0 text-xs font-semibold text-slate-600">
              เลขที่ใบแจ้งซ่อม
              <DailyWorkFilterSelect
                instanceId="mobile-daily-work-search-select"
                inputId="mobile-daily-work-search"
                value={selectedRepairSearch}
                cacheOptions
                defaultOptions
                loadOptions={loadDailyWorkOptions}
                onChange={(option) => {
                  const selectedOption = (option ?? null) as SingleValue<DailyWorkFilterOption>;
                  setSelectedRepairSearch(selectedOption);
                  setRepairSearch(selectedOption?.value ?? "");
                }}
                placeholder="ค้นหาเลขที่ใบแจ้งซ่อม"
                noOptionsMessage={() => "ไม่พบรายการ"}
                loadingMessage={() => "กำลังค้นหา..."}
                isClearable
                isSearchable
                className="mt-2 text-sm font-normal text-[#111c3b]"
                styles={{
                  control: (base, state) => ({
                    ...base,
                    minHeight: "42px",
                    borderRadius: "0.75rem",
                    borderColor: state.isFocused ? "#0b67d8" : "#e2e8f0",
                    backgroundColor: "#f7f9fc",
                    boxShadow: state.isFocused ? "0 0 0 2px #dbeafe" : "none",
                    ":hover": { borderColor: "#0b67d8" },
                  }),
                  menu: (base) => ({ ...base, zIndex: 20 }),
                  option: (base) => ({ ...base, fontSize: "0.875rem" }),
                }}
              />
            </label>
            <div className="mt-4 flex justify-between gap-3">
              <label className="w-full flex-col min-w-0 text-xs font-semibold text-slate-600">
                วันที่ปฏิบัติงาน
                <input
                  type="date"
                  value={startDate}
                  placeholder="วว/ดด/ปปปป"
                  onChange={(event) => setStartDate(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-[#f7f9fc] px-3 py-2.5 text-sm text-[#111c3b] outline-none focus:border-[#0b67d8] focus:ring-2 focus:ring-blue-100"
                />
              </label>

              <label className="w-full flex-col min-w-0 text-xs font-semibold text-slate-600">
                ถึงวันที่
                <input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  placeholder="วว/ดด/ปปปป"
                  onChange={(event) => setEndDate(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-[#f7f9fc] px-3 py-2.5 text-sm text-[#111c3b] outline-none focus:border-[#0b67d8] focus:ring-2 focus:ring-blue-100"
                />
              </label>
            </div>
            {/* <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block min-w-0 text-xs font-semibold text-slate-600">
                วันที่ปฏิบัติงาน
                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="mt-2 block w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-[#f7f9fc] px-3 py-2.5 text-sm text-[#111c3b] outline-none focus:border-[#0b67d8] focus:ring-2 focus:ring-blue-100"
                />
              </label>
              <label className="block min-w-0 text-xs font-semibold text-slate-600">
                ถึงวันที่
                <input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="mt-2 block w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-[#f7f9fc] px-3 py-2.5 text-sm text-[#111c3b] outline-none focus:border-[#0b67d8] focus:ring-2 focus:ring-blue-100"
                />
              </label>
            </div> */}
            <button
              type="submit"
              disabled={refreshing}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b67d8] px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FiSearch /> {refreshing ? "กำลังค้นหา..." : "ค้นหา"}
            </button>
          </form>
          <div className="space-y-3">
            {records.map((record) => {
              const isClosed = record.work_statusName === "ส่งงานแล้ว";
              const canDelete = Number(record.projectStatus_id) === 2;
              const canClose = !isClosed && String(record.work_type) === "1";
              const isContractorInspection = String(record.work_type) === "2";
              const workTime = displayWorkTime(record);
              return (
                <div
                  key={record.work_id}
                  className="relative rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-[#0b67d8] hover:shadow-md"
                >
                  <button
                    type="button"
                    disabled={refreshing || Boolean(deletingWorkId)}
                    onClick={() => router.push(`${canClose ? "/mobile/daily-work-record/close" : "/mobile/daily-work-record/view"}?workId=${encodeURIComponent(record.work_id)}`)}
                    className="flex w-full items-center gap-3 p-4 text-left disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-slate-300 text-slate-400">{isClosed ? "✓" : ""}</span>
                    <span className="min-w-0 flex-1">
                      <span className={`flex flex-wrap items-center gap-2 ${canDelete ? "pr-20" : ""}`}>
                        <span className="text-sm font-bold text-[#132047]">{record.ticket_no || record.Pj_ticket_no || data.context.repairCode}</span>
                        <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${isClosed ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{record.work_statusName || "-"}</span>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${isContractorInspection ? "bg-violet-100 text-violet-700" : "bg-blue-100 text-blue-700"}`}>
                          {isContractorInspection ? <FiCheckCircle aria-hidden="true" /> : <FiTool aria-hidden="true" />}
                          {isContractorInspection ? "ตรวจงานผู้รับเหมา" : "ปฏิบัติงานช่าง"}
                        </span>
                      </span>
                      {record.ticket_no && <span className="mt-1 block text-[11px] text-slate-400">ใบแจ้งซ่อม {record.Pj_ticket_no || data.context.repairCode}</span>}
                      <span className="mt-2 block line-clamp-2 text-sm font-semibold leading-5 text-slate-700">{record.problem_detail || "-"}</span>
                      {(record.fullAddress || data.context.fullAddress) && <span className="mt-1 block truncate text-xs text-slate-500">{record.fullAddress || data.context.fullAddress}</span>}
                      <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500"><span>วันที่ {record.work_date || "-"}</span><span>เวลา {workTime}{workTime !== "-" ? " น." : ""}</span></span>
                    </span>
                    <FiArrowRight className="shrink-0 text-xl text-[#132047]" />
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      disabled={refreshing || deletingWorkId === record.work_id}
                      onClick={() => void deleteRecord(record)}
                      className="absolute right-3 top-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-600 shadow-sm transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <FiTrash2 aria-hidden="true" />
                      {deletingWorkId === record.work_id ? "กำลังลบ..." : "ลบรายการ"}
                    </button>
                  )}
                </div>
              );
            })}
            {records.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">{startDate || endDate ? "ไม่พบรายการในช่วงวันที่ที่เลือก" : "ยังไม่มีรายการบันทึก"}</div>}
          </div>
          {records.some((record) => record.work_statusName !== "ส่งงานแล้ว" && String(record.work_type) === "1") && <div className="mt-3 rounded-xl bg-[#eaf2ff] px-4 py-3 text-xs text-[#0b67d8]">เลือกงานที่ต้องการเพื่อไปยังหน้าบันทึกปิดงาน</div>}
        </section>
      </div>
    </main>
  );
}

function currentDateInputValue() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function displayWorkTime(record: DailyWorkRow) {
  // work_type 1 is the technician daily-work record. Contractor inspections
  // store one inspection timestamp in work_time instead.
  const isTechnicianWork = String(record.work_type) === "1" || Boolean(
    record.estimate_start_time || record.estimate_end_time,
  );
  if (!isTechnicianWork) {
    return formatTime(record.work_time) || formatCreatedTime(record.create_date) || "-";
  }

  const start = formatTime(record.estimate_start_time);
  const end = formatTime(record.estimate_end_time);
  return start && end ? `${start} - ${end}` : start || end || formatCreatedTime(record.create_date) || "-";
}

function formatTime(value?: string) {
  const time = String(value || "").trim();
  if (!time) return "";

  const directMatch = time.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (directMatch) {
    const hh = directMatch[1].padStart(2, "0");
    const mm = directMatch[2];
    const ss = (directMatch[3] || "00").padStart(2, "0");
    return `${hh}:${mm}`;
    // return `${hh}:${mm}:${ss}`;
  }

  const dateTimeMatch = time.match(/(?:T|\s)(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (dateTimeMatch) {
    const hh = dateTimeMatch[1].padStart(2, "0");
    const mm = dateTimeMatch[2];
    const ss = (dateTimeMatch[3] || "00").padStart(2, "0");
    // return `${hh}:${mm}:${ss}`;
    return `${hh}:${mm}`;
  }

  return time;
}

function formatCreatedTime(value?: string) {
  return formatTime(value);
}

function ActionButton({ imageSrc, title, disabled, onClick }: { imageSrc: string; title: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className="block w-full overflow-hidden rounded-[28px] text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#0b67d8] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45">
      <Image src={imageSrc} alt={title} width={1448} height={1086} sizes="(max-width: 480px) calc(100vw - 32px), 432px" className="h-auto w-full" />
    </button>
  );
}
