'use client';
import React, { useRef, useState, useEffect } from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/th';
import buddhistEra from 'dayjs/plugin/buddhistEra';
dayjs.extend(buddhistEra);
import { createPortal } from 'react-dom';

interface DatePickerProps {
    minDate?: dayjs.Dayjs;
    onSelect: (date: string) => void;
    value: string;
    label?: string;
    id?: string;
    readonly?: boolean;
}

export default function DatePicker({ minDate, onSelect, value, label, id, readonly=false }: DatePickerProps) {
    const calendarInputRef = useRef<HTMLInputElement>(null);
    const calendarRef = useRef<HTMLDivElement>(null);
    const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
    const [dayShow, setDayShow] = useState<string>('');

    useEffect(() => {
        if (!calendarOpen) return;

        const positionCalendar = () => {
            const calendarElement = calendarRef.current;
            const inputElement = calendarInputRef.current;

            if (calendarElement && inputElement) {
                const inputRect = inputElement.getBoundingClientRect();
                calendarElement.style.top = `${inputRect.bottom + window.scrollY}px`;
                calendarElement.style.left = `${inputRect.left + window.scrollX}px`;
                calendarElement.style.width = `${Math.max(280, inputRect.width)}px`;
            }
        };

        positionCalendar();
        window.addEventListener('resize', positionCalendar);
        window.addEventListener('scroll', positionCalendar, true);

        return () => {
            window.removeEventListener('resize', positionCalendar);
            window.removeEventListener('scroll', positionCalendar, true);
        };
    }, [calendarOpen]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                calendarRef.current && !calendarRef.current.contains(event.target as Node) &&
                calendarInputRef.current && !calendarInputRef.current.contains(event.target as Node)
            ) {
                setCalendarOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    useEffect(() => {
        if (value) {
            const dayBB = dayjs(value).format('DD/MM/BBBB');
            setDayShow(dayBB);
        } else {
            setDayShow('');
        }
    }, [value]);

    const tryEmitIsoDate = (displayValue: string) => {
        const parts = displayValue.split('/');
        if (parts.length !== 3) return;

        const [dd, mm, yyyyRaw] = parts;
        if (dd.length !== 2 || mm.length !== 2 || yyyyRaw.length !== 4) return;
        if (!/^[0-9]{2}$/.test(dd) || !/^[0-9]{2}$/.test(mm) || !/^[0-9]{4}$/.test(yyyyRaw)) return;

        const day = Number(dd);
        const month = Number(mm);
        let year = Number(yyyyRaw);

        if (year >= 2400) {
            year = year - 543;
        }

        const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const parsed = dayjs(iso, 'YYYY-MM-DD', true);
        if (!parsed.isValid()) return;

        onSelect(iso);
    };

    const handleManualChange = (rawValue: string) => {
        if (readonly) return;

        if (!/^[0-9/]*$/.test(rawValue)) return;

        let formatted = rawValue.replace(/\//g, '');
        if (formatted.length > 8) {
            formatted = formatted.slice(0, 8);
        }
        if (formatted.length >= 2) {
            formatted = formatted.slice(0, 2) + '/' + formatted.slice(2);
        }
        if (formatted.length >= 5) {
            formatted = formatted.slice(0, 5) + '/' + formatted.slice(5);
        }

        setDayShow(formatted);
        if (formatted.length === 10) {
            tryEmitIsoDate(formatted);
        }
    };

    const handleDateSelect = (dateString: string) => {
        onSelect(dateString);
        setCalendarOpen(false);
    };

    return (
        <>
            {label && <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">{label}</label>}
            <div className="relative">
                <input
                    id={id}
                    ref={calendarInputRef}
                    type="text"
                    value={dayShow}
                    readOnly={readonly || false}
                    onClick={() => { if (!readonly) setCalendarOpen(true); }}
                    onChange={(e) => { if (!readonly) handleManualChange(e.target.value); }}
                    placeholder="เลือกวันที่"
                    className={`w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${readonly ? 'cursor-not-allowed bg-gray-50 !bg-gray-50' : 'cursor-pointer !bg-white'}`}
                />
                <div
                    className={`calendar-icon absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 ${readonly ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                    onClick={() => { if (!readonly) setCalendarOpen(true); }}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
                    </svg>
                </div>
            </div>

            {calendarOpen && typeof document !== 'undefined' &&
                createPortal(
                    <div
                        ref={calendarRef}
                        className="z-[100000] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl p-4"
                        style={{ position: 'absolute', minWidth: '280px' }}
                    >
                        <DatePickerCalendar onSelect={handleDateSelect} minDate={minDate} initialValue={value} />
                    </div>,
                    document.body,
                )
            }
        </>
    );
}

function DatePickerCalendar({ onSelect, minDate, initialValue }: { onSelect: (date: string) => void; minDate?: dayjs.Dayjs; initialValue?: string }) {
    const [currentMonth, setCurrentMonth] = React.useState<dayjs.Dayjs>(initialValue && dayjs(initialValue, 'YYYY-MM-DD').isValid() ? dayjs(initialValue, 'YYYY-MM-DD') : dayjs());
    const [selectedDate, setSelectedDate] = React.useState<dayjs.Dayjs | null>(initialValue && dayjs(initialValue, 'YYYY-MM-DD').isValid() ? dayjs(initialValue, 'YYYY-MM-DD') : null);

    dayjs.locale('th');

    const generateCalendarDays = () => {
        const startOfMonth = currentMonth.startOf('month');
        const endOfMonth = currentMonth.endOf('month');
        const startDay = startOfMonth.day();
        const daysInMonth = endOfMonth.date();
        const calendarDays = [];

        for (let i = 0; i < startDay; i++) {
            calendarDays.push(<div key={`empty-${i}`} className="h-8 w-8"></div>);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const date = currentMonth.date(day);
            const isToday = date.isSame(dayjs(), 'day');
            const isSelected = selectedDate && date.isSame(selectedDate, 'day');
            const isDisabled = minDate && date.isBefore(minDate, 'day');

            calendarDays.push(
                <div
                    key={`day-${day}`}
                    className={`flex items-center justify-center h-8 w-8 rounded-full ${isDisabled ? 'text-gray-300 cursor-not-allowed' : 'cursor-pointer'} ${isToday && !isDisabled ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300' : ''} ${isSelected && !isDisabled ? 'bg-blue-500 text-white' : !isDisabled ? 'hover:bg-gray-100 dark:hover:bg-gray-700' : ''}`}
                    onClick={() => {
                        if (!isDisabled) {
                            onSelect(date.format('YYYY-MM-DD'));
                        }
                    }}
                >
                    {day}
                </div>,
            );
        }
        return calendarDays;
    };

    const prevMonth = () => setCurrentMonth(currentMonth.subtract(1, 'month'));
    const nextMonth = () => setCurrentMonth(currentMonth.add(1, 'month'));

    const thMonths = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
    const dayNames = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

    return (
        <div className="select-none">
            <div className="flex justify-between items-center mb-4">
                <button data-calendar-nav="prev" onClick={(e) => { e.stopPropagation(); prevMonth(); }} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path fillRule="evenodd" d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z" /></svg>
                </button>
                <h3 className="text-lg font-medium">{thMonths[currentMonth.month()]} {parseInt(currentMonth.format('YYYY')) + 543}</h3>
                <button data-calendar-nav="next" onClick={(e) => { e.stopPropagation(); nextMonth(); }} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path fillRule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z" /></svg>
                </button>
            </div>
            <div className="grid grid-cols-7 gap-1 mb-2">{dayNames.map((day) => <div key={day} className="text-center text-xs text-gray-500 dark:text-gray-400">{day}</div>)}</div>
            <div className="grid grid-cols-7 gap-1">{generateCalendarDays()}</div>
            <div className="mt-4 text-right">
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onSelect(dayjs().format('YYYY-MM-DD'));
                    }}
                    className="px-3 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
                >
                    วันนี้
                </button>
            </div>
        </div>
    );
}
