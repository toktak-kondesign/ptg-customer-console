"use client";

import { ReactNode } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FiArrowLeft, FiCamera, FiCheck, FiCloud, FiCloudRain, FiLogOut, FiSun } from "react-icons/fi";
import { useAuth } from "@/context/auth/AuthContext";

export const weatherOptions = [
  { value: "1", label: "แจ่มใส", Icon: FiSun },
  { value: "2", label: "มีเมฆเล็กน้อย", Icon: FiCloud },
  { value: "3", label: "ฝนตกน้อย", Icon: FiCloudRain },
  { value: "4", label: "ฝนตกหนัก", Icon: FiCloudRain },
] as const;

type MobilePageShellProps = {
  title: string;
  subtitle?: string;
  currentStep?: number;
  stepLabels?: string[];
  children: ReactNode;
  onBack: () => void;
};

export function MobilePageShell({
  title,
  subtitle,
  currentStep,
  stepLabels,
  children,
  onBack,
}: MobilePageShellProps) {
  const router = useRouter();
  const { user } = useAuth();
  const userName = user?.name || user?.user_name || user?.username || "ผู้ใช้";

  const logout = async () => {
    await fetch("/web-api/mobile/logout/", { method: "DELETE", credentials: "include" });
    router.replace("/mobile/login");
  };

  return (
    <main className="mobile-daily-work-record min-h-screen bg-[#f7f9fc] px-4 py-4 text-[#111c3b] sm:px-6 sm:py-8">
      <div className="mx-auto max-w-[480px]">
        <div className="mb-3 flex items-center justify-center rounded-2xl bg-white px-5 py-3 shadow-sm">
          <Image src="/images/logo/logo.svg" alt="PTG logo" width={150} height={37} priority className="h-auto w-[150px]" />
        </div>
        <header className="flex items-center gap-3 pb-5">
          <button
            type="button"
            onClick={onBack}
            aria-label="ย้อนกลับ"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#132047] transition hover:bg-white"
          >
            <FiArrowLeft className="text-2xl" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-1 truncate text-xs text-slate-500">{subtitle}</p>}
          </div>
          <div className="flex max-w-[42%] shrink-0 flex-col items-end">
            <p className="w-full truncate text-right text-xs font-semibold text-[#132047]">{userName}</p>
            <button type="button" onClick={logout} className="mt-0.5 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-white" aria-label={`ออกจากระบบ ${userName}`}>
              <FiLogOut aria-hidden="true" />
              <span>ออกจากระบบ</span>
            </button>
          </div>
        </header>
        {currentStep && <StepIndicator currentStep={currentStep} stepLabels={stepLabels} />}
        {children}
      </div>
    </main>
  );
}

export function StepIndicator({ currentStep, stepLabels }: { currentStep: number; stepLabels?: string[] }) {
  const steps = stepLabels || ["สภาพอากาศ", "ผู้ปฏิบัติงาน", "รูปก่อนปฏิบัติงาน"];

  return (
    <div className="mb-5 flex items-start">
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const active = stepNumber <= currentStep;
        return (
          <div key={step} className="flex min-w-0 flex-1 items-start">
            <div className="flex min-w-0 flex-1 flex-col items-center">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${active ? "bg-[#0b67d8] text-white" : "bg-white text-slate-400 ring-1 ring-slate-200"
                  }`}
              >
                {stepNumber < currentStep ? <FiCheck /> : stepNumber}
              </div>
              <span className={`mt-2 text-center text-[11px] ${active ? "font-semibold text-[#0b67d8]" : "text-slate-400"}`}>
                {step}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div className={`mt-4 h-0.5 flex-1 ${stepNumber < currentStep ? "bg-[#0b67d8]" : "bg-slate-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function WeatherPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-3">
      {weatherOptions.map(({ value: optionValue, label, Icon }) => {
        const selected = value === optionValue;
        return (
          <label
            key={optionValue}
            className={`flex min-h-[68px] cursor-pointer items-center gap-4 rounded-xl border bg-white px-4 transition ${selected ? "border-[#0b67d8] shadow-[0_0_0_2px_rgba(11,103,216,0.08)]" : "border-slate-200"
              }`}
          >
            <Icon className={`text-3xl ${selected ? "text-[#0b67d8]" : "text-slate-400"}`} />
            <span className="flex-1 text-sm font-semibold">{label}</span>
            <input
              type="radio"
              name="mobile-weather"
              value={optionValue}
              checked={selected}
              onChange={(event) => onChange(event.target.value)}
              className="h-5 w-5 accent-[#0b67d8]"
            />
          </label>
        );
      })}
    </div>
  );
}

export function StepButton({ children, type = "button", disabled, onClick }: { children: ReactNode; type?: "button" | "submit"; disabled?: boolean; onClick?: () => void }) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="w-full rounded-xl bg-[#0769d9] px-4 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-[#055bbc] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export function PhotoPicker({ label, files, onChange }: { label: string; files: File[]; onChange: (files: File[]) => void }) {
  return (
    <label className="flex min-h-[280px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white px-5 py-8 text-center transition hover:border-[#0b67d8]">
      <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <FiCamera className="text-3xl" />
      </span>
      <span className="text-base font-bold text-[#111c3b]">{label}</span>
      <span className="mt-2 text-xs text-slate-500">หรือเลือกจากแกลเลอรี</span>
      <span className="mt-4 rounded-lg bg-[#eaf2ff] px-3 py-2 text-xs font-semibold text-[#0b67d8]">เลือกภาพ</span>
      <input type="file" accept="image/*" multiple onChange={(event) => onChange(Array.from(event.target.files || []))} className="sr-only" />
      {files.length > 0 && <span className="mt-4 text-xs font-semibold text-emerald-600">เลือกแล้ว {files.length} รูป</span>}
    </label>
  );
}

export function PageError({ message }: { message: string }) {
  if (!message) return null;
  return <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{message}</div>;
}
