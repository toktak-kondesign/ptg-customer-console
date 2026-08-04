"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FiPlus, FiTrash2, FiUser } from "react-icons/fi";
import {
  MobilePageShell,
  PageError,
  PhotoPicker,
  StepButton,
  WeatherPicker,
} from "@/components/daily-work-record/MobileStepUi";
import { appendValue, readMobileData, writeMobileData } from "@/components/daily-work-record/daily-work-record-api";
import { prepareImageForUpload } from "@/components/daily-work-record/mobile-image-upload";
import { MobileData, SelectOption, Technician } from "@/components/daily-work-record/mobile-types";

type CloseStep = 1 | 2 | 3;

type WorkerCloseValues = {
  start_time: string;
  end_time: string;
  start_ot_time: string;
  end_ot_time: string;
};

type NewWorkItem = {
  id: string;
  cate_id: string;
  categoryName: string;
  description: string;
  progress: string;
  units: string;
  work_qty: string;
  images: File[];
};

const closeStepLabels = ["สภาพอากาศ", "ผู้ปฏิบัติงาน", "รายการปฏิบัติงาน"];

export default function MobileClosePage() {
  const router = useRouter();
  const [data, setData] = useState<MobileData | null>(null);
  const [step, setStep] = useState<CloseStep>(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [weather, setWeather] = useState("1");
  const [estimateStart, setEstimateStart] = useState("");
  const [estimateEnd, setEstimateEnd] = useState("");
  const [selectedWorkers, setSelectedWorkers] = useState<number[]>([]);
  const [workerValues, setWorkerValues] = useState<Record<number, WorkerCloseValues>>({});
  const [newWorkItems, setNewWorkItems] = useState<NewWorkItem[]>([]);
  const [categories, setCategories] = useState<SelectOption[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [description, setDescription] = useState("");
  const [progress, setProgress] = useState("0");
  const [units, setUnits] = useState("");
  const [workQty, setWorkQty] = useState("");
  const [workImages, setWorkImages] = useState<File[]>([]);
  const [beforeImageUrls, setBeforeImageUrls] = useState<string[]>([]);
  const [newBeforeImages, setNewBeforeImages] = useState<File[]>([]);
  const initialBeforeImageUrls = useRef<string[]>([]);

  const load = useCallback(async (workId?: string) => {
    const params = { ...(workId ? { workId } : {}) };
    const latest = await readMobileData("closeData", params);
    const existingWorkers = latest.recordDetail?.technicians || [];
    const existingWorkersById = new Map(existingWorkers.map((worker) => [worker.running_no, worker]));
    const availableWorkers = latest.technicians || [];
    const availableWorkerIds = new Set(availableWorkers.map((worker) => worker.running_no));
    const mergedTechnicians = [
      ...availableWorkers.map((worker) => {
        const existing = existingWorkersById.get(worker.running_no);
        return existing
          ? { ...worker, ...existing, running_no: worker.running_no, full_name: existing.full_name || worker.full_name, selected: true }
          : { ...worker, selected: false };
      }),
      ...existingWorkers
        .filter((worker) => !availableWorkerIds.has(worker.running_no))
        .map((worker) => ({ ...worker, selected: true })),
    ];
    const merged = {
      ...latest,
      categories: latest.categories || [],
      recordDetail: latest.recordDetail ? { ...latest.recordDetail, technicians: mergedTechnicians } : latest.recordDetail,
    };
    if (String(latest.recordDetail?.work_type) !== "1") {
      const selectedWorkId = latest.record?.work_id || workId;
      if (selectedWorkId) {
        router.replace(`/mobile/daily-work-record/view?workId=${encodeURIComponent(selectedWorkId)}`);
      }
      return merged;
    }
    setData(merged);
    setCategories(merged.categories || []);
    const existingBeforeImages = merged.recordDetail?.preOperation_image_array || [];
    setBeforeImageUrls(existingBeforeImages);
    setNewBeforeImages([]);
    initialBeforeImageUrls.current = existingBeforeImages;
    setWeather(String(merged.recordDetail?.weather || "1"));
    const technicians = merged.recordDetail?.technicians || [];
    const defaultStartTime = normalizeTime(merged.recordDetail?.estimate_start_time || "");
    const defaultEndTime = normalizeTime(merged.recordDetail?.estimate_end_time || "");
    setEstimateStart(defaultStartTime);
    setEstimateEnd(defaultEndTime);
    setSelectedWorkers(technicians.filter((worker) => Boolean(worker.selected)).map((worker) => worker.running_no));
    setWorkerValues(Object.fromEntries(technicians.map((worker) => [
      worker.running_no,
      {
        start_time: timeWithinRange(normalizeTime(worker.start_time || ""), defaultStartTime, defaultEndTime)
          ? normalizeTime(worker.start_time || "")
          : defaultStartTime,
        end_time: timeWithinRange(defaultEndTime || normalizeTime(worker.end_time || ""), defaultStartTime, defaultEndTime)
          ? defaultEndTime || normalizeTime(worker.end_time || "")
          : defaultEndTime,
        start_ot_time: normalizeTime(worker.start_ot_time || ""),
        end_ot_time: normalizeTime(worker.end_ot_time || ""),
      },
    ])));
    return merged;
  }, [router]);

  useEffect(() => {
    const workId = new URLSearchParams(window.location.search).get("workId") || undefined;
    load(workId)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "ไม่สามารถอ่านข้อมูลได้"))
      .finally(() => setLoading(false));
  }, [load]);

  const toggleWorker = (runningNo: number) => {
    setSelectedWorkers((current) => current.includes(runningNo)
      ? current.filter((id) => id !== runningNo)
      : [...current, runningNo]);
  };

  const updateWorkerValue = (runningNo: number, key: keyof WorkerCloseValues, value: string) => {
    setWorkerValues((current) => ({
      ...current,
      [runningNo]: { ...current[runningNo], [key]: value },
    }));
  };

  const selectCategory = (value: string) => {
    const category = categories.find((item) => String(item.id) === value);
    setCategoryId(value);
    setCategoryName(category?.text || "");
    setUnits(category?.option?.unit || "");
  };

  const addWorkItem = () => {
    if (!description.trim()) {
      setError("กรุณาระบุรายละเอียดการปฏิบัติงาน");
      return;
    }

    setNewWorkItems((current) => [
      ...current,
      {
        id: `${Date.now()}-${current.length}`,
        cate_id: categoryId,
        categoryName,
        description: description.trim(),
        progress,
        units,
        work_qty: workQty,
        images: workImages,
      },
    ]);
    setCategoryId("");
    setCategoryName("");
    setDescription("");
    setProgress("0");
    setUnits("");
    setWorkQty("");
    setWorkImages([]);
    setError("");
  };

  const removeWorkItem = (id: string) => {
    setNewWorkItems((current) => current.filter((item) => item.id !== id));
  };

  const nextToCloseItems = () => {
    setError("");
    const technicians = data?.recordDetail?.technicians || [];
    const rangeStart = estimateStart;
    const rangeEnd = estimateEnd;
    if (!validWorkTimeRange(rangeStart, rangeEnd)) {
      setError("กรุณาระบุเวลาเริ่มและเวลาสิ้นสุดของงานให้ถูกต้อง");
      return;
    }
    if (selectedWorkers.length === 0) {
      setError("กรุณาเลือกผู้ปฏิบัติงานอย่างน้อย 1 คน");
      return;
    }
    const missingWorker = technicians.find((worker) => {
      if (!selectedWorkers.includes(worker.running_no)) return false;
      const values = workerValues[worker.running_no];
      return !validWorkerTimeRange(values?.start_time || worker.start_time, values?.end_time || worker.end_time, rangeStart, rangeEnd);
    });
    if (missingWorker) {
      setError(`กรุณากำหนดเวลาของ ${missingWorker.full_name || "ผู้ปฏิบัติงาน"} ให้อยู่ในช่วง ${rangeStart || "-"} - ${rangeEnd || "-"}`);
      return;
    }
    setStep(3);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data?.record?.work_id) {
      setError("ไม่พบเลขที่บันทึกประจำวันที่ต้องการปิดงาน");
      return;
    }
    if (newWorkItems.length === 0) {
      setError("กรุณาเพิ่มรายการปฏิบัติงานอย่างน้อย 1 รายการก่อนบันทึกปิดงาน");
      return;
    }

    const rangeStart = estimateStart;
    const rangeEnd = estimateEnd;
    if (!validWorkTimeRange(rangeStart, rangeEnd)) {
      setError("กรุณาระบุเวลาเริ่มและเวลาสิ้นสุดของงานให้ถูกต้อง");
      setStep(2);
      return;
    }
    const missingWorker = (data.recordDetail?.technicians || []).find((worker) => {
      if (!selectedWorkers.includes(worker.running_no)) return false;
      const values = workerValues[worker.running_no];
      return !validWorkerTimeRange(values?.start_time || worker.start_time, values?.end_time || worker.end_time, rangeStart, rangeEnd);
    });
    if (missingWorker) {
      setError(`กรุณากำหนดเวลาของ ${missingWorker.full_name || "ผู้ปฏิบัติงาน"} ให้อยู่ในช่วง ${rangeStart || "-"} - ${rangeEnd || "-"}`);
      setStep(2);
      return;
    }

    setSaving(true);
    setError("");
    try {
      const detail = data.recordDetail;
      const form = new FormData();
      appendValue(form, "action", "close");
      appendValue(form, "work_id", data.record.work_id);
      appendValue(form, "weather", weather);
      appendValue(form, "estimate_start_time", estimateStart);
      appendValue(form, "estimate_end_time", estimateEnd);
      appendValue(form, "estimate_work_time", calculateEstimateWorkTime(estimateStart, estimateEnd) || "");

      (detail?.technicians || [])
        .filter((worker) => selectedWorkers.includes(worker.running_no))
        .forEach((worker, index) => appendTechnician(form, worker, workerValues[worker.running_no], index));

      const preparedWorkItems = await Promise.all(newWorkItems.map(async (item) => ({
        ...item,
        images: await Promise.all(item.images.map(prepareImageForUpload)),
      })));
      const preparedBeforeImages = await Promise.all(newBeforeImages.map(prepareImageForUpload));
      beforeImageUrls.forEach((url) => form.append("preOperation_image_existing[]", url));
      initialBeforeImageUrls.current
        .filter((url) => !beforeImageUrls.includes(url))
        .forEach((url) => form.append("preOperation_image_deleted[]", url));
      preparedBeforeImages.forEach((file) => form.append("preOperation_image[]", file));
      preparedWorkItems.forEach((item, index) => {
        const prefix = `workRecordsList[${index}]`;
        appendValue(form, `${prefix}[cate_id]`, item.cate_id);
        appendValue(form, `${prefix}[progress]`, item.progress);
        appendValue(form, `${prefix}[description]`, item.description);
        appendValue(form, `${prefix}[units]`, item.units);
        appendValue(form, `${prefix}[work_qty]`, item.work_qty);
        item.images.forEach((file, imageIndex) => form.append(`file-${index}[${imageIndex}]`, file));
      });

      await writeMobileData(form);
      router.replace("/mobile/daily-work-record");
    } catch (submitError: unknown) {
      setError(submitError instanceof Error ? submitError.message : "ไม่สามารถปิดงานได้");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingPage />;
  if (!data) return <ErrorPage message={error} onBack={() => router.back()} />;

  const technicians = data.recordDetail?.technicians || [];
  const workItems = data.recordDetail?.workRecordsList || [];
  const workStartTime = estimateStart;
  const workEndTime = estimateEnd;

  return (
    <MobilePageShell
      title={step === 1 ? "สภาพอากาศ" : step === 2 ? "ผู้ปฏิบัติงาน" : "รายการปฏิบัติงาน"}
      subtitle={data.repair.ticket_no || data.context.repairCode}
      currentStep={step}
      stepLabels={closeStepLabels}
      onBack={() => step === 1 ? router.back() : setStep((current) => (current - 1) as CloseStep)}
    >
      <PageError message={error} />
      <form onSubmit={submit}>
        {step === 1 && (
          <section>
            <p className="mb-4 text-sm text-slate-500">เลือกสภาพอากาศ</p>
            <WeatherPicker value={weather} onChange={setWeather} />
            <div className="mt-6"><StepButton onClick={() => setStep(2)}>ถัดไป</StepButton></div>
          </section>
        )}

        {step === 2 && (
          <section>
            <div className="mb-4">
              <h2 className="text-lg font-bold text-[#111c3b]">ผู้ปฏิบัติงานและเวลาปฏิบัติงาน</h2>
              <p className="mt-1 text-sm text-slate-500">แก้ไขเวลาเริ่มและเวลาสิ้นสุดของงานได้ แล้วระบุเวลาของผู้ปฏิบัติงาน</p>
            </div>
            <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl border border-blue-100 bg-blue-50 p-3">
              <label className="text-xs font-semibold text-slate-600">เวลาเริ่ม
                <input type="time" value={estimateStart} onChange={(event) => setEstimateStart(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm font-bold text-[#111c3b] outline-none focus:border-[#0b67d8]" />
              </label>
              <label className="text-xs font-semibold text-slate-600">เวลาสิ้นสุด
                <input type="time" min={estimateStart || undefined} value={estimateEnd} onChange={(event) => setEstimateEnd(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm font-bold text-[#111c3b] outline-none focus:border-[#0b67d8]" />
              </label>
            </div>
            <div className="space-y-3">
              {technicians.map((worker) => {
                const values = workerValues[worker.running_no] || { start_time: "", end_time: "", start_ot_time: "", end_ot_time: "" };
                return (
                  <div key={worker.running_no} className={`rounded-xl border bg-white p-3 ${selectedWorkers.includes(worker.running_no) ? "border-[#0b67d8]" : "border-slate-200"}`}>
                    <label className="flex items-center gap-3">
                      <input type="checkbox" checked={selectedWorkers.includes(worker.running_no)} onChange={() => toggleWorker(worker.running_no)} className="h-5 w-5 accent-[#0b67d8]" />
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500"><FiUser /></span>
                      <span className="text-sm font-semibold">{worker.full_name}</span>
                    </label>
                    {selectedWorkers.includes(worker.running_no) && (
                      <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
                        <label className="text-xs font-semibold text-slate-500">เวลาเริ่ม<input type="time" min={workStartTime || undefined} max={values.end_time || workEndTime || undefined} value={values.start_time} onChange={(event) => updateWorkerValue(worker.running_no, "start_time", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-2 text-sm font-bold text-[#111c3b]" /></label>
                        <label className="text-xs font-semibold text-slate-500">เวลาสิ้นสุด<input type="time" min={values.start_time || workStartTime || undefined} max={workEndTime || undefined} value={values.end_time} onChange={(event) => updateWorkerValue(worker.running_no, "end_time", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-2 text-sm font-bold text-[#111c3b]" /></label>
                      </div>
                    )}
                  </div>
                );
              })}
              {technicians.length === 0 && <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm text-slate-500">ไม่พบข้อมูลผู้ปฏิบัติงาน</div>}
            </div>
            <div className="mt-6"><StepButton onClick={nextToCloseItems}>ถัดไป</StepButton></div>
          </section>
        )}

        {step === 3 && (
          <section>
            <p className="mb-4 text-sm text-slate-500">รายการปฏิบัติงานและความคืบหน้า</p>
            <BeforeImageEditor
              existingImages={beforeImageUrls}
              newFiles={newBeforeImages}
              onRemoveExisting={(index) => setBeforeImageUrls((current) => current.filter((_, imageIndex) => imageIndex !== index))}
              onRemoveNew={(index) => setNewBeforeImages((current) => current.filter((_, imageIndex) => imageIndex !== index))}
              onAddFiles={(files) => setNewBeforeImages((current) => [...current, ...files])}
            />
            <div className="space-y-3">
              {workItems.map((item, index) => (
                <div key={item.workList_id || index} className="rounded-xl bg-white p-4 shadow-sm">
                  <p className="font-semibold">{item.description || "รายการปฏิบัติงาน"}</p>
                  <p className="mt-1 text-xs text-slate-500">ความคืบหน้า {item.progress}%{item.work_qty != null ? ` · ปริมาณงาน ${item.work_qty}${item.units ? ` ${item.units}` : ""}` : ""}</p>
                </div>
              ))}
              {newWorkItems.map((item) => (
                <div key={item.id} className="rounded-xl border border-blue-200 bg-blue-50 p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-blue-700">รายการใหม่{item.categoryName ? ` · ${item.categoryName}` : ""}</p>
                      <p className="mt-1 font-semibold">{item.description}</p>
                      <p className="mt-1 text-xs text-slate-500">ความคืบหน้า {item.progress}%{item.work_qty !== "" ? ` · ปริมาณงาน ${item.work_qty}${item.units ? ` ${item.units}` : ""}` : ""}</p>
                    </div>
                    <button type="button" onClick={() => removeWorkItem(item.id)} aria-label="ลบรายการใหม่" className="rounded-lg p-2 text-red-500 hover:bg-red-100"><FiTrash2 /></button>
                  </div>
                  <WorkItemImagePreviews files={item.images} />
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50 p-4">
              <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-[#111c3b]"><FiPlus className="text-[#0b67d8]" />เพิ่มรายการปฏิบัติงาน</h2>
              <label className="block text-xs font-semibold text-slate-600">หมวดการปฏิบัติงาน
                <select value={categoryId} onChange={(event) => selectCategory(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#0b67d8]">
                  <option value="">-- เลือกหมวดงาน --</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.text}</option>)}
                </select>
              </label>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="text-xs font-semibold text-slate-600">ปริมาณงานที่ทำได้จริง<input type="number" min="0" value={workQty} onChange={(event) => setWorkQty(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#0b67d8]" /></label>
                <label className="text-xs font-semibold text-slate-600">หน่วย<input type="text" value={units} readOnly placeholder="หน่วย" className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-3 text-sm" /></label>
              </div>
              <label className="mt-3 block text-xs font-semibold text-slate-600">รายละเอียดการปฏิบัติงาน <span className="text-red-500">*</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={4} placeholder="ระบุรายละเอียดการปฏิบัติงาน, ข้อสังเกต, หรือหมายเหตุ..." className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#0b67d8]" /></label>
              <div className="mt-3">
                <label className="text-xs font-semibold text-slate-600">ความคืบหน้างาน (%)</label>
                <div className="mt-2 flex items-center gap-3"><input type="range" min="0" max="100" value={progress} onChange={(event) => setProgress(event.target.value)} className="w-full accent-[#0b67d8]" /><span className="w-12 text-right text-sm font-bold text-[#0b67d8]">{progress}%</span></div>
                <div className="mt-2 flex gap-1">{[0, 25, 50, 75, 100].map((value) => <button key={value} type="button" onClick={() => setProgress(String(value))} className={`flex-1 rounded-md px-1 py-2 text-xs font-semibold ${progress === String(value) ? "bg-[#0b67d8] text-white" : "bg-white text-slate-600"}`}>{value}%</button>)}</div>
              </div>
              <div className="mt-3"><PhotoPicker label="รูปภาพหลังปฏิบัติงาน" files={workImages} onChange={setWorkImages} /></div>
              <button type="button" onClick={addWorkItem} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#0b67d8] px-4 py-3 text-sm font-bold text-white"><FiPlus />เพิ่มรายการปฏิบัติงาน</button>
            </div>
            <div className="mt-6"><StepButton type="submit" disabled={saving}>{saving ? "กำลังบันทึกปิดงาน..." : "บันทึกปิดงาน"}</StepButton></div>
          </section>
        )}
      </form>
    </MobilePageShell>
  );
}

function WorkItemImagePreviews({ files }: { files: File[] }) {
  const [imageUrls, setImageUrls] = useState<string[]>([]);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setImageUrls(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  if (imageUrls.length === 0) return null;

  return (
    <div className="mt-4 border-t border-blue-100 pt-3">
      <p className="mb-2 text-xs font-semibold text-slate-600">รูปภาพที่แนบ ({imageUrls.length})</p>
      <div className="grid grid-cols-3 gap-2">
        {imageUrls.map((url, index) => <img key={url} src={url} alt={`รูปภาพรายการใหม่ ${index + 1}`} className="aspect-square w-full rounded-lg border border-blue-100 object-cover" />)}
      </div>
    </div>
  );
}

function BeforeImageEditor({
  existingImages,
  newFiles,
  onRemoveExisting,
  onRemoveNew,
  onAddFiles,
}: {
  existingImages: string[];
  newFiles: File[];
  onRemoveExisting: (index: number) => void;
  onRemoveNew: (index: number) => void;
  onAddFiles: (files: File[]) => void;
}) {
  const [newImageUrls, setNewImageUrls] = useState<string[]>([]);

  useEffect(() => {
    const urls = newFiles.map((file) => URL.createObjectURL(file));
    setNewImageUrls(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [newFiles]);

  return (
    <section className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#111c3b]">รูปภาพก่อนปฏิบัติงาน</h2>
          <p className="mt-1 text-xs text-slate-500">ลบรูปเดิม หรือเพิ่มรูปใหม่ก่อนบันทึกปิดงาน</p>
        </div>
        <span className="text-xs font-semibold text-slate-500">{existingImages.length + newFiles.length} รูป</span>
      </div>
      {(existingImages.length > 0 || newImageUrls.length > 0) && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          {existingImages.map((url, index) => (
            <div key={`existing-${url}-${index}`} className="relative">
              <img src={url} alt={`รูปก่อนปฏิบัติงานเดิม ${index + 1}`} className="aspect-square w-full rounded-lg border border-slate-200 object-cover" />
              <button type="button" onClick={() => onRemoveExisting(index)} aria-label={`ลบรูปก่อนปฏิบัติงานเดิม ${index + 1}`} className="absolute right-1 top-1 rounded-full bg-red-500 p-1.5 text-white shadow hover:bg-red-600"><FiTrash2 className="text-xs" /></button>
            </div>
          ))}
          {newImageUrls.map((url, index) => (
            <div key={url} className="relative">
              <img src={url} alt={`รูปก่อนปฏิบัติงานใหม่ ${index + 1}`} className="aspect-square w-full rounded-lg border border-blue-200 object-cover" />
              <button type="button" onClick={() => onRemoveNew(index)} aria-label={`ลบรูปก่อนปฏิบัติงานใหม่ ${index + 1}`} className="absolute right-1 top-1 rounded-full bg-red-500 p-1.5 text-white shadow hover:bg-red-600"><FiTrash2 className="text-xs" /></button>
            </div>
          ))}
        </div>
      )}
      <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-blue-300 bg-blue-50 px-3 py-3 text-sm font-semibold text-[#0b67d8] hover:bg-blue-100">
        <FiPlus /> เพิ่มรูปภาพก่อนปฏิบัติงาน
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(event) => {
            onAddFiles(Array.from(event.target.files || []));
            event.currentTarget.value = "";
          }}
        />
      </label>
    </section>
  );
}

function appendTechnician(form: FormData, worker: Technician, values: WorkerCloseValues | undefined, index: number) {
  const prefix = `technicians[${index}]`;
  const current = values || { start_time: normalizeTime(worker.start_time || ""), end_time: normalizeTime(worker.end_time || ""), start_ot_time: normalizeTime(worker.start_ot_time || ""), end_ot_time: normalizeTime(worker.end_ot_time || "") };
  const metrics = calculateWorkerMetrics(worker, current.start_time, current.end_time);
  appendValue(form, `${prefix}[user_id]`, worker.running_no);
  appendValue(form, `${prefix}[laborWork_id]`, worker.laborWork_id);
  appendValue(form, `${prefix}[labor_costs]`, worker.labor_costs || "0");
  appendValue(form, `${prefix}[start_time]`, current.start_time);
  appendValue(form, `${prefix}[end_time]`, current.end_time);
  appendValue(form, `${prefix}[start_ot_time]`, current.start_ot_time);
  appendValue(form, `${prefix}[end_ot_time]`, current.end_ot_time);
  appendValue(form, `${prefix}[working_hours]`, metrics.actualWorkHours || "0");
  appendValue(form, `${prefix}[labor_costs_day]`, metrics.laborCostsDay);
  appendValue(form, `${prefix}[salary]`, worker.salary);
  appendValue(form, `${prefix}[start_card_time]`, worker.start_card_time);
  appendValue(form, `${prefix}[end_card_time]`, worker.end_card_time);
  appendValue(form, `${prefix}[moneyLevel]`, worker.moneyLevel);
  appendValue(form, `${prefix}[minInLate]`, worker.minInLate);
  appendValue(form, `${prefix}[minOutBefor]`, worker.minOutBefor);
}

function calculateWorkerMetrics(worker: Technician, startTime: string, endTime: string) {
  const standardStartMinutes = timeToMinutes(worker.shiftTimeIn || "08:00") ?? 480;
  const standardEndMinutes = timeToMinutes(worker.shiftTimeOut || "17:00") ?? 1020;
  const standardHours = Math.max(0, (standardEndMinutes - standardStartMinutes) / 60 - 1) || 0;
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  const dailyWage = Number.parseFloat(worker.labor_costs || "0") || 0;
  const hourlyRate = standardHours > 0 ? dailyWage / standardHours : 0;
  const lunchStartMinutes = 12 * 60;
  const lunchEndMinutes = 13 * 60;
  let totalWorkedHours = 0;
  let actualWorkHours = 0;

  if (startMinutes !== null && endMinutes !== null && endTime.trim()) {
    let netMinutes = Math.max(0, endMinutes - startMinutes);
    if (startMinutes < lunchStartMinutes && endMinutes > lunchEndMinutes) {
      netMinutes -= 60;
    } else if (startMinutes < lunchStartMinutes && endMinutes > lunchStartMinutes && endMinutes <= lunchEndMinutes) {
      netMinutes -= endMinutes - lunchStartMinutes;
    } else if (startMinutes >= lunchStartMinutes && startMinutes < lunchEndMinutes && endMinutes > lunchEndMinutes) {
      netMinutes -= lunchEndMinutes - startMinutes;
    }

    if (netMinutes > 0) {
      if (netMinutes < 30) {
        actualWorkHours = netMinutes / 100;
      } else {
        const hours = Math.floor(netMinutes / 60);
        const minutes = netMinutes % 60;
        totalWorkedHours = Math.min(standardHours, minutes >= 30 ? hours + 1 : hours);
        actualWorkHours = totalWorkedHours;
      }
    }
  }

  const laborCostsDay = Math.min(dailyWage, totalWorkedHours * hourlyRate);
  return { actualWorkHours, laborCostsDay: (laborCostsDay || 0).toFixed(2) };
}

function timeToMinutes(value: string) {
  if (!/^\d{2}:\d{2}$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function normalizeTime(value: string) {
  return value.length >= 5 ? value.slice(0, 5) : value;
}

function isValidTime(value: string | undefined) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(normalizeTime(String(value || "")));
}

function timeWithinRange(value: string | undefined, rangeStart: string, rangeEnd: string) {
  if (!isValidTime(value)) return false;
  const valueMinutes = timeToMinutes(normalizeTime(String(value)))!;
  const startMinutes = timeToMinutes(rangeStart);
  const endMinutes = timeToMinutes(rangeEnd);
  return (startMinutes === null || valueMinutes >= startMinutes) && (endMinutes === null || valueMinutes <= endMinutes);
}

function validWorkTimeRange(startTime: string, endTime: string) {
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  return startMinutes !== null && endMinutes !== null && startMinutes <= endMinutes;
}

function calculateEstimateWorkTime(startTime: string, endTime: string) {
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  if (startMinutes === null || endMinutes === null || endMinutes < startMinutes) return null;

  let totalMinutes = endMinutes - startMinutes;
  const lunchStart = 12 * 60;
  const lunchEnd = 13 * 60;
  if (startMinutes <= lunchStart && endMinutes >= lunchEnd) totalMinutes -= 60;

  totalMinutes = Math.max(0, totalMinutes);
  return `${Math.floor(totalMinutes / 60)}:${String(totalMinutes % 60).padStart(2, "0")}`;
}

function validWorkerTimeRange(startTime: string | undefined, endTime: string | undefined, rangeStart: string, rangeEnd: string) {
  if (!timeWithinRange(startTime, rangeStart, rangeEnd) || !timeWithinRange(endTime, rangeStart, rangeEnd)) return false;
  return timeToMinutes(normalizeTime(String(startTime)))! <= timeToMinutes(normalizeTime(String(endTime)))!;
}

function LoadingPage() {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] text-sm text-slate-500">กำลังโหลดข้อมูล...</main>;
}

function ErrorPage({ message, onBack }: { message: string; onBack: () => void }) {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-sm"><p className="text-red-600">{message || "ไม่สามารถอ่านข้อมูลได้"}</p><button type="button" onClick={onBack} className="mt-4 rounded-lg bg-[#0769d9] px-4 py-2 text-white">ย้อนกลับ</button></div></main>;
}
