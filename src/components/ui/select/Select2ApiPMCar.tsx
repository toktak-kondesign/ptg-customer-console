import { Button } from 'antd';
import React, { useState, useEffect, useRef } from 'react';
import { FaAd } from 'react-icons/fa';

interface Option {
  value: string;
  label: string;
}

interface Select2Props {
  options?: Option[];
  value: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  classNameSelect?: string;
  boxDecorationClass?: string;
  disabled?: boolean;
  isSearchable?: boolean;
  required?: boolean;
  hint?: string;
  iconWidth?: string | '4';
  iconHeight?: string | '4';
  fetchOptions?: (query: string) => Promise<Option[]>;
  onAddNew?: () => void | Promise<void>;
}

const Select2: React.FC<Select2Props> = ({
  options = [],
  value,
  onChange = () => {},
  placeholder = 'เลือกตัวเลือก',
  className = '',
  classNameSelect = '',
  boxDecorationClass = '',
  disabled = false,
  isSearchable = true,
  required = false,
  hint,
  iconWidth,
  iconHeight,
  fetchOptions,
  onAddNew,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [touched, setTouched] = useState(false);
  const [dynamicOptions, setDynamicOptions] = useState<Option[]>([]);

  const selectRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOption =
    options.find((opt) => opt.value === value) || dynamicOptions.find((opt) => opt.value === value);

  const displayValue = selectedOption ? selectedOption.label : '';

  const showRequiredError = required && touched && !value;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setTouched(true);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && isSearchable && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen, isSearchable]);

  useEffect(() => {
    const fetchData = async () => {
      if (fetchOptions && isSearchable) {
        const results = await fetchOptions(searchValue);
        setDynamicOptions(results);
      }
    };
    if (fetchOptions) {
      fetchData();
    }
  }, [searchValue, fetchOptions, isSearchable]);

  useEffect(() => {
    const fetchSelectedOption = async () => {
      if (fetchOptions && value) {
        const results = await fetchOptions('');
        const found = results.find((opt) => opt.value === value);
        if (found) {
          setDynamicOptions((prev) => {
            if (!prev.find((opt) => opt.value === found.value)) {
              return [...prev, found];
            }
            return prev;
          });
        }
      }
    };
    fetchSelectedOption();
  }, [fetchOptions, value]);

  const handleOptionClick = (optionValue: string) => {
    if (typeof onChange === 'function') onChange(optionValue);
    setIsOpen(false);
    setTouched(true);
    setSearchValue('');
  };

  const toggleDropdown = () => {
    if (!disabled) {
      setIsOpen(!isOpen);
      if (!isOpen) setTouched(true);
      setSearchValue('');
    }
  };

  const clearSelection = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent dropdown toggle
    if (typeof onChange === 'function') onChange('');
    setSearchValue('');
    setTouched(true);
  };

  const filteredOptions = fetchOptions
    ? dynamicOptions
    : isSearchable
      ? options.filter((opt) => opt.label.toLowerCase().includes(searchValue.toLowerCase()))
      : options;

  return (
    <div className={`relative ${className}`} ref={selectRef}>
      <div
        className={`flex items-center w-full ${boxDecorationClass} ${classNameSelect} rounded border px-2 py-1 text-inherit cursor-pointer transition-all
          ${
            disabled
              ? 'bg-gray-100 cursor-not-allowed text-gray-400 border-gray-300'
              : showRequiredError
                ? 'border-error-500 text-error-700 bg-white'
                : 'border-gray-200 text-gray-800 bg-white hover:border-gray-400'
          }`}
        onClick={toggleDropdown}
      >
        <div className="flex-grow truncate">
          {value ? displayValue : <span className="text-gray-400">{placeholder}</span>}
        </div>

        {/* Clear button */}
        {!disabled && value && (
          <button
            type="button"
            onClick={clearSelection}
            className="text-gray-400 hover:text-gray-700 focus:outline-none mr-1 text-[8px] leading-none"
            aria-label="Clear selection"
          >
            &#x2715;
          </button>
        )}

        <div className="ml-0.5 flex-shrink-0">
          <svg
            className={`h-${iconHeight} w-${iconWidth} transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {isOpen && (
        <div
          className="absolute mt-0.5 w-full rounded border border-gray-200 bg-white shadow-lg"
          style={{ zIndex: '100', minWidth: '140px' }}
        >
          <div className="relative">
            {isSearchable && (
              <div className="p-1.5 border-b border-gray-100">
                <input
                  ref={inputRef}
                  type="text"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  className={`${classNameSelect} w-full border border-gray-200 rounded px-1.5 py-1 text-inherit focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400`}
                  placeholder="ค้นหา..."
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            )}
            <ul className="max-h-52 overflow-y-auto py-0.5 relative">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((option) => (
                  <li
                    key={option.value}
                    className={`px-2 py-1.5 text-inherit cursor-pointer transition-colors hover:bg-blue-50 ${
                      option.value === value ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-700'
                    }`}
                    onClick={() => handleOptionClick(option.value)}
                  >
                    {option.label}
                  </li>
                ))
              ) : (
                <li className="px-2 py-1.5 text-inherit text-gray-400">
                  ไม่พบข้อมูลที่ค้น
                </li>
              )}
            </ul>
            {/* <div className="flex items-center gap-2 cursor-pointer mt-2 w-full px-3 py-2 bg-white border-t-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 640 640">
                <path d="M320 576C461.4 576 576 461.4 576 320C576 178.6 461.4 64 320 64C178.6 64 64 178.6 64 320C64 461.4 178.6 576 320 576zM296 408L296 344L232 344C218.7 344 208 333.3 208 320C208 306.7 218.7 296 232 296L296 296L296 232C296 218.7 306.7 208 320 208C333.3 208 344 218.7 344 232L344 296L408 296C421.3 296 432 306.7 432 320C432 333.3 421.3 344 408 344L344 344L344 408C344 421.3 333.3 432 320 432C306.7 432 296 421.3 296 408z" />
              </svg>
              เพิ่มข้อมูล
            </div> */}
            {onAddNew && (
              <button
                type="button"
                className="flex items-center gap-2 cursor-pointer mt-2 w-full px-3 py-2 bg-white border-t-2"
                onClick={async (e) => {
                  e.stopPropagation();
                  await onAddNew(); // ส่งคำค้นให้ parent (เอาไป prefill modal ได้)
                  setIsOpen(false);
                  setSearchValue('');
                  setTouched(true);
                }}
              >
                {/* icon เดิม */}
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 640 640">
                  ...
                </svg>
                เพิ่มข้อมูล
              </button>
            )}
          </div>
        </div>
      )}

      {(showRequiredError || hint) && (
        <div className="mt-0.5 text-inherit">
          {showRequiredError ? (
            <p className="text-error-500">โปรดระบุข้อมูล</p>
          ) : hint ? (
            <p className="text-gray-500">{hint}</p>
          ) : null}
        </div>
      )}
    </div>
  );
};

export default Select2;
