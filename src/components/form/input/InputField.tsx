import React, { FC, useState, useEffect } from 'react';

interface InputProps {
  type?: 'text' | 'number' | 'email' | 'password' | 'date' | 'time' | string;
  id?: string;
  name?: string;
  placeholder?: string;
  value?: string | number; // Controlled value
  defaultValue?: string | number; // Uncontrolled initial value
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  min?: string;
  max?: string;
  step?: number;
  disabled?: boolean;
  required?: boolean;
  success?: boolean;
  error?: boolean;
  hint?: string; // Optional hint text
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}

const Input: FC<InputProps> = ({
  type = 'text',
  id,
  name,
  placeholder,
  value,
  defaultValue,
  onChange,
  className = '',
  min,
  max,
  step,
  disabled = false,
  required = false,
  success = false,
  error = false,
  hint,
  onKeyDown,
}) => {
  const [touched, setTouched] = useState(false);
  const [localValue, setLocalValue] = useState<string | number>(defaultValue ?? '');

  // Update local state if defaultValue changes (uncontrolled mode)
  useEffect(() => {
    if (value === undefined) {
      setLocalValue(defaultValue ?? '');
    }
  }, [defaultValue]);

  const isControlled = value !== undefined;
  const currentValue = isControlled ? value : localValue;

  const showRequiredError = required && touched && !currentValue?.toString().trim();

  let inputClasses = `h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 ${className}`;

  if (disabled) {
    inputClasses += ` text-gray-500 border-gray-300 cursor-not-allowed dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700`;
  } else if (error || showRequiredError) {
    inputClasses += ` text-error-800 border-error-500 focus:ring-3 focus:ring-error-500/10 dark:text-error-400 dark:border-error-500`;
  } else if (success) {
    inputClasses += ` text-success-500 border-success-400 focus:ring-success-500/10 focus:border-success-300 dark:text-success-400 dark:border-success-500`;
  } else {
    inputClasses += ` bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:focus:border-brand-800`;
  }

  const handleBlur = () => {
    setTouched(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isControlled) {
      setLocalValue(e.target.value);
    }
    onChange?.(e);
  };

  return (
    <div className="relative">
      <input
        type={type}
        id={id}
        name={name}
        placeholder={placeholder}
        value={currentValue}
        onBlur={handleBlur}
        onChange={handleChange}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        required={required}
        className={inputClasses}
        onKeyDown={onKeyDown}
      />

      {showRequiredError ? (
        <p className="mt-1.5 text-xs text-error-500">โปรดระบุข้อมูล</p>
      ) : hint ? (
        <p
          className={`mt-1.5 text-xs ${error ? 'text-error-500' : success ? 'text-success-500' : 'text-gray-500'
            }`}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
};

export default Input;
