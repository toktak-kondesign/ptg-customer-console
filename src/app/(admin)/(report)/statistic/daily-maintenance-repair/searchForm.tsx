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



interface SearchFormProps {
  onSearch: (filters: any) => void;
  onClear?: () => void;
}

export default function SearchForm({ onSearch, onClear }: SearchFormProps) {
  const [resetKey, setResetKey] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [repairOptions, setRepairOptions] = useState<Option[]>([]);
  const [isFlagtype, setIsFlagType] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [activeCal, setActiveCal] = useState<"date" | null>(null);
  const [selectedOptionRepairType, setSelectedOptionRepairType] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [equipmentDetail, setEquipmentDetail] =
    useState<SingleValue<Option>>(null);

  const dateRef = useRef<HTMLInputElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const [date, setDate] = useState<string>('');
  const [dateAPI, setDateAPI] = useState<string>('');

  const formatBE = (d: dayjs.Dayjs) => d.format("DD MMMM BBBB");
  const formatAPI = (d: dayjs.Dayjs) => d.format("YYYY-MM-DD");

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

  const handleDateSelect = (date: dayjs.Dayjs) => {
    setDate(formatBE(date));
    setDateAPI(formatAPI(date));
    setCalendarOpen(false);
  };

  const openCalendar = (type: "date") => {
    setActiveCal(type);
    setCalendarOpen(true);
  };

  const loadRepairItemOptions = async (repairTypeId: string) => {
    if (!repairTypeId) return [];
    const data = await callApi<any[]>(
      `${API_BASE_URL}v1/select/equipType`,
      "POST",
      {
        length: "-1",
        search: "",
        repair_type: repairTypeId,
        status: 0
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
    const currentDateThai = formatBE(currentDate);
    const currentDateAPI = formatAPI(currentDate);

    setDate(currentDateThai);
    setDateAPI(currentDateAPI);
    setSelectedOptionRepairType(null);
    setEquipmentDetail(null);
    setRepairOptions([]);
    setIsFlagType("");
    setResetKey(k => k + 1);

    // เรียก onClear ถ้ามี
    if (onClear) {
      onClear();
    } else {
      onSearch({});
    }
  }, [onSearch, onClear]);

  const handleSubmit = () => {
    onSearch({
      date: dateAPI, // ส่งค่าในรูปแบบ API
      dateDisplay: date, // ส่งค่าแสดงผลแยกต่างหาก
      repair_type_id: selectedOptionRepairType?.value || "", // ส่ง repair_type_id
      equipType_id: equipmentDetail?.id || "",
      equipmentDetail: equipmentDetail?.id || "",
      equipmentDetailValue: equipmentDetail
    });
  };

  // ตั้งค่าเริ่มต้นเป็นเดือน/ปี ปัจจุบัน
  useEffect(() => {
    setMounted(true);
    const currentDate = dayjs();
    const currentDateThai = formatBE(currentDate);
    const currentDateAPI = formatAPI(currentDate);

    setDate(currentDateThai);
    setDateAPI(currentDateAPI);
  }, []);

  useEffect(() => {
    if (!calendarOpen || !activeCal) return;
    const input = activeCal === "date" ? dateRef.current : null;
    const popup = calendarRef.current;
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
      if (calendarRef.current && !calendarRef.current.contains(target)) {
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
            {mounted ? (
              <AsyncSelect<ReactSelectOption, false>
                instanceId="repair-type-select"
                cacheOptions
                defaultOptions
                isSearchable={true}
                isClearable={false}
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
            ) : (
              <div style={{ height: '38px', borderRadius: '4px', border: '1px solid #e5e7eb' }} className="bg-white dark:bg-gray-700" />
            )}
          </div>

          <div style={{ display: 'grid' }}>
            <label style={{ marginBottom: 6 }}>ประเภทอุปกรณ์ </label>
            {mounted ? (
              <AsyncSelect<Option, false>
                instanceId="repair-item-select"
                key={selectedOptionRepairType?.value || "no-type"}
                cacheOptions
                defaultOptions={repairOptions.length === 0 ? [{ id: 'no-data', text: 'ไม่พบข้อมูล', label: 'ไม่พบข้อมูล' }] : repairOptions}
                isSearchable={true}
                isClearable={false}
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
                  if (option && option.id !== 'no-data') {
                    setEquipmentDetail(option);
                  }
                }}
                value={equipmentDetail}
                placeholder="กรุณาพิมพ์คำค้น"
                isDisabled={!selectedOptionRepairType}
                isOptionDisabled={(option) => option.id === 'no-data'}
              />
            ) : (
              <div style={{ height: '38px', borderRadius: '4px', border: '1px solid #e5e7eb' }} className="bg-white dark:bg-gray-700" />
            )}
          </div>
          <div>
            <Label>วันที่ <span className="text-red-500">*</span></Label>
            <div className="relative">
              <input
                key={date || 'empty-date'}
                type="text"
                id="date"
                ref={dateRef}
                value={date}
                onClick={() => openCalendar('date')}
                onChange={(e) => setDate(e.target.value)}
                placeholder="วัน/เดือน/ปี"
                // readOnly
                className="w-full cursor-pointer rounded-md border p-2"
              />
              <div
                className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 transform cursor-pointer items-center justify-center text-gray-400"
                onClick={() => openCalendar('date')}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  fill="currentColor"
                  viewBox="0 0 16 16"
                >
                  <path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2m-3.5-7h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5m-2.5.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zM5 9.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zm3.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {calendarOpen && (
          <div
            ref={calendarRef}
            className="absolute z-50 rounded-lg border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-700 dark:bg-gray-800"
            style={{ position: 'fixed', width: '300px', minWidth: '300px', maxWidth: '300px' }}
          >
            <DatePickerCalendar
              onSelect={handleDateSelect}
              selectedDate={dateAPI ? dayjs(dateAPI) : null}
            />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div> </div>
          <div> </div>
          <div className="flex items-end justify-end gap-2">
            <button
              type="button"
              id="search"
              onClick={handleSubmit}
              disabled={!dateAPI || !selectedOptionRepairType}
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
      </form>
    </div>
  );
}

function DatePickerCalendar({
  onSelect,
  selectedDate: propSelectedDate
}: {
  onSelect: (date: dayjs.Dayjs) => void;
  selectedDate?: dayjs.Dayjs | null;
}) {
  const [currentMonth, setCurrentMonth] = useState<dayjs.Dayjs>(dayjs());
  const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs | null>(propSelectedDate || null);

  // Ensure Thai locale is applied
  dayjs.locale('th');

  // Update selectedDate when prop changes
  useEffect(() => {
    setSelectedDate(propSelectedDate || null);
  }, [propSelectedDate]);

  // Update currentMonth to show the month of selected date
  useEffect(() => {
    if (propSelectedDate) {
      setCurrentMonth(propSelectedDate);
    }
  }, [propSelectedDate]);

  // Generate calendar days
  const generateCalendarDays = () => {
    const startOfMonth = currentMonth.startOf('month');
    const endOfMonth = currentMonth.endOf('month');
    const startDay = startOfMonth.day(); // Day of week (0-6)
    const daysInMonth = endOfMonth.date();

    const calendarDays = [];

    // Add empty cells for days before the first day of month
    for (let i = 0; i < startDay; i++) {
      calendarDays.push(<div key={`empty-${i}`} className="h-8 w-8"></div>);
    }

    // Add cells for each day in the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = currentMonth.date(day);
      const isToday = date.format('YYYY-MM-DD') === dayjs().format('YYYY-MM-DD');
      const isSelected =
        selectedDate && date.format('YYYY-MM-DD') === selectedDate.format('YYYY-MM-DD');
      const isFuture = date.isAfter(dayjs(), 'day');
      const isDisabled = isFuture;

      calendarDays.push(
        <div
          key={`day-${day}`}
          className={`flex h-8 w-8 items-center justify-center rounded-full ${isDisabled
            ? 'cursor-not-allowed text-gray-300 dark:text-gray-600'
            : 'cursor-pointer'
            } ${isSelected && !isDisabled
              ? 'bg-blue-500 text-white'
              : isToday && !isDisabled && !selectedDate
                ? 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300'
                : !isDisabled
                  ? 'hover:bg-gray-100 dark:hover:bg-gray-700'
                  : ''
            }`}
          onClick={() => {
            if (!isDisabled) {
              setSelectedDate(date);
              onSelect(date);
            }
          }}
        >
          {day}
        </div>,
      );
    }

    return calendarDays;
  };

  // Previous month
  const prevMonth = () => {
    setCurrentMonth(currentMonth.subtract(1, 'month'));
  };

  // Next month
  const nextMonth = () => {
    setCurrentMonth(currentMonth.add(1, 'month'));
  };

  // Thai month names manually defined
  const thMonths = [
    'มกราคม',
    'กุมภาพันธ์',
    'มีนาคม',
    'เมษายน',
    'พฤษภาคม',
    'มิถุนายน',
    'กรกฎาคม',
    'สิงหาคม',
    'กันยายน',
    'ตุลาคม',
    'พฤศจิกายน',
    'ธันวาคม',
  ];

  // Day names
  const dayNames = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

  return (
    <div className="select-none">
      <div className="mb-4 flex items-center justify-between">
        <button
          data-calendar-nav="prev"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            prevMonth();
          }}
          className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
        >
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
        </button>

        <h3 className="text-lg font-medium">
          {/* Display month name and Buddhist year */}
          {thMonths[currentMonth.month()]} {parseInt(currentMonth.format('YYYY')) + 543}
        </h3>

        <button
          data-calendar-nav="next"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            nextMonth();
          }}
          className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
        >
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
        </button>
      </div>

      <div className="mb-2 grid grid-cols-7 gap-1">
        {dayNames.map((day, index) => (
          <div
            key={`dayname-${index}`}
            className="text-center text-xs text-gray-500 dark:text-gray-400"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">{generateCalendarDays()}</div>

      <div className="mt-4 text-right">
        <button
          data-calendar-nav="today"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            const today = dayjs();
            setSelectedDate(today);
            onSelect(today);
          }}
          className="rounded bg-gray-100 px-3 py-1 text-xs hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
        >
          วันนี้
        </button>
      </div>
    </div>
  );
}
