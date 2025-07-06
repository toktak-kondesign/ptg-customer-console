"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";

import Label from "@/components/form/Label";
import callApi, { API_BASE_URL } from "@/services/api";

dayjs.extend(buddhistEra);
dayjs.locale("th");

interface ReactSelectOption {
  value: string;
  label: string;
}

export default function SearchForm({
  onSearch,
  onReset,
}: {
  onSearch?: (f: any) => void;
  onReset?: () => void;
}) {
  // State
  const [startMonth, setStartMonth] = useState("");
  const [endMonth, setEndMonth] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [activeCal, setActiveCal] = useState<"start" | "end" | null>(null);
  const [resetKey, setResetKey] = useState(0);

  const [statusFilter, setStatusFilter] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [companyFilter, setCompanyFilter] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [partFilter, setPartFilter] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [departmentFilter, setDepartmentFilter] =
    useState<SingleValue<ReactSelectOption>>(null);

  // Refs for calendar positioning
  const startRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  // Format
  const formatBE = (d: dayjs.Dayjs) => d.format("MMMM BBBB");
  const pickMonth = (d: dayjs.Dayjs) => {
    if (activeCal === "start") setStartMonth(formatBE(d));
    if (activeCal === "end") setEndMonth(formatBE(d));
    setCalendarOpen(false);
  };

  const openCalendar = (type: "start" | "end") => {
    setActiveCal(type);
    setCalendarOpen(true);
  };

  // Calendar positioning
  useEffect(() => {
    if (!calendarOpen || !activeCal) return;
    const input = activeCal === "start" ? startRef.current : endRef.current;
    const popup = popupRef.current;
    if (input && popup) {
      const rect = input.getBoundingClientRect();
      popup.style.top = `${rect.bottom + window.scrollY}px`;
      popup.style.left = `${rect.left + window.scrollX}px`;
      popup.style.width = `${Math.max(260, rect.width)}px`;
    }
  }, [calendarOpen, activeCal]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("[data-calendar-nav]")) return;
      if (popupRef.current && !popupRef.current.contains(target)) {
        setCalendarOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  // Loaders
  const loadOptions = async (url: string, inputValue: string) => {
    try {
      const res = await callApi<any[]>(url, "POST", { search: inputValue });
      return res.map((item) => ({ value: item.id, label: item.text }));
    } catch (err) {
      console.error("Failed to load options:", err);
      return [];
    }
  };

  const loadStatusOptions = (inputValue: string) =>
    loadOptions(`${API_BASE_URL}/v1/select/repair_type`, inputValue);

  const loadCompanyOptions = (inputValue: string) =>
    loadOptions(`${API_BASE_URL}/v1/select/companysByLogin`, inputValue);

  const loadPartOptions = useCallback(
    (inputValue: string) => {
      if (!companyFilter) return Promise.resolve([]);
      return loadOptions(
        `${API_BASE_URL}/v1/select/partsBycompany/${companyFilter.value}`,
        inputValue
      );
    },
    [companyFilter]
  );

  const loadDepartmentOptions = useCallback(
    (inputValue: string) => {
      if (!partFilter) return Promise.resolve([]);
      return loadOptions(
        `${API_BASE_URL}/v1/select/departmentsBypart/${partFilter.value}`,
        inputValue
      );
    },
    [partFilter]
  );

  useEffect(() => {
    setPartFilter(null);
    setDepartmentFilter(null);
  }, [companyFilter]);

  useEffect(() => {
    setDepartmentFilter(null);
  }, [partFilter]);

  // Submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch?.({
      startMonth,
      endMonth,
      statusFilter,
      companyFilter,
      partFilter,
      departmentFilter,
    });
  };

  const handleResetForm = () => {
    setStartMonth("");
    setEndMonth("");
    setCompanyFilter(null);
    setPartFilter(null);
    setStatusFilter(null);
    setDepartmentFilter(null);
    setResetKey((k) => k + 1);

    if (onReset) {
      onReset(); // Optional: notify parent
    }

    // ✅ Explicitly call onSearch with cleared values
    onSearch?.({
      startMonth: "",
      endMonth: "",
      statusFilter: null,
      companyFilter: null,
      partFilter: null,
      departmentFilter: null,
      searchTerm: "",
    });
  };

  return (
    <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <Label>ประเภทงานซ่อม</Label>
            <AsyncSelect<ReactSelectOption, false>
              key={resetKey}
              instanceId="status-select"
              cacheOptions
              defaultOptions
              loadOptions={loadStatusOptions}
              onChange={(v) => setStatusFilter(v)}
              value={statusFilter ?? undefined}
              placeholder="ทั้งหมด"
              isClearable
              menuPortalTarget={
                typeof window !== "undefined" ? document.body : null
              }
              styles={{
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
            />
          </div>
          <div>
            <Label>บริษัท</Label>
            <AsyncSelect<ReactSelectOption, false>
              key={resetKey}
              instanceId="company-select"
              cacheOptions
              defaultOptions
              loadOptions={loadCompanyOptions}
              onChange={(v) => setCompanyFilter(v)}
              value={companyFilter ?? undefined}
              placeholder="ทั้งหมด"
              isClearable
              menuPortalTarget={
                typeof window !== "undefined" ? document.body : null
              }
              styles={{
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
            />
          </div>
          <div>
            <Label>ฝ่าย</Label>
            <AsyncSelect<ReactSelectOption, false>
              key={companyFilter?.value || resetKey}
              instanceId="part-select"
              cacheOptions
              defaultOptions
              loadOptions={loadPartOptions}
              onChange={(v) => setPartFilter(v)}
              value={partFilter ?? undefined}
              isClearable
              isDisabled={!companyFilter}
              placeholder="ทั้งหมด"
              menuPortalTarget={
                typeof window !== "undefined" ? document.body : null
              }
              styles={{
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
            />
          </div>
          <div>
            <Label>แผนก</Label>
            <AsyncSelect<ReactSelectOption, false>
              key={partFilter?.value || resetKey}
              instanceId="part-select"
              cacheOptions
              defaultOptions
              loadOptions={loadDepartmentOptions}
              onChange={(v) => setDepartmentFilter(v)}
              value={departmentFilter ?? undefined}
              isClearable
              isDisabled={!partFilter}
              placeholder="ทั้งหมด"
              menuPortalTarget={
                typeof window !== "undefined" ? document.body : null
              }
              styles={{
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <div>
            <Label>เดือน/ปี ที่เริ่ม</Label>
            <div className="relative">
              <input
                ref={startRef}
                value={startMonth}
                placeholder="เดือน/ปี"
                readOnly
                onClick={() => openCalendar("start")}
                className="w-full p-2 border rounded-md cursor-pointer bg-white dark:bg-gray-900"
              />
            </div>
          </div>
          <div>
            <Label>เดือน/ปี ที่สิ้นสุด</Label>
            <div className="relative">
              <input
                ref={endRef}
                value={endMonth}
                placeholder="เดือน/ปี"
                readOnly
                onClick={() => openCalendar("end")}
                className="w-full p-2 border rounded-md cursor-pointer bg-white dark:bg-gray-900"
              />
            </div>
          </div>
          <div></div>
          <div className="flex items-end justify-end gap-2">
            <button
              type="submit"
              className="primary-root text-white px-4 py-2 rounded-md hover:bg-blue-600 transition"
            >
              ค้นหา
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-md transition"
            >
              ล้างค่า
            </button>
          </div>
        </div>
        {calendarOpen && (
          <div
            ref={popupRef}
            className="absolute z-50 p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg"
            style={{
              position: "fixed",
              width: "300px",
              minWidth: "300px",
              maxWidth: "300px", // Ensures the card doesn't expand
            }}
          >
            <MonthPicker onSelect={pickMonth} />
          </div>
        )}
      </form>
    </div>
  );
}

// ───── Month Picker ─────
function MonthPicker({ onSelect }: { onSelect: (d: dayjs.Dayjs) => void }) {
  const [cur, setCur] = useState(dayjs());
  const monthsShort = [
    "ม.ค.",
    "ก.พ.",
    "มี.ค.",
    "เม.ย.",
    "พ.ค.",
    "มิ.ย.",
    "ก.ค.",
    "ส.ค.",
    "ก.ย.",
    "ต.ค.",
    "พ.ย.",
    "ธ.ค.",
  ];

  const monthsFull = [
    "มกราคม",
    "กุมภาพันธ์",
    "มีนาคม",
    "เมษายน",
    "พฤษภาคม",
    "มิถุนายน",
    "กรกฎาคม",
    "สิงหาคม",
    "กันยายน",
    "ตุลาคม",
    "พฤศจิกายน",
    "ธันวาคม",
  ];

  return (
    <div className="select-none w-[260px]">
      {/* ปี  */}
      <div className="flex justify-between items-center mb-2">
        <button
          type="button"
          data-calendar-nav="prev"
          onClick={() => setCur(cur.subtract(1, "year"))}
          className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <ChevronLeft />
        </button>
        <span className="font-medium">
          {parseInt(cur.format("YYYY")) + 543}
        </span>
        <button
          type="button"
          data-calendar-nav="next"
          onClick={() => setCur(cur.add(1, "year"))}
          className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <ChevronRight />
        </button>
      </div>

      {/* ตารางเดือน */}
      <div className="grid grid-cols-3 gap-2">
        {monthsShort.map((label, i) => (
          <div
            key={i}
            title={monthsFull[i]}
            onClick={() => onSelect(cur.month(i))}
            className="cursor-pointer rounded px-2 py-1 text-center hover:bg-blue-100 dark:hover:bg-blue-900"
          >
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

function ChevronLeft() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      fill="currentColor"
      viewBox="0 0 16 16"
    >
      <path
        fillRule="evenodd"
        d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"
      />
    </svg>
  );
}
function ChevronRight() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      fill="currentColor"
      viewBox="0 0 16 16"
    >
      <path
        fillRule="evenodd"
        d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"
      />
    </svg>
  );
}
