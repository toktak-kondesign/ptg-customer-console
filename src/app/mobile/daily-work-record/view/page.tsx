"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiX, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { MobilePageShell, PageError } from "@/components/daily-work-record/MobileStepUi";
import { readMobileData } from "@/components/daily-work-record/daily-work-record-api";
import { MobileData } from "@/components/daily-work-record/mobile-types";

export default function MobileDailyWorkViewPage() {
  const router = useRouter();
  const [data, setData] = useState<MobileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lightboxIndex, setLightboxIndex] = useState<{ images: string[]; index: number } | null>(null);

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
  const isInspection = Number(data.record?.work_type ?? detail?.work_type) === 2;
  const inspectionDescription = (detail?.workRecordsList || [])
    .map((item) => item.description?.trim())
    .filter(Boolean)
    .join("\n");
  const workTimeRange = isInspection
    ? formatTime(detail?.create_date || data.record?.create_date)
    : formatWorkTimeRange(
      detail?.estimate_start_time || data.record?.estimate_start_time,
      detail?.estimate_end_time || data.record?.estimate_end_time,
    );;
  return (
    <>
      <MobilePageShell title="รายละเอียดการปฏิบัติงาน" onBack={() => router.back()}>
        <PageError message={error} />

        <div className="space-y-4 text-[#111c3b]">
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">{isInspection ? "วันที่ตรวจงาน" : "สถานะงาน"}</h2>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">{data.record?.work_statusName || "-"}</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <Info label="วันที่ปฏิบัติงาน" value={data.record?.work_date || detail?.work_date || "-"} />
              <Info label="เวลา" value={workTimeRange ? workTimeRange + " น." : "-"} />
            </div>
          </section>
          {!isInspection ? (
            <section className="rounded-2xl bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold">ผู้ปฏิบัติงาน</h2>

              <div className="mt-3 divide-y divide-slate-100">
                {(detail?.technicians ?? []).map((worker, index) => (
                  <div
                    key={worker.running_no ?? `technician-${index}`}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <span className="font-semibold">
                      {worker.full_name || `ผู้ปฏิบัติงาน ${index + 1}`}
                    </span>

                    <span className="text-right text-xs text-slate-500">
                      <span className="block whitespace-nowrap">
                        เวลา {formatTimeWithUnit(workTimeRange)}
                      </span>

                      <span className="mt-1 block">
                        จำนวน{' '}
                        {formatWorkHoursWithUnit(
                          worker.working_hours ?? detail?.estimate_work_time
                        )}{' '}
                        (ชม.)
                      </span>
                    </span>
                  </div>
                ))}

                {!detail?.technicians?.length && (
                  <p className="py-3 text-sm text-slate-500">
                    ไม่พบข้อมูลผู้ปฏิบัติงาน
                  </p>
                )}
              </div>
            </section>
          ) : (
            <section className="rounded-2xl bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold">ผลการตรวจงาน</h2>
              <p className="mt-3 whitespace-pre-line text-sm text-slate-500">
                {inspectionDescription || "ไม่พบผลการตรวจงาน"}
              </p>
            </section>
          )}
          <ImageSection
            title="รูปภาพก่อนปฏิบัติงาน"
            subtitle="รูปภาพที่บันทึกตอนเข้างาน"
            images={beforeImages}
            emptyMessage="ไม่มีรูปภาพก่อนปฏิบัติงาน"
            onImageClick={(index) => setLightboxIndex({ images: beforeImages, index })}
          />

          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">รายการปฏิบัติงาน</h2>
            <div className="mt-3 space-y-5">
              {(detail?.workRecordsList || []).map((item, index) => (
                <article key={item.workList_id || index} className="overflow-hidden rounded-xl border border-slate-200">
                  <div className="bg-[#eaf2ff] px-4 py-3">
                    <p className="text-sm font-bold text-[#132047]">รายการที่ {index + 1}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      ความคืบหน้า {item.progress}%
                      {item.work_qty != null
                        ? ` · จำนวน ${item.work_qty}${item.units ? ` ${item.units}` : ""}`
                        : item.units
                          ? ` · ${item.units}`
                          : ""}
                    </p>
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
                        onImageClick={(index) => setLightboxIndex({ images: item.afterWork_image_array || [], index })}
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
      {lightboxIndex && (
        <Lightbox
          images={lightboxIndex.images}
          index={lightboxIndex.index}
          onClose={() => setLightboxIndex(null)}
          onPrev={() => setLightboxIndex((prev) => prev ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length } : null)}
          onNext={() => setLightboxIndex((prev) => prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null)}
        />
      )}
    </>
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
    return `${hh}:${mm}`;
    // return `${hh}:${mm}:${ss}`;
  }

  return time;
}

function formatWorkHours(value?: string | number) {
  const hours = String(value ?? "").trim();
  if (!hours) return "-";
  const wholeHours = hours.match(/^(\d+):00$/);
  if (wholeHours) return wholeHours[1];
  return hours.replace(/^0+(?=\d)/, "").replace(/\.0+$/, "") || "0";
}

function formatTimeWithUnit(value: string) {
  if (!value || value === "-") return "-";
  return `${value} น.`;
}

function formatWorkHoursWithUnit(value?: string | number) {
  const hours = formatWorkHours(value);
  if (!hours || hours === "-") return "-";
  return `${hours} `;
}

function ImageSection({ title, subtitle, images, emptyMessage, compact = false, onImageClick }: { title: string; subtitle: string; images: string[]; emptyMessage: string; compact?: boolean; onImageClick?: (index: number) => void }) {
  return (
    <section className={compact ? "print:break-inside-avoid" : "rounded-2xl bg-white p-5 shadow-sm print:break-inside-avoid"}>
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      {images.length > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {images.map((src, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              onClick={() => onImageClick?.(index)}
              className="aspect-square w-full overflow-hidden rounded-xl"
            >
              <img src={src} alt={`${title} ${index + 1}`} className="aspect-square w-full rounded-xl object-cover transition hover:opacity-80" />
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-[#f7f9fc] p-5 text-center text-sm text-slate-500">{emptyMessage}</div>
      )}
    </section>
  );
}

function Lightbox({ images, index, onClose, onPrev, onNext }: { images: string[]; index: number; onClose: () => void; onPrev: () => void; onNext: () => void }) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onPrev();
      if (e.key === "ArrowRight") onNext();
    };
    window.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [onClose, onPrev, onNext]);

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90"
      onClick={onClose}
    >
      <button
        type="button"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
        onClick={(e) => { e.stopPropagation(); onClose(); }}
      >
        <FiX size={24} />
      </button>
      {images.length > 1 && (
        <>
          <button
            type="button"
            className="absolute left-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            onClick={(e) => { e.stopPropagation(); onPrev(); }}
          >
            <FiChevronLeft size={28} />
          </button>
          <button
            type="button"
            className="absolute right-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            onClick={(e) => { e.stopPropagation(); onNext(); }}
          >
            <FiChevronRight size={28} />
          </button>
        </>
      )}
      <img
        src={images[index]}
        alt={`Image ${index + 1}`}
        className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
        onClick={(e) => e.stopPropagation()}
      />
      {images.length > 1 && (
        <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-4 py-1.5 text-sm text-white">
          {index + 1} / {images.length}
        </span>
      )}
    </div>
  );
}

function LoadingPage() {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] text-sm text-slate-500">กำลังโหลดข้อมูล...</main>;
}

function ErrorPage({ message, onBack }: { message: string; onBack: () => void }) {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-sm"><p className="text-red-600">{message || "ไม่สามารถอ่านข้อมูลได้"}</p><button type="button" onClick={onBack} className="mt-4 rounded-lg bg-[#0769d9] px-4 py-2 text-white">ย้อนกลับ</button></div></main>;
}
