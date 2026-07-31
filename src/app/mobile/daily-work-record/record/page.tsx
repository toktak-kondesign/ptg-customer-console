"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiChevronRight, FiMapPin, FiSearch, FiUser } from "react-icons/fi";
import {
  MobilePageShell,
  PageError,
  PhotoPicker,
  StepButton,
} from "@/components/daily-work-record/MobileStepUi";
import { appendValue, localMobileDate, readMobileData, writeMobileData } from "@/components/daily-work-record/daily-work-record-api";
import { MobileData, MobileRepairOption, Technician } from "@/components/daily-work-record/mobile-types";

type Step = 1 | 2 | 3;

export default function MobileDailyWorkRecordPage() {
  const router = useRouter();
  const [data, setData] = useState<MobileData | null>(null);
  const [step, setStep] = useState<Step>(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workDate, setWorkDate] = useState(localMobileDate());
  const [selectedRepair, setSelectedRepair] = useState<MobileRepairOption | null>(null);
  const [repairSearch, setRepairSearch] = useState("");
  const [estimateStart, setEstimateStart] = useState("");
  const [estimateEnd, setEstimateEnd] = useState("");
  const [selectedWorkers, setSelectedWorkers] = useState<number[]>([]);
  const [workerStartTimes, setWorkerStartTimes] = useState<Record<number, string>>({});
  const [uploadedImages, setUploadedImages] = useState<File[]>([]);

  const refresh = useCallback(async (include?: string, params?: Record<string, string>) => {
    const latest = await readMobileData(include, params);
    setData((current) => ({ ...current, ...latest }));
    if (latest.technicians) {
      setWorkerStartTimes((current) => {
        const next = { ...current };
        latest.technicians?.forEach((worker) => {
          if (next[worker.running_no] === undefined) {
            next[worker.running_no] = normalizeTime(worker.start_time || "");
          }
        });
        return next;
      });
    }
    return latest;
  }, []);

  useEffect(() => {
    refresh("repairOptions")
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "ไม่สามารถอ่านข้อมูลได้"))
      .finally(() => setLoading(false));
  }, [refresh]);

  const nextStep = async () => {
    setError("");
    if (step === 1) {
      if (!selectedRepair) {
        setError("กรุณาเลือกใบแจ้งซ่อม");
        return;
      }
      try {
        await refresh("technicians", { date: workDate });
      } catch (loadError: unknown) {
        setError(loadError instanceof Error ? loadError.message : "ไม่สามารถอ่านรายชื่อผู้ปฏิบัติงานได้");
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!estimateStart || !estimateEnd) {
        setError("กรุณาระบุเวลาเริ่มและเวลาสิ้นสุด");
        return;
      }
      if (selectedWorkers.length === 0) {
        setError("กรุณาเลือกผู้ปฏิบัติงานอย่างน้อย 1 คน");
        return;
      }
      if (selectedWorkers.some((id) => !workerStartTimes[id])) {
        setError("กรุณาระบุเวลาเริ่มของช่างที่เลือกให้ครบทุกคน");
        return;
      }
      setStep(3);
    }
  };

  const toggleWorker = (id: number) => {
    setSelectedWorkers((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data) return;
    setSaving(true);
    setError("");
    try {
      if (!selectedRepair || selectedWorkers.length === 0 || !estimateStart || !estimateEnd) {
        throw new Error("ข้อมูลสำหรับบันทึกไม่ครบถ้วน กรุณาตรวจสอบอีกครั้ง");
      }
      const estimateWorkTime = calculateEstimateWorkTime(estimateStart, estimateEnd);
      if (!estimateWorkTime) {
        throw new Error("เวลาเริ่มและเวลาสิ้นสุดไม่ถูกต้อง");
      }

      const form = new FormData();
      appendValue(form, "action", "insert");
      appendValue(form, "serviceReq_id", selectedRepair.serviceReq_id);
      appendValue(form, "work_date", workDate);
      appendValue(form, "weather", "0");
      appendValue(form, "estimate_start_time", estimateStart);
      appendValue(form, "estimate_end_time", estimateEnd);
      appendValue(form, "estimate_work_time", estimateWorkTime);

      const selectedWorkerData = selectedWorkers.map((id) => (data.technicians || []).find((item) => item.running_no === id));
      if (selectedWorkerData.some((worker) => !worker)) {
        throw new Error("ข้อมูลผู้ปฏิบัติงานมีการเปลี่ยนแปลง กรุณากลับไปเลือกผู้ปฏิบัติงานใหม่");
      }

      selectedWorkerData.forEach((worker, index) => {
        if (!worker) return;
        const prefix = `technicians[${index}]`;
        const fields = [
          "user_id", "labor_costs", "start_time", "end_time", "start_ot_time",
          "end_ot_time", "working_hours", "labor_costs_day", "salary", "start_card_time",
          "end_card_time", "moneyLevel", "minInLate", "minOutBefor",
        ] as const;
        fields.forEach((field) => appendValue(
          form,
          `${prefix}[${field}]`,
          field === "user_id" ? worker.running_no : field === "labor_costs" ? worker.labor_costs || "0" : field === "start_time" ? workerStartTimes[worker.running_no] : worker[field],
        ));
      });
      // Mobile camera images are commonly HEIC or too large for the Daily
      // Work API. Convert and resize them before adding them to the request.
      const preparedImages = await Promise.all(uploadedImages.map(prepareImageForUpload));
      preparedImages.forEach((file) => form.append("file[]", file));

      await writeMobileData(form);
      router.replace("/mobile/daily-work-record");
    } catch (submitError: unknown) {
      setError(submitError instanceof Error ? submitError.message : "ไม่สามารถบันทึกข้อมูลได้");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingPage />;
  if (!data) return <ErrorPage message={error} onBack={() => router.back()} />;

  const workers = data.technicians || [];
  const repairOptions = data.repairOptions || [];
  const normalizedSearch = repairSearch.trim().toLocaleLowerCase();
  const visibleRepairOptions = repairOptions.filter((repair) =>
    [repair.ticket_no, repair.problem_detail, repair.fullAddress, repair.project_name, repair.projectName]
      .some((value) => String(value || "").toLocaleLowerCase().includes(normalizedSearch)),
  );
  const subtitle = selectedRepair?.ticket_no || "";

  return (
    <MobilePageShell title={step === 1 ? "งานของฉัน" : step === 2 ? "ผู้ปฏิบัติงานและเวลาเริ่ม" : "รูปก่อนปฏิบัติงาน"} subtitle={subtitle} currentStep={step} stepLabels={["งานของฉัน", "ผู้ปฏิบัติงาน", "รูปก่อนปฏิบัติงาน"]} onBack={() => step === 1 ? router.back() : setStep((current) => (current - 1) as Step)}>
      <PageError message={error} />
      <form onSubmit={submit}>
        {step === 1 && (
          <section>
            <label className="relative mb-4 block">
              <FiSearch aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={repairSearch}
                onChange={(event) => setRepairSearch(event.target.value)}
                placeholder="ค้นหา..."
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-[#0b67d8] focus:ring-2 focus:ring-blue-100"
              />
            </label>
            <div className="space-y-3">
              {visibleRepairOptions.map((repair) => {
                const isSelected = selectedRepair?.serviceReq_id === repair.serviceReq_id;
                return (
                  <button
                    key={repair.serviceReq_id}
                    type="button"
                    onClick={() => setSelectedRepair(repair)}
                    className={`flex w-full items-center gap-3 rounded-xl border bg-white p-4 text-left shadow-sm transition ${isSelected ? "border-[#0b67d8] ring-2 ring-blue-100" : "border-slate-200 hover:border-[#0b67d8]"}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-bold text-[#132047]">{repair.ticket_no}</span>
                      <span className="mt-1 block line-clamp-2 text-sm font-semibold text-slate-700">{repair.problem_detail || "-"}</span>
                      {(repair.fullAddress || repair.project_name || repair.projectName) && <span className="mt-2 flex items-center gap-1 truncate text-xs text-slate-500"><FiMapPin aria-hidden="true" />{repair.fullAddress || repair.project_name || repair.projectName}</span>}
                    </span>
                    <FiChevronRight aria-hidden="true" className="shrink-0 text-xl text-slate-400" />
                  </button>
                );
              })}
              {visibleRepairOptions.length === 0 && <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">ไม่พบใบแจ้งซ่อมที่ค้นหา</div>}
            </div>
            <div className="mt-6">
              <StepButton onClick={nextStep}>ถัดไป</StepButton>
            </div>
          </section>
        )}

        {step === 2 && (
          <section>
            <div className="mb-5 grid grid-cols-2 gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600"><span className="whitespace-nowrap">เวลาเริ่ม</span><input type="time" value={estimateStart} onChange={(event) => setEstimateStart(event.target.value)} className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-2 py-2.5 text-sm font-bold text-[#111c3b] outline-none focus:border-[#0b67d8]" /></label>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600"><span className="whitespace-nowrap">เวลาสิ้นสุด</span><input type="time" value={estimateEnd} onChange={(event) => setEstimateEnd(event.target.value)} className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-2 py-2.5 text-sm font-bold text-[#111c3b] outline-none focus:border-[#0b67d8]" /></label>
            </div>
            <label className="mb-4 block min-w-0 text-xs font-semibold text-slate-600">วันที่ปฏิบัติงาน<input type="date" value={workDate} onChange={(event) => {
              const date = event.target.value;
              setWorkDate(date);
              setSelectedWorkers([]);
              setWorkerStartTimes({});
              refresh("technicians", { date }).catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "ไม่สามารถอ่านรายชื่อผู้ปฏิบัติงานได้"));
            }} className="mt-2 block w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base font-bold text-[#111c3b] outline-none focus:border-[#0b67d8]" /></label>
            <p className="mb-3 text-sm font-bold">เลือกผู้ปฏิบัติงาน</p>
            <div className="space-y-2">
              {workers.map((worker) => <WorkerRow key={worker.running_no} worker={worker} checked={selectedWorkers.includes(worker.running_no)} startTime={workerStartTimes[worker.running_no] || ""} onChange={() => toggleWorker(worker.running_no)} onStartTimeChange={(value) => setWorkerStartTimes((current) => ({ ...current, [worker.running_no]: value }))} />)}
              {workers.length === 0 && <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm text-slate-500">ไม่พบรายชื่อผู้ปฏิบัติงาน</div>}
            </div>
            <p className="mt-4 text-center text-xs text-slate-400">เลื่อนดูรายชื่อด้านล่างเพื่อเลือกผู้ปฏิบัติงาน</p>
            <div className="mt-5"><StepButton onClick={nextStep}>ถัดไป</StepButton></div>
          </section>
        )}

        {step === 3 && (
          <section>
            <p className="mb-4 text-sm text-slate-500">ถ่ายรูปหรือเลือกภาพก่อนเริ่มปฏิบัติงาน</p>
            <PhotoPicker label="ถ่ายรูปก่อนปฏิบัติงาน" files={uploadedImages} onChange={setUploadedImages} />
            <p className="mt-3 text-xs text-slate-400">* สามารถเลือกได้มากกว่า 1 รูป</p>
            <div className="mt-5"><StepButton type="submit" disabled={saving}>{saving ? "กำลังตรวจสอบและบันทึก..." : "บันทึก"}</StepButton></div>
          </section>
        )}
      </form>
    </MobilePageShell>
  );
}

function WorkerRow({ worker, checked, startTime, onChange, onStartTimeChange }: { worker: Technician; checked: boolean; startTime: string; onChange: () => void; onStartTimeChange: (value: string) => void }) {
  return (
    <div className={`rounded-xl border bg-white px-3 py-3 ${checked ? "border-[#0b67d8]" : "border-slate-200"}`}>
      <div className="flex min-h-[42px] items-center gap-3">
        <input type="checkbox" checked={checked} onChange={onChange} className="h-5 w-5 accent-[#0b67d8]" />
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500"><FiUser /></span>
        <span className="min-w-0 flex-1 text-sm font-semibold leading-5">{worker.full_name}</span>
      </div>
      {checked && <label className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-500">เวลาเริ่มของช่าง<input type="time" value={startTime} onChange={(event) => onStartTimeChange(event.target.value)} className="w-[130px] rounded-lg border border-slate-200 bg-white px-2 py-2 text-center text-sm font-bold text-[#111c3b] outline-none focus:border-[#0b67d8]" /></label>}
    </div>
  );
}

function normalizeTime(value: string) {
  return value.length >= 5 ? value.slice(0, 5) : value;
}

function calculateEstimateWorkTime(startTime: string, endTime: string) {
  const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;
  if (!timePattern.test(startTime) || !timePattern.test(endTime)) return null;

  const [startHour, startMinute] = startTime.split(":").map(Number);
  const [endHour, endMinute] = endTime.split(":").map(Number);
  const startTotal = startHour * 60 + startMinute;
  const endTotal = endHour * 60 + endMinute;
  if (endTotal < startTotal) return null;

  let totalMinutes = endTotal - startTotal;
  const lunchStart = 12 * 60;
  const lunchEnd = 13 * 60;
  if (startTotal <= lunchStart && endTotal >= lunchEnd) totalMinutes -= 60;

  totalMinutes = Math.max(0, totalMinutes);
  return `${Math.floor(totalMinutes / 60)}:${String(totalMinutes % 60).padStart(2, "0")}`;
}

async function prepareImageForUpload(file: File) {
  const compatibleType = ["image/jpeg", "image/png", "image/webp"].includes(file.type.toLowerCase());
  const maxFileSize = 2.5 * 1024 * 1024;
  if (compatibleType && file.size <= maxFileSize) return file;

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const maxDimension = 1920;
    const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("ไม่สามารถเตรียมรูปภาพได้");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) throw new Error("ไม่สามารถแปลงรูปภาพได้");
    const name = file.name.replace(/\.[^.]+$/, "") || `daily-work-${Date.now()}`;
    return new File([blob], `${name}.jpg`, { type: "image/jpeg", lastModified: file.lastModified });
  } catch {
    throw new Error(`รูปภาพ ${file.name || "ที่เลือก"} ไม่รองรับ กรุณาเลือกไฟล์ JPG หรือ PNG`);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("ไม่สามารถอ่านรูปภาพได้"));
    image.src = src;
  });
}

function LoadingPage() {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] text-sm text-slate-500">กำลังโหลดข้อมูล...</main>;
}

function ErrorPage({ message, onBack }: { message: string; onBack: () => void }) {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-sm"><p className="text-red-600">{message || "ไม่สามารถอ่านข้อมูลได้"}</p><button type="button" onClick={onBack} className="mt-4 rounded-lg bg-[#0769d9] px-4 py-2 text-white">ย้อนกลับ</button></div></main>;
}
