"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiChevronRight, FiMapPin, FiSearch } from "react-icons/fi";
import { MobilePageShell, PageError, PhotoPicker, StepButton, WeatherPicker } from "@/components/daily-work-record/MobileStepUi";
import { appendValue, localMobileDate, readMobileData, writeMobileData } from "@/components/daily-work-record/daily-work-record-api";
import { MobileData, MobileRepairOption } from "@/components/daily-work-record/mobile-types";

type InspectStep = 1 | 2 | 3 | 4 | 5 | 6;

const stepLabels = ["งานของฉัน", "สภาพอากาศ", "บริษัทผู้รับเหมา", "หมวดงาน", "หมายเหตุ", "รูปภาพ"];

export default function MobileInspectPage() {
  const router = useRouter();
  const [data, setData] = useState<MobileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<InspectStep>(1);
  const [weather, setWeather] = useState("1");
  const [selectedRepair, setSelectedRepair] = useState<MobileRepairOption | null>(null);
  const [repairSearch, setRepairSearch] = useState("");
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [supplierSearch, setSupplierSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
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
    setCategoriesLoading(Boolean(repair));
    if (!repair) return;

    try {
      const latest = await readMobileData("categories", { repairId: repair.serviceReq_id });
      setData((current) => current ? { ...current, categories: latest.categories || [] } : current);
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : "ไม่สามารถอ่านหมวดงานได้");
    } finally {
      setCategoriesLoading(false);
    }
  };

  useEffect(() => {
    load().catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "ไม่สามารถอ่านข้อมูลได้")).finally(() => setLoading(false));
  }, [load]);

  const nextStep = () => {
    setError("");
    if (step === 1 && !selectedRepair) {
      setError("กรุณาเลือกใบแจ้งซ่อม");
      return;
    }
    if (step === 3 && !supplierId) {
      setError("กรุณาเลือกบริษัทผู้รับเหมา");
      return;
    }
    if (step === 4 && !categoryId) {
      setError("กรุณาเลือกหมวดงานที่ปฏิบัติ");
      return;
    }
    setStep((current) => (current + 1) as InspectStep);
  };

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

  const normalizedRepairSearch = repairSearch.trim().toLocaleLowerCase();
  const visibleRepairOptions = (data.repairOptions || []).filter((repair) =>
    [repair.ticket_no, repair.problem_detail, repair.fullAddress, repair.project_name, repair.projectName]
      .some((value) => String(value || "").toLocaleLowerCase().includes(normalizedRepairSearch)),
  );
  const normalizedSupplierSearch = supplierSearch.trim().toLocaleLowerCase();
  const visibleSuppliers = (data.suppliers || []).filter((supplier) =>
    supplier.text.toLocaleLowerCase().includes(normalizedSupplierSearch),
  );
  const normalizedCategorySearch = categorySearch.trim().toLocaleLowerCase();
  const visibleCategories = (data.categories || []).filter((category) =>
    category.text.toLocaleLowerCase().includes(normalizedCategorySearch),
  );
  const displayedRepairOptions = visibleRepairOptions.slice(0, 10);
  const displayedSuppliers = visibleSuppliers.slice(0, 10);
  const displayedCategories = visibleCategories.slice(0, 10);

  return (
    <MobilePageShell
      title={stepLabels[step - 1]}
      subtitle={selectedRepair?.ticket_no || "ตรวจงานผู้รับเหมา"}
      currentStep={step}
      stepLabels={stepLabels}
      onBack={() => step === 1 ? router.back() : setStep((current) => (current - 1) as InspectStep)}
    >
      <PageError message={error} />
      <form onSubmit={submit}>
        {step === 1 && (
          <section>
            <label className="relative mb-4 block">
              <FiSearch aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="search" value={repairSearch} onChange={(event) => setRepairSearch(event.target.value)} placeholder="ค้นหา..." className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-[#0b67d8] focus:ring-2 focus:ring-blue-100" />
            </label>
            <div className="space-y-3">
              {displayedRepairOptions.map((repair) => {
                const isSelected = selectedRepair?.serviceReq_id === repair.serviceReq_id;
                return <button key={repair.serviceReq_id} type="button" onClick={() => selectRepair(repair)} className={`flex w-full items-center gap-3 rounded-xl border bg-white p-4 text-left shadow-sm transition ${isSelected ? "border-[#0b67d8] ring-2 ring-blue-100" : "border-slate-200 hover:border-[#0b67d8]"}`}><span className="min-w-0 flex-1"><span className="block text-base font-bold text-[#132047]">{repair.ticket_no}</span><span className="mt-1 block line-clamp-2 text-sm font-semibold text-slate-700">{repair.problem_detail || "-"}</span>{(repair.fullAddress || repair.project_name || repair.projectName) && <span className="mt-2 flex items-center gap-1 truncate text-xs text-slate-500"><FiMapPin aria-hidden="true" />{repair.fullAddress || repair.project_name || repair.projectName}</span>}</span><FiChevronRight aria-hidden="true" className="shrink-0 text-xl text-slate-400" /></button>;
              })}
              {visibleRepairOptions.length === 0 && <EmptySelection text="ไม่พบใบแจ้งซ่อมที่ค้นหา" />}
            </div>
            <div className="mt-6"><StepButton onClick={nextStep} disabled={categoriesLoading}>{categoriesLoading ? "กำลังโหลดหมวดงาน..." : "ถัดไป"}</StepButton></div>
          </section>
        )}

        {step === 2 && (
          <section>
            <p className="mb-4 text-sm text-slate-500">เลือกสภาพอากาศขณะตรวจงาน</p>
            <WeatherPicker value={weather} onChange={setWeather} />
            <div className="mt-6"><StepButton onClick={nextStep}>ถัดไป</StepButton></div>
          </section>
        )}

        {step === 3 && (
          <section>
            <SearchInput value={supplierSearch} onChange={setSupplierSearch} />
            <div className="space-y-3">{displayedSuppliers.map((supplier) => <SelectionCard key={supplier.id} selected={supplierId === supplier.id} onClick={() => setSupplierId(supplier.id)}>{supplier.text}</SelectionCard>)}{visibleSuppliers.length === 0 && <EmptySelection text="ไม่พบบริษัทผู้รับเหมาที่ค้นหา" />}</div>
            <div className="mt-6"><StepButton onClick={nextStep}>ถัดไป</StepButton></div>
          </section>
        )}

        {step === 4 && (
          <section>
            <SearchInput value={categorySearch} onChange={setCategorySearch} />
            <div className="space-y-3">{displayedCategories.map((category) => <SelectionCard key={category.id} selected={categoryId === category.id} onClick={() => setCategoryId(category.id)}>{category.text}</SelectionCard>)}{categoriesLoading ? <EmptySelection text="กำลังโหลดหมวดงาน..." /> : visibleCategories.length === 0 && <EmptySelection text="ไม่พบหมวดงานที่ค้นหา" />}</div>
            <div className="mt-6"><StepButton onClick={nextStep}>ถัดไป</StepButton></div>
          </section>
        )}

        {step === 5 && (
          <section>
            <label className="block text-sm font-semibold">หมายเหตุ / ผลการตรวจงาน<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={5} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-[#0b67d8]" /></label>
            <label className="mt-5 block text-sm font-semibold">ความคืบหน้า <span className="text-[#0b67d8]">{progress}%</span><input type="range" min="0" max="100" value={progress} onChange={(event) => setProgress(event.target.value)} className="mt-3 w-full accent-[#0b67d8]" /></label>
            <div className="mt-6"><StepButton onClick={nextStep}>ถัดไป</StepButton></div>
          </section>
        )}

        {step === 6 && (
          <section className="space-y-4">
            <PhotoPicker label="รูปก่อนปฏิบัติงาน" files={preImages} onChange={setPreImages} />
            <PhotoPicker label="รูปหลังปฏิบัติงาน" files={afterImages} onChange={setAfterImages} />
            <StepButton type="submit" disabled={saving}>{saving ? "กำลังตรวจสอบและบันทึก..." : "บันทึกผลตรวจ"}</StepButton>
          </section>
        )}
      </form>
    </MobilePageShell>
  );
}

function SearchInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <label className="relative mb-4 block"><FiSearch aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder="ค้นหา..." className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-[#0b67d8] focus:ring-2 focus:ring-blue-100" /></label>;
}

function SelectionCard({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: string }) {
  return <button type="button" onClick={onClick} className={`flex w-full items-center gap-3 rounded-xl border bg-white p-4 text-left text-sm font-semibold text-[#132047] shadow-sm transition ${selected ? "border-[#0b67d8] ring-2 ring-blue-100" : "border-slate-200 hover:border-[#0b67d8]"}`}><span className="min-w-0 flex-1">{children}</span><FiChevronRight aria-hidden="true" className="shrink-0 text-xl text-slate-400" /></button>;
}

function EmptySelection({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">{text}</div>;
}

function LoadingPage() {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] text-sm text-slate-500">กำลังโหลดข้อมูล...</main>;
}

function ErrorPage({ message, onBack }: { message: string; onBack: () => void }) {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-sm"><p className="text-red-600">{message || "ไม่สามารถอ่านข้อมูลได้"}</p><button type="button" onClick={onBack} className="mt-4 rounded-lg bg-[#0769d9] px-4 py-2 text-white">ย้อนกลับ</button></div></main>;
}
