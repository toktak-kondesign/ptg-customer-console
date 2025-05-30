import React, { useState, useEffect, ChangeEvent, JSX } from "react";

// Define interfaces for props and state
export interface Duration {
  hours: number;
  minutes: number;
}

interface TimeDurationSelectorProps {
  initialHours?: number;
  initialMinutes?: number;
  onDurationChange: (duration: Duration) => void; // This prop still only emits hours/minutes
}

// TimeDurationSelector Component
export default function TimeDurationSelector({
  initialHours = 0,
  initialMinutes = 0,
  onDurationChange,
}: TimeDurationSelectorProps): JSX.Element {
  const [hours, setHours] = useState<number | string>(initialHours); // Allow string for temporary empty input
  const [minutes, setMinutes] = useState<number | string>(initialMinutes); // Allow string for temporary empty input

  // Define a very large number for hours max, effectively "unlimited"
  const UNLIMITED_HOURS_MAX: number = 9999;

  useEffect(() => {
    if (hours !== initialHours) setHours(initialHours);
    if (minutes !== initialMinutes) setMinutes(initialMinutes);
  }, [initialHours, initialMinutes]);

  // Effect to call onDurationChange whenever any time unit changes
  useEffect(() => {
    // Ensure values are numbers and within valid range before calling onDurationChange
    const clampedHours: number = Math.max(
      0,
      Math.min(UNLIMITED_HOURS_MAX, parseInt(hours as string) || 0)
    );
    const clampedMinutes: number = Math.max(
      0,
      Math.min(59, parseInt(minutes as string) || 0)
    );

    if (onDurationChange) {
      onDurationChange({
        hours: clampedHours,
        minutes: clampedMinutes,
      });
    }
  }, [hours, minutes, onDurationChange]);

  // Helper function to handle input changes and ensure numeric values
  const handleInputChange = (
    setter: React.Dispatch<React.SetStateAction<number | string>>,
    min: number,
    max: number,
    e: ChangeEvent<HTMLInputElement>
  ): void => {
    let value: string = e.target.value;
    // Allow empty string for a brief moment while typing, but treat as 0 for calculations
    if (value === "") {
      setter(""); // Keep input empty
    } else {
      let numValue: number = parseInt(value, 10);
      if (isNaN(numValue)) {
        numValue = 0; // Default to 0 if not a valid number
      }
      // Clamp the value within min/max bounds
      numValue = Math.max(min, Math.min(max, numValue));
      setter(numValue);
    }
  };

  return (
    <div className="flex justify-start items-start gap-2">
      {" "}
      {/* Changed to flex row for inline elements */}
      {/* Hours Input */}
      <div className="flex items-center">
        {" "}
        {/* Use flex to align input and label */}
        <input
          id="hours"
          type="number"
          className="block w-20 px-2 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500 text-sm text-center" /* Adjusted width and padding */
          value={hours}
          onChange={(e) =>
            handleInputChange(setHours, 0, UNLIMITED_HOURS_MAX, e)
          } // Use the new max value
          min="0"
          max={UNLIMITED_HOURS_MAX} // Use the new max value
          step="1"
        />
        <label
          htmlFor="hours"
          className="text-sm font-medium text-gray-700 ml-2"
        >
          {" "}
          {/* Added left margin */}
          ชม.
        </label>
      </div>
      <span className="text-2xl font-bold text-gray-700">:</span>{" "}
      {/* Separator */}
      {/* Minutes Input */}
      <div className="flex items-center">
        {" "}
        {/* Use flex to align input and label */}
        <input
          id="minutes"
          type="number"
          className="block w-20 px-2 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500 sm:text-sm text-center" /* Adjusted width and padding */
          value={minutes}
          onChange={(e) => handleInputChange(setMinutes, 0, 59, e)}
          min="0"
          max="59"
          step="1"
        />
        <label
          htmlFor="minutes"
          className="text-sm font-medium text-gray-700 ml-2"
        >
          {" "}
          {/* Added left margin */}
          นาที
        </label>
      </div>
    </div>
  );
}
