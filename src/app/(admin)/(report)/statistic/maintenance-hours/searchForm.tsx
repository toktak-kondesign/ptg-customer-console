"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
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



export default function SearchForm({ onSearch }: { onSearch: (filters: any) => void }) {
  const [resetKey, setResetKey] = useState(0);
  const [repairOptions, setRepairOptions] = useState<Option[]>([]);
  const [isFlagtype, setIsFlagType] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [activeCal, setActiveCal] = useState<"month" | null>(null);
  const [selectedOptionRepairType, setSelectedOptionRepairType] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [equipmentDetail, setEquipmentDetail] =
    useState<SingleValue<Option>>(null);

  const monthRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [month, setMonth] = useState<string>('');
  const [monthAPI, setMonthAPI] = useState<string>('');

  const formatBE = (d: dayjs.Dayjs) => d.format("MMMM BBBB");
  const formatAPI = (d: dayjs.Dayjs) => d.format("YYYY-MM");
  const pickMonth = (d: dayjs.Dayjs) => {
    setMonth(formatBE(d));
    // เก็บค่าในรูปแบบ API แยกต่างหาก
    setMonthAPI(formatAPI(d));
    setCalendarOpen(false);
  };
  const loadRepairTypeOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/repair_type`,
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
      callback(options);
    });
  };

  const openCalendar = (type: "month") => {
    setActiveCal(type);
    setCalendarOpen(true);
  };


  const loadEquipmentOptions = async (
    inputValue: string,
    repairTypeId: string
  ): Promise<Equipment[]> => {
    if (!repairTypeId) return [];
    const data = await callApi<Equipment[]>(
      `${API_BASE_URL}v1/select/EquipmentsByRepair_list/${repairTypeId}`,
      "POST",
      { search: inputValue, length: "-1" }
    );
    return data.map((item: Equipment) => ({
      ...item,
      value: item.id,
      label: `${item.option.xVehicleID_c} | ${item.text}`, // assuming name is a string
    }));
  };
  const loadRepairItemOptions = async (repairTypeId: string) => {
    if (!repairTypeId) return [];
    const data = await callApi<any[]>(
      `${API_BASE_URL}v1/select/equipType`,
      "POST",
      {
        length: "-1",
        search: "",
        repair_type: repairTypeId
      }
    );
    // เพิ่ม value field และ label ที่ถูกต้องเพื่อให้ตรงกับ AsyncSelect
    const optionsWithValue = data.map((item: any) => ({
      ...item,
      value: item.id,
      label: `${item.code} | ${item.text}`
    }));
    setRepairOptions(optionsWithValue);
  };

  const handleResetForm = useCallback(() => {
    // ตั้งค่าเดือน/ปี เป็นเดือน/ปี ปัจจุบัน
    const currentDate = dayjs();
    const currentMonth = formatBE(currentDate);
    const currentMonthAPI = formatAPI(currentDate);

    setMonth(currentMonth);
    setMonthAPI(currentMonthAPI);
    setSelectedOptionRepairType(null);
    setEquipmentDetail(null);
    setRepairOptions([]);
    setIsFlagType("");
    setResetKey(k => k + 1);
    onSearch({});
  }, [onSearch]);

  const handleSubmit = () => {
    onSearch({
      month: monthAPI, // ส่งค่าในรูปแบบ API
      monthDisplay: month, // ส่งค่าแสดงผลแยกต่างหาก
      repair_type_id: selectedOptionRepairType?.value || "", // ส่ง repair_type_id
      equipType_id: equipmentDetail?.id || "",
      equipmentDetail: equipmentDetail?.id || "",
      equipmentDetailValue: equipmentDetail
    });
  };

  // ตั้งค่าเริ่มต้นเป็นเดือน/ปี ปัจจุบัน
  useEffect(() => {
    const currentDate = dayjs();
    const currentMonth = formatBE(currentDate);
    const currentMonthAPI = formatAPI(currentDate);

    setMonth(currentMonth);
    setMonthAPI(currentMonthAPI);
  }, []);

  useEffect(() => {
    if (!calendarOpen || !activeCal) return;
    const input = activeCal === "month" ? monthRef.current : null;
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

  return (
    <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
      <form>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
          <div style={{ display: 'grid' }}>
            <label style={{ marginBottom: 6 }}>ระบุประเภท <span className="text-red-500">*</span></label>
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
                loadRepairItemOptions(option?.value || "");
                setIsFlagType(option?.is_flagtype || "");
              }}
              value={selectedOptionRepairType}
              placeholder="กรุณาพิมพ์คำค้น"
            />
          </div>

          <div style={{ display: 'grid' }}>
            <label style={{ marginBottom: 6 }}>ประเภทอุปกรณ์ </label>
            <AsyncSelect<Option, false>
              instanceId="repair-item-select"
              key={selectedOptionRepairType?.value || "no-type"}
              cacheOptions
              defaultOptions={repairOptions.length === 0 ? [{ id: 'no-data', text: 'ไม่พบข้อมูล', label: 'ไม่พบข้อมูล' }] : repairOptions}
              isClearable
              styles={{
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                menu: (base) => ({ ...base, zIndex: 9999 }),
              }}
              loadOptions={(inputValue, callback) => {
                if (!inputValue) {
                  if (repairOptions.length === 0) {
                    callback([{ id: 'no-data', text: 'ไม่พบข้อมูล', label: 'ไม่พบข้อมูล' }]);
                  } else {
                    callback(repairOptions);
                  }
                  return;
                }
                const filtered = repairOptions.filter(option => {
                  const searchText = option.label ?? `${option.code ?? ''} | ${option.text}`;
                  return searchText.toLowerCase().includes(inputValue.toLowerCase());
                });
                if (filtered.length === 0) {
                  callback([{ id: 'no-data', text: 'ไม่พบข้อมูล', label: 'ไม่พบข้อมูล' }]);
                } else {
                  callback(filtered);
                }
              }}
              onChange={(option) => {
                if (!option) {
                  setEquipmentDetail(null);
                  return;
                }
                if (option.id !== 'no-data') setEquipmentDetail(option);
              }}
              value={equipmentDetail}
              placeholder="กรุณาพิมพ์คำค้น"
              isDisabled={!selectedOptionRepairType}
              isOptionDisabled={(option) => option.id === 'no-data'}
            />
          </div>
          <div>
            <Label>เดือน/ปี <span className="text-red-500">*</span></Label>
            <div className="relative">
              <input
                ref={monthRef}
                value={month}
                placeholder="เดือน/ปี"
                onClick={() => openCalendar("month")}
                className="w-full p-2 border rounded-md cursor-pointer bg-white dark:bg-gray-900"
                onChange={(e) => setMonth(e.target.value)}
              />
            </div>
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
              disabled={!monthAPI || !selectedOptionRepairType}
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
              width: "300px",
              minWidth: "300px",
              maxWidth: "300px", // Ensures the card doesn't expand
            }}
          >
            <MonthPicker onSelect={pickMonth} selectedMonth={monthAPI} />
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