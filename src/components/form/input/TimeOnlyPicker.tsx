import React, { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import clsx from 'clsx';

interface TimeOnlyPickerProps {
  name?: string;
  selectedTime: string; // รูปแบบ: "HH:mm"
  onTimeChange: (time: string) => void;
  isReadOnly?: boolean;
  isDisabled?: boolean;
  isRequired?: boolean;
  isInvalid?: boolean;
  placeholderText?: string;
  defaultToCurrentTime?: boolean;
  customClass?: string;
}

const TimeOnlyPicker = ({
  name,
  selectedTime,
  onTimeChange,
  isReadOnly = false,
  isDisabled = false,
  isRequired = false,
  isInvalid = false,
  placeholderText = 'เลือกเวลา',
  defaultToCurrentTime = false,
  customClass = '',
}: TimeOnlyPickerProps) => {
  const [time, setTime] = useState<Date | null>(null);

  useEffect(() => {
    if (selectedTime) {
      const [hours, minutes] = selectedTime.split(':');
      const now = new Date();
      now.setHours(Number(hours));
      now.setMinutes(Number(minutes));
      setTime(now);
    } else if (defaultToCurrentTime) {
      setTime(new Date());
    }
  }, [selectedTime, defaultToCurrentTime]);

  const handleTimeChange = (date: Date | null) => {
    if (!isReadOnly && !isDisabled && date) {
      setTime(date);
      const formatted = date.toTimeString().slice(0, 5); // HH:mm
      onTimeChange(formatted);
    }
  };

  return (
    <div className="w-full">
      <DatePicker
        name={name}
        selected={time}
        onChange={handleTimeChange}
        showTimeSelect
        showTimeSelectOnly
        timeIntervals={15}
        timeFormat="HH:mm"
        dateFormat="HH:mm"
        placeholderText={placeholderText}
        className={clsx(
          'w-full p-2 border rounded-md',
          isInvalid ? 'border-red-500' : 'border-gray-300',
          customClass,
          'focus:outline-none focus:ring-2 focus:ring-blue-500',
        )}
        disabled={isDisabled}
        readOnly={isReadOnly}
        required={isRequired}
      />
    </div>
  );
};

export default TimeOnlyPicker;
