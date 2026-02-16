'use client';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import 'dayjs/locale/th';

// Configure dayjs
dayjs.extend(buddhistEra);
dayjs.locale('th');

interface DatePickerProps {
  label?: string;
  labelClassName?: string; // Allow custom class for label
  onDateChange?: (date: string) => void;
  formatCallback?: (date: dayjs.Dayjs) => string; // Custom format for callback
  defaultDate?: string; // Allow setting a default date
  readonly?: boolean; // Control if the input is readonly, defaults to false
}

function DatepickerSearch2({
  label = 'เลือกวันที่',
  labelClassName = '',
  onDateChange,
  formatCallback,
  defaultDate,
  readonly = false, // Default to false, can be overridden with true for specific cases
}: DatePickerProps) {
  // States for date values
  const initialDayjsDate = defaultDate ? dayjs(defaultDate) : null;
  const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs | null>(initialDayjsDate);
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  // Sync selectedDate when defaultDate changes externally (e.g. API data loaded in edit mode)
  useEffect(() => {
    if (defaultDate) {
      const parsed = dayjs(defaultDate);
      if (parsed.isValid()) {
        setSelectedDate(parsed);
      }
    } else {
      setSelectedDate(null);
    }
  }, [defaultDate]);

  // Format date as Buddhist Era (BE) - Default
  const formatToBuddhistDate = useCallback((date: dayjs.Dayjs | null): string => {
    if (!date) return '';
    return date.format('DD MMMM BBBB'); // BBBB is Buddhist year in Thai
  }, []);

  // Determine which format to use for the callback
  const callbackFormat = formatCallback || formatToBuddhistDate;

  // Handle date selection
  const handleDateSelect = useCallback(
    (date: dayjs.Dayjs) => {
      setSelectedDate(date);
      const formattedDate = callbackFormat(date); // Use the chosen format
      if (onDateChange) {
        onDateChange(formattedDate);
      }
      setCalendarOpen(false);
    },
    [onDateChange, callbackFormat],
  );

  // Open calendar
  const openCalendar = useCallback(() => {
    // Don't open calendar if component is readonly
    if (!readonly) {
      setCalendarOpen(true);
    }
  }, [readonly]);

  // Close calendar when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Check if the click was on a calendar button
      const target = event.target as HTMLElement;
      const isPrevNextBtn = target.closest('button[data-calendar-nav]');
      const isTodayBtn = target.closest('button[data-calendar-nav-today]');

      if (isPrevNextBtn || isTodayBtn) {
        // Don't close if clicking on navigation buttons
        return;
      }

      if (
        calendarRef.current &&
        !calendarRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setCalendarOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Position the calendar popup
  useEffect(() => {
    if (!calendarOpen) return;

    const positionCalendar = () => {
      const calendarElement = calendarRef.current;
      const inputElement = inputRef.current;

      if (calendarElement && inputElement) {
        const inputRect = inputElement.getBoundingClientRect();
        const windowHeight = window.innerHeight;
        const calendarHeight = 320; // Approximate height of calendar

        // Use viewport coords directly since we use position: fixed
        if (window.innerWidth < 768) {
          const centeredTop = Math.max(10, (windowHeight - calendarHeight) / 2);
          calendarElement.style.position = 'fixed';
          calendarElement.style.top = `${centeredTop}px`;
          const viewportWidth = window.innerWidth;
          const calendarWidth = Math.min(viewportWidth - 20, 320);
          calendarElement.style.left = `${(viewportWidth - calendarWidth) / 2}px`;
          calendarElement.style.width = `${calendarWidth}px`;
        } else {
          const spaceBelow = windowHeight - inputRect.bottom;
          calendarElement.style.position = 'fixed';
          if (spaceBelow >= calendarHeight) {
            calendarElement.style.top = `${inputRect.bottom + 4}px`;
          } else {
            calendarElement.style.top = `${inputRect.top - calendarHeight - 4}px`;
          }
          calendarElement.style.left = `${inputRect.left}px`;
          calendarElement.style.width = `${Math.max(280, inputRect.width)}px`;
        }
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

  return (
    <div>
      <label 
        className={`mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400 ${labelClassName}`}
        // className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400 "
        htmlFor="dateInput"
      >
        {label}
      </label>
      <div className="relative">
        <input
          type="text"
          id="dateInput"
          ref={inputRef}
          value={selectedDate ? formatToBuddhistDate(selectedDate) : ''}
          onChange={() => {}} // Empty onChange handler to prevent React warning
          onClick={openCalendar}
          autoComplete="off"
          placeholder="วัน/เดือน/ปี"
          readOnly={readonly} // Always readOnly - date selection happens through the calendar
          className="w-full p-2 border rounded-md cursor-pointer bg-white"
        />
        <div
          className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-pointer w-6 h-6 flex items-center justify-center"
          onClick={openCalendar}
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
      {/* Calendar Popup - rendered via Portal to escape transform containing block */}
      {calendarOpen &&
        createPortal(
          <div
            ref={calendarRef}
            className="z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-4"
            style={{ position: 'fixed' }}
          >
            <DatePickerCalendar onSelect={handleDateSelect} initialDate={selectedDate} />
          </div>,
          document.body,
        )}
    </div>
  );
}

interface DatePickerCalendarProps {
  onSelect: (date: dayjs.Dayjs) => void;
  initialDate?: dayjs.Dayjs | null;
}

function DatePickerCalendar({ onSelect, initialDate }: DatePickerCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState<dayjs.Dayjs>(initialDate || dayjs());
  const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs | null>(initialDate || dayjs());

  useEffect(() => {
    if (initialDate) {
      setCurrentMonth(initialDate);
      setSelectedDate(initialDate);
    }
  }, [initialDate]);

  // Ensure Thai locale is applied
  dayjs.locale('th');

  // Generate calendar days
  const generateCalendarDays = useCallback(() => {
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

      calendarDays.push(
        <div
          key={`day-${day}`}
          className={`
                            flex items-center justify-center h-8 w-8 rounded-full cursor-pointer
                            ${
                              isToday
                                ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300'
                                : ''
                            }
                            ${
                              isSelected
                                ? 'bg-blue-500 text-white'
                                : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                            }
                          `}
          onClick={() => {
            setSelectedDate(date);
            onSelect(date);
          }}
        >
          {day}
        </div>,
      );
    }

    return calendarDays;
  }, [currentMonth, selectedDate, onSelect]);

  // Previous month
  const prevMonth = useCallback(() => {
    setCurrentMonth((prev) => prev.subtract(1, 'month'));
  }, []);

  // Next month
  const nextMonth = useCallback(() => {
    setCurrentMonth((prev) => prev.add(1, 'month'));
  }, []);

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
          className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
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

      <div className="grid grid-cols-7 gap-1 mb-2">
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
          data-calendar-nav-today="today"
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

export default DatepickerSearch2;
