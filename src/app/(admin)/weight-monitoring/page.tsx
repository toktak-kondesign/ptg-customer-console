"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ConfigProvider, DatePicker, theme as antdTheme } from "antd";
import dayjs, { Dayjs } from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import { useTheme } from "@/context/ThemeContext";

dayjs.extend(buddhistEra);
dayjs.locale("th");

export default function WeightMonitoringPage() {
  const { theme: appTheme } = useTheme();
  const [currentMonth, setCurrentMonth] = useState<Dayjs>(dayjs());

  const handleChangeMonth = (offset: number) => {
    setCurrentMonth((prev) => prev.add(offset, "month"));
  };

  const handleGoToCurrentMonth = () => {
    setCurrentMonth(dayjs());
  };

  return (
    <ConfigProvider
      theme={{
        algorithm:
          appTheme === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: "#465fff",
          borderRadius: 8,
          fontFamily: "inherit",
        },
      }}
    >
      <div>
        <nav className="mb-4 text-sm">
          <Link
            href="/"
            className="text-gray-500 transition-colors hover:text-brand-500 dark:text-gray-400"
          >
            หน้าพนักงาน
          </Link>
          <span className="mx-1.5 text-gray-300 dark:text-gray-600">|</span>
          <span className="text-gray-700 dark:text-gray-300">
            รายการบันทึกตรวจสอบประจำเดือน
          </span>
        </nav>

        <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs dark:border-gray-800 dark:bg-white/[0.03] sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <Image
              src="/icons/triangleIcon.svg"
              alt=""
              width={40}
              height={40}
              className="mt-1 shrink-0"
            />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                รายการบันทึกการตรวจสอบประจำเดือน
              </p>
              <DatePicker
                picker="month"
                value={currentMonth}
                onChange={(value) => value && setCurrentMonth(value)}
                allowClear={false}
                variant="borderless"
                suffixIcon={null}
                inputReadOnly
                format={(value) => `${value.format("MMMM")} ${value.year() + 543}`}
                className="!w-auto !p-0 [&_input]:!w-auto [&_input]:!cursor-pointer [&_input]:!caret-transparent [&_input]:!text-title-sm [&_input]:!font-bold [&_input]:!text-brand-500"
              />
              <div className="mt-2 inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleChangeMonth(-1)}
                  aria-label="เดือนก่อนหน้า"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-200"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={handleGoToCurrentMonth}
                  aria-label="กลับไปเดือนปัจจุบัน"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-400 transition hover:bg-gray-100 hover:text-brand-500 dark:border-gray-700 dark:text-gray-500 dark:hover:bg-white/5"
                >
                  <span className="block h-1.5 w-1.5 rounded-full bg-current" />
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeMonth(1)}
                  aria-label="เดือนถัดไป"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-200"
                >
                  ›
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled
              className="rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
            >
              บันทึกตรวจสอบน้ำหนัก
            </button>
            <button
              type="button"
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-blue-700"
            >
              Excel
            </button>
            <button
              type="button"
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-red-700"
            >
              PDF
            </button>
          </div>
        </div>
      </div>
    </ConfigProvider>
  );
}
