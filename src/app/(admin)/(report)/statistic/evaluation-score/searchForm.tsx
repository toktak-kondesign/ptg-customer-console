"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Select from "react-select";
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import callApi, { API_BASE_URL } from "@/services/api";
import AsyncSelect from "react-select/async";
import { EquipmentOption } from "@/app/(admin)/(maintenance-installation)/repair-service-records/form/[id]/page";
import { SingleValue } from "react-select";
import Label from "@/components/form/Label";

dayjs.extend(buddhistEra);
dayjs.locale("th");

interface ReactSelectOption {
  value: string;
  label: string;
  option?: EquipmentOption;
  is_flagtype?: string | null;
}

export interface Equipment {
  id: string;
  text: string;
  option: EquipmentOption;
  value: string;
}

export interface Option {
  id: string;
  text: string;
  code?: string;
  value?: string;
  label?: string;
}



export default function SearchForm({ onSearch, activeTab }: { onSearch: (filters: any) => void; activeTab: "monthly" | "yearly" }) {
  const [resetKey, setResetKey] = useState(0);
  const [repairOptions, setRepairOptions] = useState<Option[]>([]);
  const [isFlagtype, setIsFlagType] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [activeCal, setActiveCal] = useState<"month" | "year" | null>(null);
  const [selectedOptionRepairType, setSelectedOptionRepairType] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [equipmentDetail, setEquipmentDetail] =
    useState<SingleValue<Option>>(null);
  const [reportFormat, setReportFormat] = useState<ReactSelectOption>({ value: "performance", label: "รายงานผลการปฏิบัติงาน" });

  const reportFormatOptions: ReactSelectOption[] = [
    { value: "performance", label: "รายงานผลการปฏิบัติงาน" },
    { value: "satisfaction", label: "รายงานความพึงพอใจ" },
    { value: "tickets", label: "รายงานจำนวนใบแจ้งซ่อม" },
  ];

  const monthRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [month, setMonth] = useState<string>('');
  const [monthAPI, setMonthAPI] = useState<string>('');
  const [year, setYear] = useState<string>('');
  const [yearAPI, setYearAPI] = useState<string>('');

  const formatBE = (d: dayjs.Dayjs) => d.format("MMMM BBBB");
  const formatAPI = (d: dayjs.Dayjs) => d.format("YYYY-MM");
  const formatYearBE = (d: dayjs.Dayjs) => d.format("BBBB");
  const formatYearAPI = (d: dayjs.Dayjs) => d.format("YYYY");

  const pickMonth = (d: dayjs.Dayjs) => {
    setMonth(formatBE(d));
    // เก็บค่าในรูปแบบ API แยกต่างหาก
    setMonthAPI(formatAPI(d));
    setCalendarOpen(false);
  };

  const pickYear = (d: dayjs.Dayjs) => {
    setYear(formatYearBE(d));
    // เก็บค่าในรูปแบบ API แยกต่างหาก
    setYearAPI(formatYearAPI(d));
    setCalendarOpen(false);
  };
  const loadRepairTypeOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/userGroup`,
      "POST",
      {
        search: inputValue,
      }
    ).then((data) => {
      const options = data.map((item: any) => ({
        value: item.id,
        label: item.text,
        is_flagtype: item.is_flagtype,
      }));
      options.unshift({
        value: "",
        label: "ทั้งหมด",
        is_flagtype: "",
      });
      callback(options);
    });
  };

  const openCalendar = (type: "month" | "year") => {
    setActiveCal(type);
    setCalendarOpen(true);
  };


  const handleResetForm = useCallback(() => {
    // ตั้งค่าเดือน/ปี เป็นเดือน/ปี ปัจจุบัน
    const currentDate = dayjs();
    const currentMonth = formatBE(currentDate);
    const currentMonthAPI = formatAPI(currentDate);
    const currentYear = formatYearBE(currentDate);
    const currentYearAPI = formatYearAPI(currentDate);

    setMonth(currentMonth);
    setMonthAPI(currentMonthAPI);
    setYear(currentYear);
    setYearAPI(currentYearAPI);
    setSelectedOptionRepairType(null);
    setEquipmentDetail(null);
    setRepairOptions([]);
    setIsFlagType("");
    setReportFormat({ value: "performance", label: "รายงานผลการปฏิบัติงาน" });
    setResetKey(k => k + 1);
    onSearch({});
  }, [onSearch]);

  const handleSubmit = () => {
    if (activeTab === "monthly") {
      onSearch({
        month: monthAPI, // ส่งค่าในรูปแบบ API
        monthDisplay: month, // ส่งค่าแสดงผลแยกต่างหาก
        search: selectedOptionRepairType?.value || "", // ส่ง repair_type_id
        equipmentDetail: equipmentDetail?.id || "",
        equipmentDetailValue: equipmentDetail,
        reportFormat: reportFormat.value
      });
    } else {
      console.log("yearAPI", yearAPI);
      console.log("year", year);
      onSearch({
        year: yearAPI, // ส่งค่าในรูปแบบ API
        yearDisplay: year, // ส่งค่าแสดงผลแยกต่างหาก
        search: selectedOptionRepairType?.value || "", // ส่ง repair_type_id
        equipmentDetail: equipmentDetail?.id || "",
        equipmentDetailValue: equipmentDetail,
        reportFormat: reportFormat.value
      });
    }
  };

  // ตั้งค่าเริ่มต้นเป็นเดือน/ปี ปัจจุบัน
  useEffect(() => {
    const currentDate = dayjs();
    const currentMonth = formatBE(currentDate);
    const currentMonthAPI = formatAPI(currentDate);
    const currentYear = formatYearBE(currentDate);
    const currentYearAPI = formatYearAPI(currentDate);

    setMonth(currentMonth);
    setMonthAPI(currentMonthAPI);
    setYear(currentYear);
    setYearAPI(currentYearAPI);
  }, []);

  // เคลียร์ค่าเมื่อเปลี่ยน tab
  useEffect(() => {
    const currentDate = dayjs();
    const currentMonth = formatBE(currentDate);
    const currentMonthAPI = formatAPI(currentDate);
    const currentYear = formatYearBE(currentDate);
    const currentYearAPI = formatYearAPI(currentDate);

    setMonth(currentMonth);
    setMonthAPI(currentMonthAPI);
    setYear(currentYear);
    setYearAPI(currentYearAPI);
    setSelectedOptionRepairType(null);
    setEquipmentDetail(null);
    setRepairOptions([]);
    setIsFlagType("");
    setReportFormat({ value: "performance", label: "รายงานผลการปฏิบัติงาน" });
    setResetKey(k => k + 1);
  }, [activeTab]);

  useEffect(() => {
    if (!calendarOpen || !activeCal) return;
    const input = monthRef.current; // ใช้ monthRef สำหรับทั้ง month และ year
    const popup = popupRef.current;
    if (input && popup) {
      const rect = input.getBoundingClientRect();
      popup.style.top = `${rect.bottom + window.scrollY + 4}px`; // เพิ่ม 4px gap
      popup.style.left = `${rect.left + window.scrollX}px`;
      popup.style.width = `${Math.max(320, rect.width)}px`;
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

  return (
    <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
      <form>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
          <div style={{ display: 'grid' }}>
            <label style={{ marginBottom: 6 }}>กลุ่มพนักงาน <span className="text-red-500">*</span></label>
            <AsyncSelect<ReactSelectOption, false>
              instanceId="repair-type-select"
              cacheOptions
              defaultOptions
              styles={{
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
              loadOptions={loadRepairTypeOptions}
              onChange={(option) => {
                setSelectedOptionRepairType(option);
                setEquipmentDetail(null);

                setIsFlagType(option?.is_flagtype || "");
              }}
              value={selectedOptionRepairType}
              placeholder="กรุณาพิมพ์คำค้น"
              aria-activedescendant=""
            />
          </div>

          <div>
            <Label>{activeTab === "monthly" ? "เดือน/ปี" : "ปี"} <span className="text-red-500">*</span></Label>
            <div className="relative">
              <input
                ref={monthRef}
                value={activeTab === "monthly" ? month : year}
                placeholder={activeTab === "monthly" ? "เดือน/ปี" : "ปี"}
                onClick={() => openCalendar(activeTab === "monthly" ? "month" : "year")}
                className="w-full p-2 border rounded-md cursor-pointer bg-white dark:bg-gray-900"
                onChange={(e) => activeTab === "monthly" ? setMonth(e.target.value) : setYear(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid' }}>
            <label style={{ marginBottom: 6 }}>รูปแบบรายงาน <span className="text-red-500">*</span></label>
            <Select<ReactSelectOption, false>
              instanceId="report-format-select"
              options={reportFormatOptions}
              styles={{
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
              onChange={(option) => {
                if (option) setReportFormat(option);
              }}
              value={reportFormat}
              placeholder="เลือกรูปแบบรายงาน"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div> </div>
          <div> </div>
          <div className="flex items-end justify-end gap-2">
            <button
              type="button"
              id="search"
              onClick={handleSubmit}
              disabled={!selectedOptionRepairType || (activeTab === "monthly" ? !monthAPI : !yearAPI)}
              className="primary-root text-white px-4 py-2 rounded-md hover:bg-blue-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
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
              width: "320px",
              minWidth: "320px",
              maxWidth: "320px", // Ensures the card doesn't expand
            }}
          >
            {activeCal === "month" ? (
              <MonthPicker onSelect={pickMonth} selectedMonth={monthAPI} />
            ) : (
              <YearPicker onSelect={pickYear} selectedYear={yearAPI} />
            )}
          </div>
        )}

      </form>
    </div>
  );
}


function MonthPicker({ onSelect, selectedMonth }: { onSelect: (d: dayjs.Dayjs) => void; selectedMonth?: string }) {
  const [cur, setCur] = useState(() => {
    // ใช้ selectedMonth ถ้ามี หรือใช้เดือนปัจจุบัน
    return selectedMonth ? dayjs(selectedMonth) : dayjs();
  });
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

  // อัปเดต cur เมื่อ selectedMonth เปลี่ยน
  useEffect(() => {
    if (selectedMonth) {
      setCur(dayjs(selectedMonth));
    }
  }, [selectedMonth]);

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
        {monthsShort.map((label, i) => {
          const isSelected = selectedMonth && dayjs(selectedMonth).month() === i && dayjs(selectedMonth).year() === cur.year();
          return (
            <div
              key={i}
              title={monthsFull[i]}
              onClick={() => onSelect(cur.month(i))}
              className={`cursor-pointer rounded px-2 py-1 text-center hover:bg-blue-100 dark:hover:bg-blue-900 ${isSelected ? 'text-white' : ''
                }`}
              style={{
                backgroundColor: isSelected ? '#125dfd' : ''
              }}
            >
              {label}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function YearPicker({ onSelect, selectedYear }: { onSelect: (d: dayjs.Dayjs) => void; selectedYear?: string }) {
  const [cur, setCur] = useState(() => {
    // เริ่มต้นด้วยปีปัจจุบันเสมอ
    return dayjs();
  });

  // อัปเดต cur เมื่อ selectedYear เปลี่ยน (แต่ไม่เลื่อน grid)
  useEffect(() => {
    if (selectedYear) {
      // ไม่ต้องอัปเดต cur เพื่อไม่ให้ grid เลื่อน
      // setCur(dayjs(selectedYear));
    }
  }, [selectedYear]);

  // สร้างรายการปี 10 ปี (แสดงทศวรรษ)
  const generateYears = () => {
    const years = [];
    const currentDate = dayjs();
    const currentYearBE = currentDate.year() + 543;
    // ใช้ cur.year() เป็นฐานเพื่อให้เลื่อนได้ แต่ไม่เปลี่ยนเมื่อเลือกปี
    const baseYear = cur.year();

    // คำนวณทศวรรษให้เริ่มด้วยปีที่ลงท้ายด้วย 1 (เช่น 2568 -> 2561, 2551 -> 2551)
    // ใช้ baseYear เป็นปี พ.ศ. แล้วแปลงกลับเป็น ค.ศ.
    const baseYearBE = baseYear + 543;
    const decadeStartBE = Math.floor(baseYearBE / 10) * 10 + 1;
    const decadeStart = decadeStartBE - 543;

    for (let i = 0; i < 10; i++) {
      const year = dayjs().year(decadeStart + i);
      const yearBE = year.year() + 543;
      years.push({
        year: year,
        yearBE: yearBE,
        isDisabled: yearBE > currentYearBE // disable ปีในอนาคต
      });
    }
    return years;
  };

  const years = generateYears();

  // ตรวจสอบว่ามีปีที่ disable อยู่หน้าถัดไปหรือไม่
  const hasDisabledYears = years.some(yearData => yearData.isDisabled);
  const allYearsDisabled = years.every(yearData => yearData.isDisabled);

  return (
    <div className="select-none w-[286px] p-2" style={{ position: 'relative' }}>
      {/* ปี  */}
      <div className="flex justify-between items-center mb-2 px-1">
        <button
          type="button"
          data-calendar-nav="prev"
          onClick={() => setCur(cur.subtract(10, "year"))}
          className="p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <ChevronLeft />
        </button>
        <span className="font-medium">
          เลือกปี
        </span>
        <button
          type="button"
          data-calendar-nav="next"
          onClick={() => setCur(cur.add(10, "year"))}
          disabled={hasDisabledYears}
          className={`p-2 rounded ${hasDisabledYears
            ? 'cursor-not-allowed text-gray-400'
            : 'hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
        >
          <ChevronRight />
        </button>
      </div>

      {/* ตารางปี */}
      <div className="grid grid-cols-3 gap-2 px-1">
        {years.map((yearData, i) => {
          const { year, yearBE, isDisabled } = yearData;
          const isSelected = selectedYear && dayjs(selectedYear).year() === year.year();

          // แถวสุดท้าย (index 9) แสดง 1 ปี เว้นว่าง 2 ปี
          if (i === 9) {
            return (
              <React.Fragment key={i}>
                <div
                  onClick={() => !isDisabled && onSelect(year)}
                  className={`rounded px-2 py-1 text-center text-sm ${isDisabled
                    ? 'cursor-not-allowed bg-gray-100 text-gray-400'
                    : 'cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900'
                    } ${isSelected ? 'text-white' : ''}`}
                  style={{
                    backgroundColor: isSelected ? '#125dfd' : isDisabled ? '#f3f4f6' : ''
                  }}
                >
                  {yearBE}
                </div>
                <div></div> {/* เว้นว่าง */}
                <div></div> {/* เว้นว่าง */}
              </React.Fragment>
            );
          }

          return (
            <div
              key={i}
              onClick={() => !isDisabled && onSelect(year)}
              className={`rounded px-2 py-1 text-center text-sm ${isDisabled
                ? 'cursor-not-allowed bg-gray-100 text-gray-400'
                : 'cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900'
                } ${isSelected ? 'text-white' : ''}`}
              style={{
                backgroundColor: isSelected ? '#125dfd' : isDisabled ? '#f3f4f6' : ''
              }}
            >
              {yearBE}
            </div>
          );
        })}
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