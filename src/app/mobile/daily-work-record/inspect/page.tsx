"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MobilePageShell, PageError, PhotoPicker, StepButton, WeatherPicker } from "@/components/daily-work-record/MobileStepUi";
import { appendValue, localMobileDate, readMobileData } from "@/components/daily-work-record/mobile-api";
import { MobileData } from "@/components/daily-work-record/mobile-types";

export default function MobileInspectPage() {
  const router = useRouter();
  const [data, setData] = useState<MobileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [weather, setWeather] = useState("1");
  const [supplierId, setSupplierId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [progress, setProgress] = useState("0");
  const [preImages, setPreImages] = useState<File[]>([]);
  const [afterImages, setAfterImages] = useState<File[]>([]);

  const load = useCallback(async () => {
    const [base, suppliers, categories] = await Promise.all([
      readMobileData(),
      readMobileData("suppliers"),
      readMobileData("categories"),
    ]);
    const latest = { ...base, suppliers: suppliers.suppliers, categories: categories.categories };
    setData(latest);
    return latest;
  }, []);

  useEffect(() => {
    load().catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "ไม่สามารถอ่านข้อมูลได้")).finally(() => setLoading(false));
  }, [load]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data) return;
    setSaving(true);
    setError("");
    try {
      const latest = await load();
      if (!supplierId || !categoryId) throw new Error("กรุณาเลือกบริษัทผู้รับเหมาและหมวดงาน");
      const form = new FormData();
      appendValue(form, "action", "inspect");
      appendValue(form, "work_date", localMobileDate());
      appendValue(form, "work_time", new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", hour12: false }));
      appendValue(form, "weather", weather);
      appendValue(form, "supplier_id", supplierId);
      appendValue(form, "cate_id", categoryId);
      appendValue(form, "description", description);
      appendValue(form, "progress", progress);
      appendValue(form, "serviceReq_id", latest.repair.serviceReq_id);
      preImages.forEach((file) => form.append("preOperation_image[]", file));
      afterImages.forEach((file) => form.append("afterWork_image[]", file));

      const response = await fetch("/mobile-api/mobile/daily-work-record", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.message || "ไม่สามารถบันทึกข้อมูลได้");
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
    <MobilePageShell title="ตรวจงานผู้รับเหมา" subtitle={data.repair.ticket_no || data.context.repairRequestNo} onBack={() => router.back()}>
      <PageError message={error} />
      <form className="space-y-4" onSubmit={submit}>
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-base font-bold">ข้อมูลการตรวจงาน</h2>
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
