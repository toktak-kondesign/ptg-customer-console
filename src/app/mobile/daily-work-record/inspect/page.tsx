"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MobilePageShell, PageError, PhotoPicker, StepButton, WeatherPicker } from "@/components/daily-work-record/MobileStepUi";
import { appendValue, localMobileDate, readMobileData, writeMobileData } from "@/components/daily-work-record/daily-work-record-api";
import { MobileData, MobileRepairOption } from "@/components/daily-work-record/mobile-types";

export default function MobileInspectPage() {
  const router = useRouter();
  const [data, setData] = useState<MobileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [weather, setWeather] = useState("1");
  const [selectedRepair, setSelectedRepair] = useState<MobileRepairOption | null>(null);
  const [supplierId, setSupplierId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [progress, setProgress] = useState("0");
  const [preImages, setPreImages] = useState<File[]>([]);
  const [afterImages, setAfterImages] = useState<File[]>([]);

  const load = useCallback(async () => {
    const [base, suppliers, repairOptions] = await Promise.all([
      readMobileData(),
      readMobileData("suppliers"),
      readMobileData("repairOptions"),
    ]);
    const latest = { ...base, suppliers: suppliers.suppliers, repairOptions: repairOptions.repairOptions };
    setData(latest);
    return latest;
  }, []);

  const selectRepair = async (repair: MobileRepairOption | null) => {
    setSelectedRepair(repair);
    setCategoryId("");
    setData((current) => current ? { ...current, categories: [] } : current);
    if (!repair) return;

    try {
      const latest = await readMobileData("categories", { repairId: repair.serviceReq_id });
      setData((current) => current ? { ...current, categories: latest.categories || [] } : current);
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : "ไม่สามารถอ่านหมวดงานได้");
    }
  };

  useEffect(() => {
    load().catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "ไม่สามารถอ่านข้อมูลได้")).finally(() => setLoading(false));
  }, [load]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data) return;
    setSaving(true);
    setError("");
    try {
      await load();
      if (!selectedRepair || !supplierId || !categoryId) throw new Error("กรุณาเลือกใบแจ้งซ่อม บริษัทผู้รับเหมา และหมวดงาน");
      const form = new FormData();
      appendValue(form, "action", "inspect");
      appendValue(form, "project_id", selectedRepair.project_id);
      appendValue(form, "work_date", localMobileDate());
      appendValue(form, "work_time", new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }));
      appendValue(form, "weather", weather);
      appendValue(form, "supplier_id", supplierId);
      appendValue(form, "cate_id", categoryId);
      appendValue(form, "description", description);
      appendValue(form, "progress", progress);
      appendValue(form, "serviceReq_id", selectedRepair.serviceReq_id);
      preImages.forEach((file) => form.append("preOperation_image[]", file));
      afterImages.forEach((file) => form.append("afterWork_image[]", file));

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

  return (
    <MobilePageShell title="ตรวจงานผู้รับเหมา" subtitle={selectedRepair?.ticket_no || ""} onBack={() => router.back()}>
      <PageError message={error} />
      <form className="space-y-4" onSubmit={submit}>
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-base font-bold">ข้อมูลการตรวจงาน</h2>
          <label className="block text-sm font-semibold">เลขที่ใบแจ้งซ่อม
            <select value={selectedRepair?.serviceReq_id || ""} onChange={(event) => selectRepair((data.repairOptions || []).find((option) => option.serviceReq_id === event.target.value) || null)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-[#0b67d8]">
              <option value="">-- เลือกใบแจ้งซ่อม --</option>
              {(data.repairOptions || []).map((option) => <option key={option.serviceReq_id} value={option.serviceReq_id}>{option.ticket_no} {option.problem_detail ? `| ${option.problem_detail}` : ""}</option>)}
            </select>
          </label>
          <WeatherPicker value={weather} onChange={setWeather} />
          <label className="mt-5 block text-sm font-semibold">บริษัทผู้รับเหมา<select value={supplierId} onChange={(event) => setSupplierId(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-[#0b67d8]"><option value="">-- เลือกบริษัท --</option>{(data.suppliers || []).map((option) => <option key={option.id} value={option.id}>{option.text}</option>)}</select></label>
          <label className="mt-4 block text-sm font-semibold">หมวดงานที่ปฏิบัติ<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-[#0b67d8]"><option value="">-- เลือกหมวดงาน --</option>{(data.categories || []).map((option) => <option key={option.id} value={option.id}>{option.text}</option>)}</select></label>
          <label className="mt-4 block text-sm font-semibold">หมายเหตุ / ผลการตรวจงาน<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={4} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 outline-none focus:border-[#0b67d8]" /></label>
          <label className="mt-4 block text-sm font-semibold">ความคืบหน้า <span className="text-[#0b67d8]">{progress}%</span><input type="range" min="0" max="100" value={progress} onChange={(event) => setProgress(event.target.value)} className="mt-3 w-full accent-[#0b67d8]" /></label>
        </section>
        <PhotoPicker label="รูปก่อนปฏิบัติงาน" files={preImages} onChange={setPreImages} />
        <PhotoPicker label="รูปหลังปฏิบัติงาน" files={afterImages} onChange={setAfterImages} />
        <StepButton type="submit" disabled={saving}>{saving ? "กำลังตรวจสอบและบันทึก..." : "บันทึกผลตรวจ"}</StepButton>
      </form>
    </MobilePageShell>
  );
}

function LoadingPage() {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] text-sm text-slate-500">กำลังโหลดข้อมูล...</main>;
}

function ErrorPage({ message, onBack }: { message: string; onBack: () => void }) {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-sm"><p className="text-red-600">{message || "ไม่สามารถอ่านข้อมูลได้"}</p><button type="button" onClick={onBack} className="mt-4 rounded-lg bg-[#0769d9] px-4 py-2 text-white">ย้อนกลับ</button></div></main>;
}
