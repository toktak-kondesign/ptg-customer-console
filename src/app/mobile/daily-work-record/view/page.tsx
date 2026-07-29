"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiPrinter } from "react-icons/fi";
import { MobilePageShell, PageError } from "@/components/daily-work-record/MobileStepUi";
import { readMobileData } from "@/components/daily-work-record/daily-work-record-api";
import { MobileData } from "@/components/daily-work-record/mobile-types";

export default function MobileDailyWorkViewPage() {
  const router = useRouter();
  const [data, setData] = useState<MobileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (workId: string) => {
    const latest = await readMobileData(undefined, { workId });
    setData(latest);
  }, []);

  useEffect(() => {
    const workId = new URLSearchParams(window.location.search).get("workId");
    if (!workId) {
      setError("ไม่พบรายการปฏิบัติงานที่ต้องการดู");
      setLoading(false);
      return;
    }
    load(workId)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "ไม่สามารถอ่านข้อมูลได้"))
      .finally(() => setLoading(false));
  }, [load]);

  if (loading) return <LoadingPage />;
  if (!data) return <ErrorPage message={error} onBack={() => router.back()} />;

  const detail = data.recordDetail;
  const beforeImages = detail?.preOperation_image_array || [];
  const workTimeRange = formatWorkTimeRange(
    detail?.estimate_start_time || data.record?.estimate_start_time,
    detail?.estimate_end_time || data.record?.estimate_end_time,
  );

  return (
    <MobilePageShell title="รายละเอียดการปฏิบัติงาน" onBack={() => router.back()}>
      <div className="mb-4 flex justify-end print:hidden">
        <button type="button" onClick={() => window.print()} className="flex items-center gap-2 rounded-xl bg-[#0769d9] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#055bbc]"><FiPrinter /> พิมพ์ข้อมูล</button>
      </div>

      <PageError message={error} />

      <div className="space-y-4 text-[#111c3b]">
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">สถานะงาน</h2>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">{data.record?.work_statusName || "-"}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <Info label="วันที่ปฏิบัติงาน" value={data.record?.work_date || detail?.work_date || "-"} />
            <Info label="เวลา" value={workTimeRange} />
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">ผู้ปฏิบัติงาน</h2>
          <div className="mt-3 divide-y divide-slate-100">
            {(detail?.technicians || []).map((worker, index) => <div key={`${worker.running_no}-${index}`} className="flex items-center justify-between gap-3 py-3 text-sm"><span className="font-semibold">{worker.full_name || `ผู้ปฏิบัติงาน ${index + 1}`}</span><span className="text-right text-xs text-slate-500"><span className="block whitespace-nowrap">เวลา {workTimeRange}</span><span className="mt-1 block">จำนวน (ชม.) {formatWorkHours(worker.working_hours || detail?.estimate_work_time)}</span></span></div>)}
            {!detail?.technicians?.length && <p className="py-3 text-sm text-slate-500">ไม่พบข้อมูลผู้ปฏิบัติงาน</p>}
          </div>
        </section>

        <ImageSection
          title="รูปภาพก่อนปฏิบัติงาน"
          subtitle="รูปภาพที่บันทึกตอนเข้างาน"
          images={beforeImages}
          emptyMessage="ไม่มีรูปภาพก่อนปฏิบัติงาน"
        />

        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">รายการปฏิบัติงาน</h2>
          <div className="mt-3 space-y-5">
            {(detail?.workRecordsList || []).map((item, index) => (
              <article key={item.workList_id || index} className="overflow-hidden rounded-xl border border-slate-200">
                <div className="bg-[#eaf2ff] px-4 py-3">
                  <p className="text-sm font-bold text-[#132047]">รายการที่ {index + 1}</p>
                  <p className="mt-1 text-xs text-slate-500">ความคืบหน้า {item.progress}%{item.units ? ` · ${item.units}` : ""}{item.work_qty != null ? ` · จำนวน ${item.work_qty}` : ""}</p>
                </div>
                <div className="p-4">
                  <p className="whitespace-pre-line text-sm leading-6 text-slate-700">{item.description || "ไม่มีรายละเอียดรายการปฏิบัติงาน"}</p>
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <ImageSection
                      compact
                      title="รูปภาพหลังปฏิบัติงาน"
                      subtitle="รูปภาพของรายการนี้"
                      images={item.afterWork_image_array || []}
                      emptyMessage="ไม่มีรูปภาพหลังปฏิบัติงาน"
                    />
                  </div>
                </div>
              </article>
            ))}
            {!detail?.workRecordsList?.length && <p className="py-3 text-sm text-slate-500">ไม่พบรายการปฏิบัติงาน</p>}
          </div>
        </section>
      </div>
    </MobilePageShell>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-[#f7f9fc] p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 whitespace-nowrap font-bold">{value}</p></div>;
}

function formatWorkTimeRange(start?: string, end?: string) {
  const startTime = formatTime(start);
  const endTime = formatTime(end);
  return startTime && endTime ? `${startTime} - ${endTime}` : startTime || endTime || "-";
}

function formatTime(value?: string) {
  const time = String(value || "").trim();
  return /^\d{1,2}:\d{2}:\d{2}$/.test(time) ? time.slice(0, 5) : time;
}

function formatWorkHours(value?: string | number) {
  const hours = String(value ?? "").trim();
  if (!hours) return "-";
  const wholeHours = hours.match(/^(\d+):00$/);
  if (wholeHours) return wholeHours[1];
  return hours.replace(/^0+(?=\d)/, "").replace(/\.0+$/, "") || "0";
}

function ImageSection({ title, subtitle, images, emptyMessage, compact = false }: { title: string; subtitle: string; images: string[]; emptyMessage: string; compact?: boolean }) {
  return (
    <section className={compact ? "print:break-inside-avoid" : "rounded-2xl bg-white p-5 shadow-sm print:break-inside-avoid"}>
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      {images.length > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {images.map((src, index) => <img key={`${src}-${index}`} src={src} alt={`${title} ${index + 1}`} className="aspect-square w-full rounded-xl object-cover" />)}
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-[#f7f9fc] p-5 text-center text-sm text-slate-500">{emptyMessage}</div>
      )}
    </section>
  );
}

function LoadingPage() {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] text-sm text-slate-500">กำลังโหลดข้อมูล...</main>;
}

function ErrorPage({ message, onBack }: { message: string; onBack: () => void }) {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-sm"><p className="text-red-600">{message || "ไม่สามารถอ่านข้อมูลได้"}</p><button type="button" onClick={onBack} className="mt-4 rounded-lg bg-[#0769d9] px-4 py-2 text-white">ย้อนกลับ</button></div></main>;
}
