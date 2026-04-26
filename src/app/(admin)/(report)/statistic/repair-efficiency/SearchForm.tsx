'use client';

import React, { useState, useEffect, useCallback, useRef } from "react";
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import callApi, { API_BASE_URL } from "@/services/api";
import Select2 from "@/components/ui/select/Select2Api";
import { useAuth } from "@/context/auth/AuthContext";
import Label from "@/components/form/Label";
import BtnSearch from "@/components/button/btnSearch";
import DatepickerSearch from "@/components/form/DatepickerSearch";

dayjs.extend(buddhistEra);
dayjs.locale("th");

interface Option {
    id: string;
    text: string;
}

interface SelectOption {
    value: string;
    label: string;
}

interface SearchFormProps {
    onSearch: (filters: any) => void;
    activeTab: "daily" | "monthly" | "yearly";
}

export default function SearchForm({ onSearch, activeTab }: SearchFormProps) {
    const { user } = useAuth();
    const [division, setDivision] = useState<string>("");
    const [department, setDepartment] = useState<string>("");

    // Date states
    const [selectedDate, setSelectedDate] = useState<string>(dayjs().format("YYYY-MM-DD"));
    const [selectedDateDisplay, setSelectedDateDisplay] = useState<string>(dayjs().format("DD MMMM BBBB"));

    const [selectedMonth, setSelectedMonth] = useState<string>(dayjs().format("YYYY-MM"));
    const [selectedMonthDisplay, setSelectedMonthDisplay] = useState<string>(dayjs().format("MMMM BBBB"));

    const [selectedYear, setSelectedYear] = useState<string>(dayjs().format("YYYY"));
    const [selectedYearDisplay, setSelectedYearDisplay] = useState<string>(dayjs().format("BBBB"));

    // Calendar states
    const [calendarOpen, setCalendarOpen] = useState(false);
    const [activeCal, setActiveCal] = useState<"month" | "year" | null>(null);
    const dateRef = useRef<HTMLInputElement>(null);
    const popupRef = useRef<HTMLDivElement>(null);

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
        const filters: any = {
            division,
            department,
        };

        if (activeTab === "daily") {
            filters.date = selectedDate;
            filters.dateDisplay = selectedDateDisplay;
        } else if (activeTab === "monthly") {
            filters.month = selectedMonth;
            filters.monthDisplay = selectedMonthDisplay;
        } else if (activeTab === "yearly") {
            filters.year = selectedYear;
            filters.yearDisplay = selectedYearDisplay;
        }

        onSearch(filters);
    };

    const [resetKey, setResetKey] = useState(0);

    const handleReset = () => {
        setDivision("");
        setDepartment("");
        const now = dayjs();
        const defaultDate = now.format("YYYY-MM-DD");
        const defaultDateDisplay = now.format("DD MMMM BBBB");
        
        setSelectedDate(defaultDate);
        setSelectedDateDisplay(defaultDateDisplay);
        setSelectedMonth(now.format("YYYY-MM"));
        setSelectedMonthDisplay(now.format("MMMM BBBB"));
        setSelectedYear(now.format("YYYY"));
        setSelectedYearDisplay(now.format("BBBB"));
        setResetKey(prev => prev + 1);
        
        // ส่งค่าปัจจุบันไปค้นหาทันที
        onSearch({
            division: "",
            department: "",
            date: defaultDate,
            dateDisplay: defaultDateDisplay
        });
    };

    const openCalendar = (type: "month" | "year") => {
        setActiveCal(type);
        setCalendarOpen(true);
    };

    const pickMonth = (d: dayjs.Dayjs) => {
        setSelectedMonth(d.format("YYYY-MM"));
        setSelectedMonthDisplay(d.format("MMMM BBBB"));
        setCalendarOpen(false);
    };

    const pickYear = (d: dayjs.Dayjs) => {
        setSelectedYear(d.format("YYYY"));
        setSelectedYearDisplay(d.format("BBBB"));
        setCalendarOpen(false);
    };

    useEffect(() => {
        if (!calendarOpen || !activeCal) return;
        const input = dateRef.current;
        const popup = popupRef.current;
        if (input && popup) {
            const rect = input.getBoundingClientRect();
            popup.style.top = `${rect.bottom + window.scrollY + 4}px`;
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
        <div className="bg-gray-50 dark:bg-gray-800/50 p-6 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm relative">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div>
                    <Label>ฝ่าย</Label>
                    <Select2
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
                        key={`dept-${division}`}
                        value={department}
                        onChange={setDepartment}
                        fetchOptions={fetchDepartments}
                        placeholder={division ? "เลือกแผนก" : "กรุณาเลือกฝ่ายก่อน"}
                        isSearchable={true}
                        disabled={!division}
                    />
                </div>

                {activeTab === "daily" && (
                    <DatepickerSearch
                        key={`date-${resetKey}`}
                        label="วันที่"
                        defaultDate={selectedDate}
                        onDateChange={(val) => {
                            // DatepickerSearch returns formatted string based on its own logic (usually DD MMMM BBBB)
                            // We need to handle mapping it back to YYYY-MM-DD for API
                            setSelectedDateDisplay(val);
                            // We can use dayjs to parse it back if we know the format or pass a formatCallback
                        }}
                        formatCallback={(d) => {
                            setSelectedDate(d.format("YYYY-MM-DD"));
                            return d.format("DD MMMM BBBB");
                        }}
                    />
                )}

                {(activeTab === "monthly" || activeTab === "yearly") && (
                    <div>
                        <Label>{activeTab === "monthly" ? "เดือน/ปี" : "ปี"}</Label>
                        <div className="relative">
                            <input
                                ref={dateRef}
                                value={activeTab === "monthly" ? selectedMonthDisplay : selectedYearDisplay}
                                placeholder={activeTab === "monthly" ? "เลือกเดือน/ปี" : "เลือกปี"}
                                onClick={() => openCalendar(activeTab === "monthly" ? "month" : "year")}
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
                )}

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
                    {activeCal === "month" ? (
                        <MonthPicker onSelect={pickMonth} selectedMonth={selectedMonth} />
                    ) : (
                        <YearPicker onSelect={pickYear} selectedYear={selectedYear} />
                    )}
                </div>
            )}
        </div>
    );
}

// Sub-components copied from evaluation-score/searchForm.tsx for consistency
function MonthPicker({ onSelect, selectedMonth }: { onSelect: (d: dayjs.Dayjs) => void; selectedMonth?: string }) {
    const [cur, setCur] = useState(() => selectedMonth ? dayjs(selectedMonth) : dayjs());
    const monthsShort = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
    const monthsFull = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];

    useEffect(() => { if (selectedMonth) setCur(dayjs(selectedMonth)); }, [selectedMonth]);

    return (
        <div className="select-none w-full">
            <div className="flex justify-between items-center mb-4">
                <button type="button" data-calendar-nav="prev" onClick={() => setCur(cur.subtract(1, "year"))} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                    <ChevronLeft />
                </button>
                <span className="font-bold text-lg">{cur.year() + 543}</span>
                <button type="button" data-calendar-nav="next" onClick={() => setCur(cur.add(1, "year"))} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                    <ChevronRight />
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

function YearPicker({ onSelect, selectedYear }: { onSelect: (d: dayjs.Dayjs) => void; selectedYear?: string }) {
    const [cur, setCur] = useState(dayjs());
    const generateYears = () => {
        const years = [];
        const currentYearBE = dayjs().year() + 543;
        const baseYearBE = cur.year() + 543;
        const decadeStartBE = Math.floor(baseYearBE / 10) * 10 + 1;
        const decadeStart = decadeStartBE - 543;

        for (let i = 0; i < 10; i++) {
            const year = dayjs().year(decadeStart + i);
            const yearBE = year.year() + 543;
            years.push({ year, yearBE, isDisabled: yearBE > currentYearBE });
        }
        return years;
    };

    const years = generateYears();
    const hasDisabledYears = years.some(y => y.isDisabled);

    return (
        <div className="select-none w-full">
            <div className="flex justify-between items-center mb-4">
                <button type="button" data-calendar-nav="prev" onClick={() => setCur(cur.subtract(10, "year"))} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                    <ChevronLeft />
                </button>
                <span className="font-bold text-lg text-blue-600">เลือกปี</span>
                <button type="button" data-calendar-nav="next" onClick={() => setCur(cur.add(10, "year"))} disabled={hasDisabledYears} className={`p-2 rounded-full ${hasDisabledYears ? 'text-gray-300 cursor-not-allowed' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
                    <ChevronRight />
                </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
                {years.map((y, i) => {
                    const isSelected = selectedYear && dayjs(selectedYear).year() === y.year.year();
                    return (
                        <div
                            key={i}
                            onClick={() => !y.isDisabled && onSelect(y.year)}
                            className={`rounded-lg px-2 py-3 text-center text-sm font-medium transition-all ${y.isDisabled ? 'text-gray-300 cursor-not-allowed italic' : isSelected ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-blue-50 dark:hover:bg-blue-900/30 cursor-pointer'}`}
                        >
                            {y.yearBE}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function ChevronLeft() {
    return <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16"><path fillRule="evenodd" d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z" /></svg>;
}
function ChevronRight() {
    return <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16"><path fillRule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z" /></svg>;
}
