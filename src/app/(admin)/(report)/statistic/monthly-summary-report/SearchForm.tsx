'use client';

import React, { useState, useEffect, useRef } from "react";
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import callApi, { API_BASE_URL } from "@/services/api";
import Select2 from "@/components/ui/select/Select2Api";
import { useAuth } from "@/context/auth/AuthContext";
import Label from "@/components/form/Label";
import BtnSearch from "@/components/button/btnSearch";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import { EquipmentOption } from "@/app/(admin)/(maintenance-installation)/repair-service-records/form/[id]/page";


dayjs.extend(buddhistEra);
dayjs.locale("th");

interface Option {
    id: string;
    text: string;
    code?: string;
    value?: string;
    label?: string;
}
interface ReactSelectOption {
    value: string;
    label: string;
    option?: EquipmentOption;
    is_flagtype?: string | null;
  }
interface SelectOption {
    value: string;
    label: string;
}

interface SearchFormProps {
    onSearch: (filters: any) => void;
}

export default function SearchForm({ onSearch }: SearchFormProps) {
    const { user } = useAuth();
    
    // Form states
    const [division, setDivision] = useState<string>("");
    const [department, setDepartment] = useState<string>("");
    const [selectedOptionRepairType, setSelectedOptionRepairType] =
        useState<SingleValue<ReactSelectOption>>(null);
    const [equipmentDetail, setEquipmentDetail] =
        useState<SingleValue<Option>>(null);
    const [isFlagtype, setIsFlagType] = useState<string>("");
    
    // Date states
    const [selectedMonth, setSelectedMonth] = useState<string>(dayjs().format("YYYY-MM"));
    const [selectedMonthDisplay, setSelectedMonthDisplay] = useState<string>(dayjs().format("MMMM BBBB"));

    // Calendar states
    const [calendarOpen, setCalendarOpen] = useState(false);
    const [resetKey, setResetKey] = useState(0);
    const dateRef = useRef<HTMLInputElement>(null);
    const popupRef = useRef<HTMLDivElement>(null);

    // Fetchers
    const fetchRepairTypes = async (query: string): Promise<SelectOption[]> => {
        try {
            const res = await callApi<Option[]>(
                `${API_BASE_URL}/v1/select/repair_type`,
                "POST",
                { search: query }
            );
            return (res || []).map(item => ({ value: item.id, label: item.text }));
        } catch (error) {
            console.error("Error fetching repair types:", error);
            return [];
        }
    };

    const fetchDivisions = async (query: string): Promise<SelectOption[]> => {
        if (!user?.company_id) return [];
        try {
            const res = await callApi<Option[]>(
                `${API_BASE_URL}/v1/select/partsBycompany/${user.company_id}`,
                "POST",
                { search: query }
            );
            return (res || []).map(item => ({ value: item.id, label: item.text }));
        } catch (error) {
            console.error("Error fetching divisions:", error);
            return [];
        }
    };

    const fetchDepartments = async (query: string): Promise<SelectOption[]> => {
        if (!division) return [];
        try {
            const res = await callApi<Option[]>(
                `${API_BASE_URL}/v1/select/departmentsBypart/${division}`,
                "POST",
                { search: query }
            );
            return (res || []).map(item => ({ value: item.id, label: item.text }));
        } catch (error) {
            console.error("Error fetching departments:", error);
            return [];
        }
    };

    const handleSearchSubmit = () => {
        onSearch({
            repair_type_id: selectedOptionRepairType?.value || "",
            part_id: division,
            department_id: department,
            month: selectedMonth,
            monthDisplay: selectedMonthDisplay,
            search: selectedOptionRepairType?.value || "",
            equipmentDetail: equipmentDetail?.id || "",
            equipmentDetailValue: equipmentDetail,
            isFlagtype: isFlagtype,
        });
    };

    const handleReset = () => {
        setDivision("");
        setDepartment("");
        setSelectedOptionRepairType(null);
        setEquipmentDetail(null);
        setIsFlagType("");
        const now = dayjs();
        const defaultMonth = now.format("YYYY-MM");
        const defaultMonthDisplay = now.format("MMMM BBBB");
        
        setSelectedMonth(defaultMonth);
        setSelectedMonthDisplay(defaultMonthDisplay);
        setResetKey(prev => prev + 1);
        
        onSearch({
            repair_type_id: "",
            part_id: "",
            department_id: "",
            month: defaultMonth,
            monthDisplay: defaultMonthDisplay,
            search: "",
            equipmentDetail: "",
            equipmentDetailValue: null,
            isFlagtype: "",
        });
    };

    const pickMonth = (d: dayjs.Dayjs) => {
        setSelectedMonth(d.format("YYYY-MM"));
        setSelectedMonthDisplay(d.format("MMMM BBBB"));
        setCalendarOpen(false);
    };

    // Auto-close calendar and positioning
    useEffect(() => {
        if (!calendarOpen) return;
        const input = dateRef.current;
        const popup = popupRef.current;
        if (input && popup) {
            const rect = input.getBoundingClientRect();
            popup.style.top = `${rect.bottom + window.scrollY + 4}px`;
            popup.style.left = `${rect.left + window.scrollX}px`;
        }
    }, [calendarOpen]);

    useEffect(() => {
        const close = (e: MouseEvent) => {
            if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
                setCalendarOpen(false);
            }
        };
        document.addEventListener("mousedown", close);
        return () => document.removeEventListener("mousedown", close);
    }, []);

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

    return (
        <div className="bg-gray-50 dark:bg-gray-800/50 p-6 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div style={{ display: 'grid' }}>
                    <label style={{ marginBottom: 6 }}>กลุ่มพนักงาน <span className="text-red-500">*</span></label>
                    <AsyncSelect<ReactSelectOption, false>
                        key={`repair-${resetKey}`}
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
                    <Label>ฝ่าย</Label>
                    <Select2
                        key={`div-${resetKey}`}
                        value={division}
                        onChange={(val) => {
                            setDivision(val);
                            setDepartment("");
                        }}
                        fetchOptions={fetchDivisions}
                        placeholder="เลือกฝ่าย"
                        isSearchable={true}
                    />
                </div>
                <div>
                    <Label>แผนก</Label>
                    <Select2
                        key={`dept-${division}-${resetKey}`}
                        value={department}
                        onChange={setDepartment}
                        fetchOptions={fetchDepartments}
                        placeholder={division ? "เลือกแผนก" : "กรุณาเลือกฝ่ายก่อน"}
                        isSearchable={true}
                        disabled={!division}
                    />
                </div>
                <div>
                    <Label>เดือน</Label>
                    <div className="relative">
                        <input
                            ref={dateRef}
                            value={selectedMonthDisplay}
                            placeholder="เลือกเดือน/ปี"
                            onClick={() => setCalendarOpen(true)}
                            onKeyDown={(e) => e.preventDefault()}
                            className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-all outline-none cursor-pointer"
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                <path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2m-3.5-7h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5m-2.5.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zM5 9.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zm3.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5z" />
                            </svg>
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-4 flex justify-end items-end pt-2">
                    <BtnSearch onSearch={handleSearchSubmit} onReset={handleReset} />
                </div>
            </div>

            {calendarOpen && (
                <div
                    ref={popupRef}
                    className="absolute z-[999] p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl animate-in fade-in zoom-in duration-200"
                    style={{ position: "fixed", width: "320px" }}
                >
                    <MonthPicker onSelect={pickMonth} selectedMonth={selectedMonth} />
                </div>
            )}
        </div>
    );
}

function MonthPicker({ onSelect, selectedMonth }: { onSelect: (d: dayjs.Dayjs) => void; selectedMonth?: string }) {
    const [cur, setCur] = useState(() => selectedMonth ? dayjs(selectedMonth) : dayjs());
    const monthsShort = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
    const monthsFull = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];

    useEffect(() => { if (selectedMonth) setCur(dayjs(selectedMonth)); }, [selectedMonth]);

    return (
        <div className="select-none w-full">
            <div className="flex justify-between items-center mb-4">
                <button type="button" onClick={() => setCur(cur.subtract(1, "year"))} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16"><path fillRule="evenodd" d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z" /></svg>
                </button>
                <span className="font-bold text-lg">{cur.year() + 543}</span>
                <button type="button" onClick={() => setCur(cur.add(1, "year"))} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16"><path fillRule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z" /></svg>
                </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
                {monthsShort.map((label, i) => {
                    const isSelected = selectedMonth && dayjs(selectedMonth).month() === i && dayjs(selectedMonth).year() === cur.year();
                    return (
                        <div
                            key={i}
                            title={monthsFull[i]}
                            onClick={() => onSelect(cur.month(i))}
                            className={`cursor-pointer rounded-lg px-2 py-3 text-center text-sm font-medium transition-all ${isSelected ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-blue-50 dark:hover:bg-blue-900/30'}`}
                        >
                            {label}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
