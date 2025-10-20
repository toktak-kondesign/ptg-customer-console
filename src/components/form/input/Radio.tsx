import React from "react";

interface RadioProps {
  id: string; // Unique ID for the radio button
  name: string; // Radio group name
  value: string; // Value of the radio button
  checked: boolean; // Whether the radio button is checked
  label: string; // Label for the radio button
  onChange: (value: string) => void; // Handler for value change
  className?: string; // Optional additional classes
  disabled?: boolean; // Optional disabled state for the radio button
}

const Radio: React.FC<RadioProps> = ({
  id,
  name,
  value,
  checked,
  label,
  onChange,
  className = "",
  disabled = false,
}) => {
  const handleClick = (e: React.MouseEvent) => {
    console.log('Radio clicked:', value, 'disabled:', disabled);
    if (!disabled) {
      e.preventDefault();
      onChange(value);
      console.log('Radio onChange called with value:', value);
    }
  };

  return (
    <label
      htmlFor={id}
      onClick={handleClick}
      className={`relative flex cursor-pointer  select-none items-center gap-3 text-sm font-medium ${disabled
        ? "text-gray-400 dark:text-gray-600 cursor-not-allowed"
        : "text-gray-700 dark:text-gray-400"
        } ${className}`}
    >
      <input
        id={id}
        name={name}
        type="radio"
        value={value}
        checked={checked}
        onChange={() => {}} // Keep for controlled component
        className="sr-only"
        disabled={disabled} // Disable input
        readOnly
      />
      <span
        className={`flex h-5 w-5 items-center justify-center rounded-full border-[1.25px] ${checked
          ? "border-brand-500 bg-brand-500"
          : "bg-transparent border-gray-300 dark:border-gray-700"
          } ${disabled
            ? "bg-gray-2x300 dark:bg-gray-700 border-gray-200 dark:border-gray-700"
            : ""
          }`}
      >
        <span
          className={`h-2 w-2 rounded-full bg-white ${checked ? "block" : "hidden"
            }`}
        ></span>
      </span>
      {label}
    </label>
  );
};

export default Radio;
