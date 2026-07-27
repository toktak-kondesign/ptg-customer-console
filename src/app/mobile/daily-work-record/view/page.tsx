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
  const title = data.repair.problem_detail || data.context.workTitle || "-";
  const beforeImages = detail?.preOperation_image_array || [];
  const afterImages = (detail?.workRecordsList || []).flatMap((item) => item.afterWork_image_array || []);

  return (
    <MobilePageShell title="รายละเอียดบันทึกงาน" subtitle={data.repair.ticket_no || data.context.repairCode} onBack={() => router.back()}>
      <div className="mb-4 flex justify-end print:hidden">
        <button type="button" onClick={() => window.print()} className="flex items-center gap-2 rounded-xl bg-[#0769d9] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#055bbc]"><FiPrinter /> พิมพ์ข้อมูล</button>
      </div>

      <PageError message={error} />

      <div className="space-y-4 text-[#111c3b]">
        <section className="rounded-2xl bg-[#132047] p-5 text-white shadow-sm">
          <p className="text-xs text-blue-200">Mobile Daily Work</p>
          <h2 className="mt-2 text-2xl font-bold">{data.repair.ticket_no || data.context.repairCode}</h2>
          <p className="mt-3 text-sm leading-6 text-slate-200">{title}</p>
          {(data.context.projectName || data.context.fullAddress) && <p className="mt-3 text-xs text-slate-300">{data.context.projectName || ""}{data.context.fullAddress ? ` · ${data.context.fullAddress}` : ""}</p>}
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">สถานะงาน</h2>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">{data.record?.work_statusName || "-"}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <Info label="วันที่ปฏิบัติงาน" value={data.record?.work_date || detail?.work_date || "-"} />
            <Info label="เวลาเริ่มงาน" value={data.record?.estimate_start_time || detail?.estimate_start_time || "-"} />
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">ผู้ปฏิบัติงาน</h2>
          <div className="mt-3 divide-y divide-slate-100">
            {(detail?.technicians || []).map((worker, index) => <div key={`${worker.running_no}-${index}`} className="flex items-center justify-between gap-3 py-3 text-sm"><span className="font-semibold">{worker.full_name || `ผู้ปฏิบัติงาน ${index + 1}`}</span><span className="text-slate-500">เริ่ม {worker.start_time || "-"}</span></div>)}
            {!detail?.technicians?.length && <p className="py-3 text-sm text-slate-500">ไม่พบข้อมูลผู้ปฏิบัติงาน</p>}
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">รายการปฏิบัติงาน</h2>
          <div className="mt-3 space-y-3">
            {(detail?.workRecordsList || []).map((item, index) => <div key={item.workList_id || index} className="rounded-xl bg-[#f7f9fc] p-3 text-sm"><p className="font-semibold">{item.description || "รายการปฏิบัติงาน"}</p><p className="mt-1 text-xs text-slate-500">ความคืบหน้า {item.progress}%{item.units ? ` · ${item.units}` : ""}{item.work_qty != null ? ` · จำนวน ${item.work_qty}` : ""}</p></div>)}
            {!detail?.workRecordsList?.length && <p className="py-3 text-sm text-slate-500">ไม่พบรายการปฏิบัติงาน</p>}
          </div>
        </section>

        {(beforeImages.length > 0 || afterImages.length > 0) && (
          <>
            <ImageSection
              title="รูปภาพก่อนปฏิบัติงาน"
              subtitle="รูปภาพที่บันทึกตอนเข้างาน"
              images={beforeImages}
              emptyMessage="ไม่มีรูปภาพก่อนปฏิบัติงาน"
            />
            <ImageSection
              title="รูปภาพหลังปฏิบัติงาน"
              subtitle="รูปภาพที่บันทึกตอนปิดงาน"
              images={afterImages}
              emptyMessage="ไม่มีรูปภาพหลังปฏิบัติงาน"
            />
          </>
        )}
      </div>
    </MobilePageShell>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-[#f7f9fc] p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 font-bold">{value}</p></div>;
}

function ImageSection({ title, subtitle, images, emptyMessage }: { title: string; subtitle: string; images: string[]; emptyMessage: string }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm print:break-inside-avoid">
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
