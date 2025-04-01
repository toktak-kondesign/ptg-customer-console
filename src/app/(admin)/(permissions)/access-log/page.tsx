'use client';
import React, { useState, useRef, useEffect } from "react";
import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import 'dayjs/locale/th';
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import DataTable from "@/components/ui/table/DataTable";
import { encryptId } from "@/utils/idEncryption";

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

export default function UserAccessLogPage() {
    // States for date values
    const [startDate, setStartDate] = useState<string>("");
    const [endDate, setEndDate] = useState<string>("");
    const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
    const [activeCalendar, setActiveCalendar] = useState<"start" | "end" | null>(null);

    // Refs for calendar positioning
    const startDateRef = useRef<HTMLInputElement>(null);
    const endDateRef = useRef<HTMLInputElement>(null);
    const calendarRef = useRef<HTMLDivElement>(null);

    // Format date as Buddhist Era (BE)
    const formatToBuddhistDate = (date: dayjs.Dayjs | null): string => {
        if (!date) return "";
        return date.format('DD MMMM BBBB'); // BBBB is Buddhist year in Thai
    };

    // Handle date selection
    const handleDateSelect = (date: dayjs.Dayjs) => {
        if (activeCalendar === "start") {
            setStartDate(formatToBuddhistDate(date));
        } else if (activeCalendar === "end") {
            setEndDate(formatToBuddhistDate(date));
        }
        setCalendarOpen(false);
    };

    // Open calendar for specific input
    const openCalendar = (type: "start" | "end") => {
        setActiveCalendar(type);
        setCalendarOpen(true);
    };

    // Close calendar when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            // Check if the click was on a calendar button
            const target = event.target as HTMLElement;
            const isPrevNextBtn = target.closest('button[data-calendar-nav]');

            if (isPrevNextBtn) {
                // Don't close if clicking on prev/next buttons
                return;
            }

            if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
                setCalendarOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Position the calendar popup based on the active input
    useEffect(() => {
        if (!calendarOpen || !activeCalendar) return;

        const positionCalendar = () => {
            const inputRef = activeCalendar === "start" ? startDateRef : endDateRef;
            const calendarElement = calendarRef.current;
            const inputElement = inputRef.current;

            if (calendarElement && inputElement) {
                const inputRect = inputElement.getBoundingClientRect();
                calendarElement.style.top = `${inputRect.bottom + window.scrollY}px`;
                calendarElement.style.left = `${inputRect.left + window.scrollX}px`;
                calendarElement.style.width = `${Math.max(280, inputRect.width)}px`;
            }
        };

        positionCalendar();
        window.addEventListener('resize', positionCalendar);

        return () => {
            window.removeEventListener('resize', positionCalendar);
        };
    }, [calendarOpen, activeCalendar]);

    return (
        <div className="p-4">
            <PageBreadCrumb
                pageTitle="ประวัติการเข้าใช้งาน"
                pageName={[
                    "กำหนดสิทธิ์การเข้าใช้งาน",
                    "ประวัติการเข้าใช้งาน",
                ]}
                paths={[
                    '',
                    '/access-log'
                ]}
            />

            <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm dark:bg-gray-800 dark:text-white/90">
                <div className="bg-gray-50 border border-gray-100 rounded-md p-8 shadow-sm dark:bg-gray-700 dark:border-gray-600">
                    <form>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400" htmlFor="inputSearch">ค้นหา</label>
                                <input
                                    type="text"
                                    id="inputSearch"
                                    placeholder="หัวข้อ"
                                    className="w-full p-2 border rounded-md"
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400" htmlFor="inputSystem">ระบบงาน</label>
                                <select id="inputSystem" className="w-full p-2 border rounded-md">
                                    <option>ทั้งหมด</option>
                                    <option>e-Licensing</option>
                                    <option>กำหนดสิทธิ์การเข้าใช้งาน</option>
                                </select>
                            </div>
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400" htmlFor="inputMenu">เมนูการใช้งาน</label>
                                <select id="inputMenu" className="w-full p-2 border rounded-md">
                                    <option>ทั้งหมด</option>
                                    <option>ตรวจสอบการขึ้นทะเบียน</option>
                                    <option>ตรวจสอบการขอแก้ไข</option>
                                    <option>กลุ่มผู้ใช้งานระบบ</option>
                                    <option>รายชื่อผู้เข้าใช้งาน</option>
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400" htmlFor="startDate">วันที่เริ่มต้น</label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        id="startDate"
                                        ref={startDateRef}
                                        value={startDate}
                                        onClick={() => openCalendar("start")}
                                        placeholder="วัน/เดือน/ปี"
                                        readOnly
                                        className="w-full p-2 border rounded-md cursor-pointer"
                                    />
                                    <div
                                        className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                                        onClick={() => openCalendar("start")}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                            <path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2m-3.5-7h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5m-2.5.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zM5 9.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zm3.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5z" />
                                        </svg>
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400" htmlFor="endDate">ถึงวันที่</label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        id="endDate"
                                        ref={endDateRef}
                                        value={endDate}
                                        onClick={() => openCalendar("end")}
                                        placeholder="วัน/เดือน/ปี"
                                        readOnly
                                        className="w-full p-2 border rounded-md cursor-pointer"
                                    />
                                    <div
                                        className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
                                        onClick={() => openCalendar("end")}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                            <path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2m-3.5-7h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5m-2.5.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zM5 9.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5zm3.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5z" />
                                        </svg>
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400" htmlFor="inputUsername">ชื่อผู้เข้าใช้งาน</label>
                                <input
                                    type="text"
                                    id="inputUsername"
                                    placeholder="ชื่อผู้เข้าใช้งาน"
                                    className="w-full p-2 border rounded-md"
                                />
                            </div>
                        </div>

                        {/* Calendar Popup */}
                        {calendarOpen && (
                            <div
                                ref={calendarRef}
                                className="absolute z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-4"
                                style={{ position: 'fixed' }}
                            >
                                <DatePickerCalendar onSelect={handleDateSelect} />
                            </div>
                        )}

                        <div className="flex justify-end mt-4">
                            <button
                                type="button"
                                name="search"
                                id="search"
                                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                            >
                                ค้นหา
                            </button>
                        </div>
                    </form>
                </div>

                <div className="mt-6">
                    <DataTable
                        className="text-sm"
                        id="access-log-table"
                        hasPagination={true}
                        columns={[
                            { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
                            { id: 'access_date', label: 'วันที่เข้าใช้งาน', align: 'center', nowrap: true, sortable: true },
                            { id: 'user_name', label: 'ชื่อผู้เข้าใช้งานระบบ', align: 'left', nowrap: true, sortable: true },
                            { id: 'topic', label: 'หัวข้อ', align: 'center', nowrap: true, sortable: true },
                            {
                                id: 'system',
                                label: 'ระบบงาน',
                                align: 'left',
                                nowrap: true,
                                sortable: true,
                                renderCell: (_, row) => (
                                    <div>
                                        <span>ระบบ : {row.system_name}</span>
                                        <br />
                                        <span>เมนู : {row.menu_name}</span>
                                    </div>
                                )
                            },
                            { id: 'ip_address', label: 'IP Address', align: 'left', nowrap: true, sortable: true },
                            {
                                id: 'actions',
                                label: 'รายละเอียด',
                                align: 'center',
                                nowrap: true,
                                sortable: false,
                                renderCell: (_, row) => (
                                    <a
                                        href={`/access-log/${encryptId(row.id)}`}
                                        className="px-2 py-1  rounded-md hover:bg-green-700 hover:text-white transition-colors inline-flex items-center justify-center"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                        </svg>
                                    </a>
                                )
                            }
                        ]}
                        data={[
                            {
                                id: '1',
                                access_date: '01/12/2567 11.35 น.',
                                user_name: 'นางสาวมัลลิกา ลีบำรุง',
                                topic: 'เพิ่ม',
                                system_name: 'กำหนดสิทธิ์การเข้าใช้งาน',
                                menu_name: 'รายชื่อผู้เข้าใช้งาน',
                                ip_address: '58.136.77.135'
                            },
                            {
                                id: '2',
                                access_date: '29/11/2567 11.20 น.',
                                user_name: 'นางสาวมัลลิกา ลีบำรุง',
                                topic: 'แก้ไข',
                                system_name: 'กำหนดสิทธิ์การเข้าใช้งาน',
                                menu_name: 'รายชื่อผู้เข้าใช้งาน',
                                ip_address: '58.136.77.135'
                            },
                            {
                                id: '3',
                                access_date: '28/11/2567 09.45 น.',
                                user_name: 'นางสาวมัลลิกา ลีบำรุง',
                                topic: 'เพิ่ม',
                                system_name: 'กำหนดสิทธิ์การเข้าใช้งาน',
                                menu_name: 'รายชื่อผู้เข้าใช้งาน',
                                ip_address: '58.136.77.135'
                            }
                        ]}
                    />
                </div>
            </div>
        </div>
    );
}

// Date Picker Calendar Component
function DatePickerCalendar({ onSelect }: { onSelect: (date: dayjs.Dayjs) => void }) {
    const [currentMonth, setCurrentMonth] = useState<dayjs.Dayjs>(dayjs());
    const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs | null>(null);

    // Ensure Thai locale is applied
    dayjs.locale('th');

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
            const isSelected = selectedDate && date.format('YYYY-MM-DD') === selectedDate.format('YYYY-MM-DD');

            calendarDays.push(
                <div
                    key={`day-${day}`}
                    className={`
                        flex items-center justify-center h-8 w-8 rounded-full cursor-pointer
                        ${isToday ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300' : ''}
                        ${isSelected ? 'bg-blue-500 text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}
                    `}
                    onClick={() => {
                        setSelectedDate(date);
                        onSelect(date);
                    }}
                >
                    {day}
                </div>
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
    const thMonths = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

    // Day names
    const dayNames = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

    return (
        <div className="select-none">
            <div className="flex justify-between items-center mb-4">
                <button
                    data-calendar-nav="prev"
                    onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        prevMonth();
                    }}
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                        <path fillRule="evenodd" d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z" />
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
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                        <path fillRule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z" />
                    </svg>
                </button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-2">
                {dayNames.map((day, index) => (
                    <div key={`dayname-${index}`} className="text-center text-xs text-gray-500 dark:text-gray-400">
                        {day}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
                {generateCalendarDays()}
            </div>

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
                    className="px-3 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
                >
                    วันนี้
                </button>
            </div>
        </div>
    );
}