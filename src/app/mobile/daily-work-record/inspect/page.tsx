"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { FiChevronRight, FiMapPin, FiSearch } from "react-icons/fi";
import type { SingleValue } from "react-select";
import { MobilePageShell, PageError, PhotoPicker, StepButton, WeatherPicker } from "@/components/daily-work-record/MobileStepUi";
import { appendValue, localMobileDate, readMobileData, writeMobileData } from "@/components/daily-work-record/daily-work-record-api";
import { prepareImageForUpload } from "@/components/daily-work-record/mobile-image-upload";
import { MobileData, MobileRepairOption } from "@/components/daily-work-record/mobile-types";

type InspectStep = 1 | 2 | 3 | 4;
type ContractorOption = { value: string; label: string };

const ContractorSelect = dynamic(() => import("react-select/async"), {
  ssr: false,
  loading: () => <div className="mt-2 h-[50px] w-full animate-pulse rounded-xl border border-slate-200 bg-white" />,
});

const stepLabels = ["งานของฉัน", "สภาพอากาศ", "รายละเอียดตรวจงาน", "รูปภาพ"];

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
  const [selectedContractor, setSelectedContractor] = useState<ContractorOption | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [progress, setProgress] = useState("0");
  const [preImages, setPreImages] = useState<File[]>([]);
  const [afterImages, setAfterImages] = useState<File[]>([]);

  const load = useCallback(async () => {
    const latest = await readMobileData("repairOptions");
    setData(latest);
    return latest;
  }, []);

  const loadContractorOptions = useCallback(async (inputValue: string) => {
    try {
      const latest = await readMobileData("suppliers", { search: inputValue });
      return (latest.suppliers || []).map((supplier) => ({
        value: supplier.id,
        label: supplier.text,
      }));
    } catch {
      return [];
    }
  }, []);

  const selectRepair = async (repair: MobileRepairOption | null) => {
    setError("");
    setSelectedRepair(repair);
    setCategoryId("");
    setData((current) => current ? { ...current, categories: [] } : current);
    setCategoriesLoading(Boolean(repair));
    if (!repair) return;

    try {
      const latest = await readMobileData("categories", { repairId: repair.serviceReq_id });
      setData((current) => current ? { ...current, categories: latest.categories || [] } : current);
      setStep(2);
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
    if (step === 3 && !supplierId) {
      setError("กรุณาเลือกบริษัทผู้รับเหมา");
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
      if (!selectedRepair || !supplierId) {
        throw new Error("กรุณาเลือกใบแจ้งซ่อมและบริษัทผู้รับเหมา");
      }
      const form = new FormData();
      appendValue(form, "action", "inspect");
      appendValue(form, "project_id", selectedRepair.project_id);
      appendValue(form, "work_date", localMobileDate());
      appendValue(form, "work_time", new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", hour12: false }));
      appendValue(form, "weather", weather);
      appendValue(form, "supplier_id", supplierId);
      // ใช้ค่าเดียวกับฟอร์มบนเว็บเมื่อไม่ได้เลือกหมวดงาน
      appendValue(form, "cate_id", categoryId || "0");
      appendValue(form, "description", description);
      appendValue(form, "progress", progress);
      appendValue(form, "serviceReq_id", selectedRepair.serviceReq_id);
      const [preparedPreImages, preparedAfterImages] = await Promise.all([
        Promise.all(preImages.map(prepareImageForUpload)),
        Promise.all(afterImages.map(prepareImageForUpload)),
      ]);
      preparedPreImages.forEach((file) => form.append("preOperation_image[]", file));
      preparedAfterImages.forEach((file) => form.append("afterWork_image[]", file));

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
  const displayedRepairOptions = visibleRepairOptions.slice(0, 10);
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
                return <button key={repair.serviceReq_id} type="button" disabled={categoriesLoading} onClick={() => void selectRepair(repair)} className={`flex w-full items-center gap-3 rounded-xl border bg-white p-4 text-left shadow-sm transition disabled:cursor-wait disabled:opacity-60 ${isSelected ? "border-[#0b67d8] ring-2 ring-blue-100" : "border-slate-200 hover:border-[#0b67d8]"}`}><span className="min-w-0 flex-1"><span className="block text-base font-bold text-[#132047]">{repair.ticket_no}</span><span className="mt-1 block line-clamp-2 text-sm font-semibold text-slate-700">{repair.problem_detail || "-"}</span>{(repair.fullAddress || repair.project_name || repair.projectName) && <span className="mt-2 flex items-center gap-1 truncate text-xs text-slate-500"><FiMapPin aria-hidden="true" />{repair.fullAddress || repair.project_name || repair.projectName}</span>}</span><FiChevronRight aria-hidden="true" className="shrink-0 text-xl text-slate-400" /></button>;
              })}
              {visibleRepairOptions.length === 0 && <EmptySelection text="ไม่พบใบแจ้งซ่อมที่ค้นหา" />}
            </div>
            {categoriesLoading && <p className="mt-4 text-center text-sm text-slate-500">กำลังโหลดหมวดงาน...</p>}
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
            <label htmlFor="mobile-inspect-contractor" className="block text-sm font-semibold">บริษัทผู้รับเหมา</label>
            <ContractorSelect
              instanceId="mobile-inspect-contractor-select"
              inputId="mobile-inspect-contractor"
              value={selectedContractor}
              cacheOptions
              defaultOptions
              loadOptions={loadContractorOptions}
              onChange={(option) => {
                const selectedOption = (option ?? null) as SingleValue<ContractorOption>;
                setSelectedContractor(selectedOption);
                setSupplierId(selectedOption?.value ?? "");
                if (error === "กรุณาเลือกบริษัทผู้รับเหมา") setError("");
              }}
              placeholder="เลือกบริษัทผู้รับเหมา"
              noOptionsMessage={() => "ไม่พบบริษัทผู้รับเหมา"}
              isClearable
              isSearchable
              className="mt-2"
              classNamePrefix="mobile-contractor-select"
              styles={{
                control: (base, state) => ({
                  ...base,
                  minHeight: "50px",
                  borderColor: state.isFocused ? "#0b67d8" : "#e2e8f0",
                  borderRadius: "0.75rem",
                  boxShadow: state.isFocused ? "0 0 0 2px #dbeafe" : "none",
                  "&:hover": { borderColor: state.isFocused ? "#0b67d8" : "#cbd5e1" },
                }),
                valueContainer: (base) => ({ ...base, padding: "0 12px" }),
                menu: (base) => ({ ...base, zIndex: 50, borderRadius: "0.75rem", overflow: "hidden" }),
              }}
            />
            <label className="mt-5 block text-sm font-semibold">หมวดงานที่ปฏิบัติ (ไม่บังคับ)
              <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} disabled={categoriesLoading || !selectedRepair} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#0b67d8] focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100">
                <option value="">{categoriesLoading ? "กำลังโหลดหมวดงาน..." : "เลือกหมวดงานที่ปฏิบัติ"}</option>
                {(data.categories || []).map((category) => <option key={category.id} value={category.id}>{category.text}</option>)}
              </select>
            </label>
            <label className="mt-5 block text-sm font-semibold">หมายเหตุ / ผลการตรวจงาน<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={5} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-[#0b67d8]" /></label>
            <div className="mt-5">
              <label className="text-sm font-semibold">ความคืบหน้างาน (%)</label>
              <div className="mt-2 flex items-center gap-3">
                <input type="range" min="0" max="100" value={progress} onChange={(event) => setProgress(event.target.value)} className="w-full accent-[#0b67d8]" />
                <span className="w-12 text-right text-sm font-bold text-[#0b67d8]">{progress}%</span>
              </div>
              <div className="mt-2 flex gap-1">
                {[0, 25, 50, 75, 100].map((value) => <button key={value} type="button" onClick={() => setProgress(String(value))} className={`flex-1 rounded-md px-1 py-2 text-xs font-semibold ${progress === String(value) ? "bg-[#0b67d8] text-white" : "bg-white text-slate-600"}`}>{value}%</button>)}
              </div>
            </div>
            <div className="mt-6"><StepButton onClick={nextStep}>ถัดไป</StepButton></div>
          </section>
        )}

        {step === 4 && (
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

function EmptySelection({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">{text}</div>;
}

function LoadingPage() {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] text-sm text-slate-500">กำลังโหลดข้อมูล...</main>;
}

function ErrorPage({ message, onBack }: { message: string; onBack: () => void }) {
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-sm"><p className="text-red-600">{message || "ไม่สามารถอ่านข้อมูลได้"}</p><button type="button" onClick={onBack} className="mt-4 rounded-lg bg-[#0769d9] px-4 py-2 text-white">ย้อนกลับ</button></div></main>;
}
