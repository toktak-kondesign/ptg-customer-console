import clsx from 'clsx';
import React, { useState, useEffect } from 'react';
import { ThaiDatePicker } from 'thaidatepicker-react';

interface DateThaiPickerProps {
  name?: string;
  selectedDate: string;
  onDateChange: (date: string) => void;
  isReadOnly?: boolean;
  isDisabled?: boolean;
  isRequired?: boolean;
  isInvalid?: boolean;
  placeholderText?: string;
  defaultToCurrentDate?: boolean;
  clearable?: boolean;
  customClass?: string;
  minDate?: string | Date; // เพิ่ม minDate เพื่อกำหนดวันต่ำสุด
  maxDate?: string | Date; // เพิ่ม maxDate เพื่อกำหนดวันสูงสุด
}

const DateThaiPicker = ({
  name,
  selectedDate,
  onDateChange,
  isReadOnly = false,
  isDisabled = false,
  isRequired = false,
  isInvalid = false,
  clearable = true,
  placeholderText = 'เลือกวันที่',
  defaultToCurrentDate = false,
  customClass = '',
  minDate, // รับ minDate จาก props
  maxDate,
}: DateThaiPickerProps) => {
  const getCurrentDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [startDate, setStartDate] = useState<string>('');

  useEffect(() => {
    if (selectedDate) {
      setStartDate(selectedDate);
    } else if (defaultToCurrentDate) {
      setStartDate(getCurrentDate());
    }
  }, [selectedDate, defaultToCurrentDate]);

  // กันกรณีมีค่าเกิน max/min เข้ามา
  useEffect(() => {
    const minD = minDate ? new Date(minDate) : null;
    const maxD = (maxDate ? new Date(maxDate) : null) ?? new Date(getCurrentDate());
    if (!startDate) return;

    const cur = new Date(startDate);
    if (minD && cur < minD) {
      setStartDate(minD.toISOString().slice(0, 10));
      onDateChange?.(minD.toISOString().slice(0, 10));
    } else if (maxD && cur > maxD) {
      const clamp = maxD.toISOString().slice(0, 10);
      setStartDate(clamp);
      onDateChange?.(clamp);
    }
  }, [startDate, minDate, maxDate, onDateChange]);

  const handleDateChange = (christDate: string, buddhistDate: string) => {
    if (!isReadOnly && !isDisabled) {
      if (!christDate) return; // ป้องกันการลบวัน
      setStartDate(christDate);
      onDateChange?.(christDate);
    }
  };

  return (
    <div className="w-full">
      <ThaiDatePicker
        value={startDate}
        onChange={handleDateChange}
        // minDate={minDate || getCurrentDate()} // ป้องกันเลือกวันย้อนหลัง
        minDate={minDate}
        maxDate={maxDate || getCurrentDate()}
        reactDatePickerProps={{
          name,
          placeholderText,
          className: clsx(
            'w-full p-2 border rounded-md',
            isInvalid ? 'border-red-500' : 'border-gray-300', customClass,
            'focus:outline-none focus:ring-2 focus:ring-blue-500',
          ),
          required: isRequired,
        }}
        inputProps={{
          displayFormat: 'DD/MM/YYYY',
        }}
        clearable={false} // ไม่ให้ลบวันออกได้เลย
        readOnly={isReadOnly}
        disabled={isDisabled}
      />
    </div>
  );
};

export default DateThaiPicker;
